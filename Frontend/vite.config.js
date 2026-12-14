import { cwd } from 'node:process';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { RIDEMESH_API_TARGET } = loadEnv(mode, cwd(), 'RIDEMESH_');
  const target = RIDEMESH_API_TARGET?.trim() || 'http://127.0.0.1:8000';

  const apiProxy = {
    target,
    changeOrigin: true,
    configure(proxy) {
      proxy.on('error', (_error, _request, response) => {
        if (response.headersSent || response.writableEnded || response.destroyed) return;
        response.writeHead(502, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ message: 'The RideMesh server is unavailable. Please try again shortly.' }));
      });
    },
  };
  const proxy = {
    '/api/': apiProxy,
    '/health': apiProxy,
    '/socket.io/': { target, changeOrigin: true, ws: true },
  };

  return {
    plugins: [react()],
    server: { proxy },
    preview: { proxy },
  };
});
