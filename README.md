# RideMesh

RideMesh is a full-stack vehicle booking app for passengers and captains (drivers). Passengers compare fares, request rides, and follow their captain on a live map. Captains go online, accept nearby ride offers, and manage trips from pickup to completion.

## Features

- Book bikes, auto-rickshaws, and cars with passenger limits of 1, 3, and 4 respectively. Fare quotes use city-specific pricing in INR.
- Register passenger and captain accounts with email OTP verification. Password recovery also uses email OTPs.
- Dispatch offers to nearby, available captains who match the selected vehicle type. The first captain to accept gets the ride.
- Track pickup and trip progress in real time. The captain enters the passenger's ride OTP to start the trip.
- Validate Indian vehicle registration formats and review past rides from the passenger or captain dashboard.

## Stack

| Layer | Technologies and responsibilities |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, and MapLibre GL |
| API | Node.js and Express with JWT authentication |
| Storage | PostgreSQL 16 for persistent data, Citus for distributed ride tables, and PostGIS for spatial queries |
| Dispatch and tracking | Redis for captain presence and dispatch state, with Socket.IO for ride and location updates |
| External services | Geoapify for map tiles, location search, and routing. SMTP for email OTP delivery. |

PostgreSQL is the default data store. The backend also supports legacy MongoDB mode through `DB_CLIENT=mongo`.

## Local development

Use Node.js 22.12 or newer, npm, Redis, and a PostgreSQL instance with Citus and PostGIS. Docker Compose can provision the database and Redis when the Citus build files are available.

### Configure the environment

From the repository root, copy the sample files if you have yet to create the corresponding `.env` files.

```powershell
Copy-Item Backend/.env.sample Backend/.env
Copy-Item Frontend/.env.sample Frontend/.env
```

| File | Settings |
| --- | --- |
| [Backend/.env.sample](Backend/.env.sample) | Set `JWT_SECRET` and `GEOAPIFY_API_KEY`. Configure `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_SECURE`, `EMAIL_USER`, `EMAIL_PASS`, and `EMAIL_FROM` for account verification and password recovery. |
| [Backend/.env.sample](Backend/.env.sample) | Keep `DB_CLIENT=postgres`. Set the `POSTGRES_*` values for your database and `REDIS_URL` for Redis. Clear the sample `DATABASE_URL` to use those connection settings, and clear the placeholder `MONGO_URI` for a PostgreSQL-only setup. |
| [Frontend/.env.sample](Frontend/.env.sample) | Set `VITE_BASE_URL=http://localhost:8000` for local development and set `VITE_GEOAPIFY_API_KEY` for map tiles. |

### Start the database and Redis

Skip this step if you already have PostgreSQL with Citus and PostGIS and a Redis instance. The Compose build expects `infrastructure/citus-postgis/Dockerfile` and its database initialization script. Supply that build context before using Compose on a fresh checkout of `main`, which excludes these files.

```powershell
docker compose --env-file Backend/.env build pg_coordinator
docker compose --env-file Backend/.env up -d --wait redis pg_coordinator
```

Compose starts the coordinator and three Citus workers. The coordinator is available at `127.0.0.1:5432` by default, and Redis is available at `127.0.0.1:6379`. For a separate Citus cluster, set `CITUS_WORKERS` to the worker addresses, or set `CITUS_SKIP_DISTRIBUTION=true` for a single-node development database.

### Start the API and frontend

On a case-sensitive filesystem, use the directory name `Backend/src/database/` to match the backend imports. Some checkouts use `Backend/src/Database/`.

```powershell
npm --prefix Backend ci
npm --prefix Backend run database:migrate
npm --prefix Backend run dev
```

From the repository root in a second terminal, run the frontend.

```powershell
npm --prefix Frontend ci
npm --prefix Frontend run dev
```

Open the app at <http://localhost:5173>. Check the API and its database and Redis connections at <http://localhost:8000/health/ready>.

### Run the app in Docker Compose

After starting the database and applying the migrations above, add `VITE_GEOAPIFY_API_KEY` to `Backend/.env` so Compose can pass it to the frontend build. The backend image also requires the lowercase `Backend/src/database/` directory.

```powershell
docker compose --env-file Backend/.env up -d --build
```

The app is available at <http://localhost:5173> and the API at <http://localhost:9000>. Nginx proxies API and Socket.IO requests from the frontend to the backend. See the [setup guide](setup.md) for additional Compose commands.

## API quick reference

Send `Authorization: Bearer <token>` when calling protected routes. Ride lifecycle actions use a captain token, while fare estimates and booking use a passenger token.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register/passenger`, `/api/auth/register/captain` | Start registration and send an email OTP |
| POST | `/api/auth/verify-email-otp` | Verify the OTP and finish registration |
| POST | `/api/users/login`, `/api/captains/login` | Sign in and obtain a JWT |
| GET | `/api/maps/get-suggestions` | Autocomplete pickup and destination addresses |
| GET | `/api/availability/nearby` | Check nearby vehicle availability |
| POST | `/api/fare/estimate` | Estimate fares by vehicle category |
| POST | `/api/rides/create` | Request a ride |
| POST | `/api/rides/confirm` | Accept a ride offer |
| POST | `/api/rides/arrived`, `/api/rides/start-ride`, `/api/rides/end-ride` | Mark arrival, start with the ride OTP, and complete the trip |
| GET | `/health/live`, `/health/ready` | Check API liveness and dependency readiness |

See the [route definitions](Backend/src/Routes/) and [Socket.IO server](Backend/socket.js) for request validation and real-time events.

## Development checks

```powershell
npm --prefix Frontend run lint
npm --prefix Frontend run build
npm --prefix Backend run database:status
npm --prefix Backend run database:verify
```

Run the backend suite with `npm --prefix Backend test`. Apply migrations to the `ridemesh_test` database with `NODE_ENV=test` first, and point `REDIS_URL` at a dedicated test Redis instance. The suite clears test data and includes a MongoDB-to-PostgreSQL migration test that requires a test `MONGO_URI`.

Read the [RideMesh DBMS project report](Report_file/RideMesh_DBMS_Project_Report.pdf) for more on the data model and system design.
