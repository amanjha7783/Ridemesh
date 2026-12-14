import 'dotenv/config';
import http from 'node:http';
import { ConnectDB } from './src/Database/database.connect.js';
import { connectPostgres, disconnectPostgres } from './src/config/database.pg.js';
import { getStorageClient } from './src/Database/health/db-health.service.js';
import { app } from './app.js';
import { closeSocketAdapter, initializeSocket } from './socket.js';
import { connectRedis, disconnectRedis } from './src/services/redis.service.js';
import {
  reconcileRedisWithMongo,
  startReconciliationScheduler,
  stopReconciliationScheduler,
} from './src/services/reconciliation.service.js';
import { cleanupExpiredPendingRegistrations } from './src/services/otpService.js';
import { validateSmtpConfiguration } from './src/services/emailService.js';
import { logger } from './src/utils/logger.js';

const port = process.env.PORT || 8000;

async function bootstrap() {
  const activeClient = getStorageClient();

  if (activeClient === 'postgres') {
    await connectPostgres({ admin: false });
    if (process.env.MONGO_URI) {
      ConnectDB().catch((err) => {
        logger.warn('Optional MongoDB rollback connection failed', { message: err?.message });
      });
    }
  } else {
    await ConnectDB();
  }

  try {
    await connectRedis();
    await reconcileRedisWithMongo();
    startReconciliationScheduler(30_000);
  } catch (redisErr) {
    logger.warn('Redis unavailable on startup; dispatch & availability endpoints will report unavailable until Redis connects', {
      error: redisErr,
    });
  }

  const smtpHealth = await validateSmtpConfiguration({ verifyRemote: false });
  logger.info('SMTP email verification configuration checked', {
    configured: smtpHealth.configured,
    host: smtpHealth.host,
    port: smtpHealth.port,
  });

  const otpCleanupTimer = setInterval(() => {
    cleanupExpiredPendingRegistrations().catch(() => {});
  }, 15 * 60 * 1000);
  otpCleanupTimer.unref?.();

  const server = http.createServer(app);
  const socketServer = await initializeSocket(server);

  server.on('error', (error) => {
    logger.error('HTTP server error', { error });
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info('Shutting down RideMesh backend cleanly', { signal });
    stopReconciliationScheduler();
    clearInterval(otpCleanupTimer);
    await new Promise((resolve) => socketServer.close(resolve));
    await closeSocketAdapter();
    await disconnectRedis();
    await disconnectPostgres();
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  server.listen(port, () => {
    logger.info('RideMesh backend listening', { port, storage: activeClient });
  });
}

bootstrap().catch((err) => {
  if (getStorageClient() === 'postgres' && err?.code === '28P01') {
    logger.error('PostgreSQL rejected the application login. Check DATABASE_URL or the POSTGRES_APP credentials in Backend/.env.');
  }
  logger.error('Failed to start RideMesh backend', { error: err });
  process.exit(1);
});
