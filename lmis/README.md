
# KaushalDrishti — AI-Enabled Labour Market Intelligence System (LMIS)

Labour Market Intelligence System built for **MSDE / NCVET** planners to aggregate labour demand signals, cross-reference training capacity, forecast demand-supply gaps at the sector and district level, and expose interactive drill-downs and export APIs.

## Pilot Scope

- **Sectors:** IT-ITeS, Healthcare, Electronics
- **States:** Punjab, Maharashtra, Tamil Nadu

## Monorepo Structure

```text
lmis/
├── client/       # React + Vite frontend
├── server/       # Express (ESM) API gateway & BullMQ worker host
├── ml-service/   # Python FastAPI ML & forecasting service
├── data/         # Raw and processed datasets
├── infra/        # Infrastructure configs (Prometheus, Grafana, etc.)
├── docs/         # Architecture, schemas, and API specs
└── docker-compose.yml
```

## Prerequisites

- **Node.js** >= 20 (tested on Node 24) and **npm**
- **Python** >= 3.11 and **pip**
- **Docker** and **Docker Compose** (for MongoDB and Redis)

## Environment Setup

Copy `.env.example` to `.env` inside each service and populate any secret values (never commit `.env` files):

```bash
# Server
cp server/.env.example server/.env

# ML Service
cp ml-service/.env.example ml-service/.env

# Client
cp client/.env.example client/.env
```

On Windows PowerShell:

```powershell
Copy-Item server/.env.example server/.env
Copy-Item ml-service/.env.example ml-service/.env
Copy-Item client/.env.example client/.env
```

## Running Locally

### 1. Start MongoDB and Redis

```bash
docker compose up -d
```

If port `6379` or `27017` is already in use on your host, override the host port mapping via `REDIS_PORT` or `MONGO_PORT` (for example, `REDIS_PORT=6380 docker compose up -d` in bash, or `$env:REDIS_PORT="6380"; docker compose up -d` in PowerShell). Make sure `server/.env` has `REDIS_URL=redis://localhost:6380` if using port `6380`.

Verify containers are healthy:

```bash
docker compose ps
```

### 2. Generate Synthetic & Reference GeoJSON Data (`data/`)

Ensure `pandas` and `numpy` are installed in your Python environment, then run:

```bash
cd data
python generate_geojson.py   # Optional: regenerates simplified districts.geojson from districts.csv
python generate.py           # Generates 36-month signals, capacity, employment stats & postings in data/generated/
```

### 3. Seed MongoDB (`server/`)

The seed script is idempotent (safe to re-run) and loads occupations, districts, training capacities, employment statistics, and synthetic job postings:

```bash
cd server
npm install
npm run seed
```

### 4. Start the FastAPI ML Service (`http://localhost:8000`)

```bash
cd ml-service
python -m venv .venv
# Linux/macOS: source .venv/bin/activate
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 5. Start the Express Server (`http://localhost:5000`)

```bash
cd server
npm install
npm run dev
```

### 6. Start the React + Vite Client (`http://localhost:5173`)

```bash
cd client
npm install
npm run dev
```

## Linting & Formatting

- **Server (`server/`)**: `npm run lint` and `npm run format:check`
- **Client (`client/`)**: `npm run lint` and `npm run format:check`
- **ML Service (`ml-service/`)**: `ruff check .` and `ruff format --check .`
- **Data Scripts (`data/`)**: `ruff check .` and `ruff format --check .`

## Health & Metadata Endpoints

- `GET http://localhost:8000/health` -> `{ "status": "ok", "service": "ml-service" }`
- `GET http://localhost:5000/health` -> `{ "status": "ok", "service": "server" }`
- `GET http://localhost:5000/health/all` -> `{ "status": "ok", "service": "server", "dependencies": { "ml-service": { "status": "ok", "service": "ml-service" } } }`
- `GET http://localhost:5000/api/meta/summary` -> `{ "status": "ok", "collections": { ... }, "total": ... }`
- `http://localhost:5173` -> Displays live status from `/health` and `/health/all`.
