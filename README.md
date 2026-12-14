# RideMesh

RideMesh is a vehicle booking app for passengers and captains (drivers). Passengers compare fares in INR, book a bike, auto-rickshaw, or cab, and follow their ride on a live map. Captains go online, accept nearby requests, and manage trips from pickup to drop-off.

## How a ride works

1. The passenger enters pickup and drop-off addresses, reviews the fare estimate, and chooses a vehicle. Bikes seat 1 passenger, autos seat 3, and cabs seat 4.
2. RideMesh offers the trip to nearby captains with the requested vehicle type. The first captain to accept gets the ride. At pickup, the captain enters the passenger's four-digit trip PIN to start it.
3. Both screens show the route, remaining distance, estimated time left, and an elapsed timer. After completion, both show the actual trip duration. The trip is saved in ride history.

Account signup and password recovery use email verification codes. Trips use cash settlement. Online payments, captain document uploads, support tickets, and in-app calling and chat await backend integration.

## Run locally with Docker

Install Docker with Compose. From the project root, copy the [backend environment sample](Backend/.env.sample) to `Backend/.env` if the file is missing. Set the JWT secret and database passwords. Configure `EMAIL_*` for email verification and recovery, `GEOAPIFY_API_KEY` for address search and routing, and `VITE_GEOAPIFY_API_KEY` for map tiles. Set `POSTGRES_PORT` or `REDIS_PORT` in that file if the default host ports are in use.

```powershell
docker compose --env-file Backend/.env build pg_coordinator backend frontend
docker compose --env-file Backend/.env up -d --wait redis pg_coordinator
docker compose --env-file Backend/.env run --rm --no-deps backend npm run database:migrate
docker compose --env-file Backend/.env up -d --wait backend frontend
```

Open [RideMesh](http://127.0.0.1:5173). The [readiness endpoint](http://127.0.0.1:5173/health/ready) reports whether the API can reach PostgreSQL and Redis. See the [setup guide](setup.md) for running React and Express directly and troubleshooting startup.

## Project structure

- [`Frontend/`](Frontend/) contains the React, Vite, Tailwind CSS, and MapLibre GL interface.
- [`Backend/`](Backend/) contains the Express API and Socket.IO updates. PostgreSQL stores account and ride data, Citus distributes ride tables, PostGIS handles spatial queries, and Redis coordinates dispatch and captain availability.

For frontend checks, install dependencies with `npm --prefix Frontend ci`, then run `npm --prefix Frontend run lint` and `npm --prefix Frontend run build`. The backend suite (`npm --prefix Backend test`) uses a migrated `ridemesh_test` database, a dedicated test Redis instance, and a test MongoDB connection for migration coverage.

See the [project report](Report_file/RideMesh_DBMS_Project_Report.pdf) for the database design.
