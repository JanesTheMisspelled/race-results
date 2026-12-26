# Race Results Tracker

A web application for storing and tracking race results over time. Supports different race types with discipline-specific fields, time-based, distance-based, laps-based, points-based, and weight-based (kg) scoring, and progress charts.

## Tech Stack

- **Backend**: Node.js, Express, TypeScript, SQLite (better-sqlite3), Sharp (image thumbnails)
- **Frontend**: React, TypeScript, Material UI, Recharts, React Router

## Getting Started

### Prerequisites

- Node.js 22.x (LTS). Newer lines (24+) get no prebuilt `better-sqlite3` binary for the locked version (11.10.0), so `npm install` in `server/` falls back to a source build that needs VS Build Tools and Python.

### Install & Run

```bash
# Install all dependencies (root, server, client)
npm run install:all

# Start both server and client in development mode
npm run dev
```

The client runs on `http://localhost:5173` and proxies API requests to the server on port 3001.

### Configuration

Copy `.env.example` to `.env` and adjust as needed:

```bash
cp .env.example .env
```

| Variable | Default | Description |
|----------|---------|-------------|
| `DB_PATH` | `server/race-results.db` | Path to the SQLite database file (absolute or relative to server dir). Parent directories are created automatically. |
| `PORT` | `3001` | Server port |

### Production Build

```bash
npm run build
```

## Features

- **Race Types** — Define race types with custom discipline fields (e.g. swim, cycle, run for triathlon) and optional badge colors, used wherever the type's badge is shown
- **Result Types** — Time-based (how long it took), distance-based (how far you went in a fixed time), laps-based (how many laps you completed), points-based (a competition points total; lower is better), or weight-based (total weight lifted in kg; higher is better)
- **Races** — Named events with a type and location, reusable across years
- **Results** — Per-year results with discipline splits (times by default, or any unit such as kg or m), arbitrary additional info (weather, etc.), and notes
- **Dashboard** — Overview of all races and recent results
- **Race History** — Line chart showing progress over years, with a full results table
- **Photos** — Upload images per result (stored in SQLite); thumbnails shown on race history with a lightbox viewer
- **CRUD** — Full create, read, update, delete for race types, races, and results

## Project Structure

```
race-results/
├── server/                   # Express + SQLite backend
│   ├── src/
│   │   ├── index.ts          # App entry point
│   │   ├── database.ts       # SQLite setup, schema, seed data
│   │   ├── types.ts          # TypeScript interfaces
│   │   └── routes/
│   │       ├── raceTypes.ts  # Race type CRUD
│   │       ├── races.ts      # Race CRUD + history endpoint
│   │       ├── results.ts    # Result CRUD
│   │       └── images.ts     # Image upload/list/get/update/delete (sharp thumbnails)
│   └── package.json
├── client/                   # React + Vite frontend
│   ├── src/
│   │   ├── api.ts            # API client + helpers
│   │   ├── types.ts          # TypeScript interfaces
│   │   ├── App.tsx           # Routes
│   │   ├── main.tsx          # Entry point + MUI theme
│   │   ├── components/
│   │   │   ├── Layout.tsx    # AppBar + navigation
│   │   │   └── RaceTypeChip.tsx  # Race type badge, colored per type
│   │   └── pages/
│   │       ├── Dashboard.tsx
│   │       ├── ManageRaces.tsx
│   │       ├── RaceTypeManager.tsx
│   │       ├── RaceTypeHistory.tsx
│   │       ├── RaceHistory.tsx
│   │       └── ResultForm.tsx
│   └── package.json
└── package.json              # Root scripts (concurrently)
```

## API Endpoints

### Race Types

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/race-types` | List all race types |
| GET | `/api/race-types/:id` | Get a race type |
| POST | `/api/race-types` | Create a race type |
| PUT | `/api/race-types/:id` | Update a race type |
| DELETE | `/api/race-types/:id` | Delete a race type |

### Races

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/races` | List all races |
| GET | `/api/races/:id` | Get a race |
| POST | `/api/races` | Create a race |
| PUT | `/api/races/:id` | Update a race |
| DELETE | `/api/races/:id` | Delete a race (cascades to results) |
| GET | `/api/races/:id/results` | Get all results for a race |

### Results

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/results` | List all results (optional `?race_id=` filter) |
| GET | `/api/results/:id` | Get a result |
| POST | `/api/results` | Create a result |
| PUT | `/api/results/:id` | Update a result |
| DELETE | `/api/results/:id` | Delete a result |

### Images

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/results/:id/images` | List image metadata for a result (includes base64 thumbnail; no full `data`) |
| POST | `/api/results/:id/images` | Upload one image (`{filename, mime_type, data(base64 or data:URI), caption?}`). Max 10 MB / file, ≤20 / result, jpg/png/webp/gif. |
| GET | `/api/images/:id` | Get the full-size image bytes (immutable, long-cache) |
| PUT | `/api/images/:id` | Update `{caption?}` and/or `{sort_order?}` |
| DELETE | `/api/images/:id` | Delete an image |

## Database Schema

### race_types
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| name | TEXT | Unique name |
| discipline_fields | TEXT (JSON) | Array of splits, e.g. `["swim","cycle","run","strength:kg","endurance:m"]`. A bare name is a time split; `name:unit` is a plain number in that unit |
| result_type | TEXT | `"time"`, `"distance"`, `"laps"`, `"points"`, or `"kg"` |
| background_color | TEXT (nullable) | Badge fill as `#rrggbb`; NULL = default chip color |
| foreground_color | TEXT (nullable) | Badge text as `#rrggbb`; NULL = default text color, or auto black/white on a custom background |

### races
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| name | TEXT | Unique race name |
| race_type_id | INTEGER FK | References race_types |
| location | TEXT | Race location |

### race_results
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| race_id | INTEGER FK | References races (CASCADE delete) |
| year | INTEGER | Year of the result |
| total_time | INTEGER | Finish time in seconds (for time-based races) |
| distance | REAL | Distance in km (for distance-based races) |
| laps | INTEGER | Number of laps completed (for laps-based races) |
| points | REAL | Points total (for points-based races) |
| weight | REAL | Total weight lifted in kg (for kg-based races) |
| discipline_data | TEXT (JSON) | Key-value splits keyed by field name: seconds for time splits, the plain number for other units |
| additional_info | TEXT (JSON) | Arbitrary key-value pairs, e.g. `{"Weather": "Sunny"}` |
| notes | TEXT | Free-text notes |
| created_at | TEXT | Timestamp |
| updated_at | TEXT | Timestamp |

### race_images
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| result_id | INTEGER FK | References race_results (CASCADE delete) |
| filename | TEXT | Original filename (display only) |
| mime_type | TEXT | `image/jpeg`, `image/png`, `image/webp`, or `image/gif` |
| data | BLOB | Full-size image bytes |
| thumbnail | BLOB | Auto-generated ~400px WebP preview |
| caption | TEXT | Optional caption (nullable) |
| sort_order | INTEGER | Display order (auto = max+1 on insert) |
| created_at | TEXT | Timestamp |

## Seed Data

The database is seeded with default race types on first run:

| Type | Disciplines | Result Type |
|------|-------------|-------------|
| Running | — | Time |
| Triathlon | swim, bike, run | Time |
| Duathlon | run_1, bike, run_2 | Time |
| Hyrox | run_1, ski_erg, run_2, sled_push, run_3, sled_pull, run_4, burpee_broad_jumps, run_5, row, run_6, farmers_carry, run_7, sandbag_lunges, run_8, wall_balls, rox_zone | Time |
| Hyrox Simulation | same as Hyrox | Time |
| Hyrox Double | same as Hyrox | Time |
| Hyrox Double Simulation | same as Hyrox | Time |
| Hyrox Mixed Double | same as Hyrox | Time |
| Hyrox Mixed Double Simulation | same as Hyrox | Time |
| Hyrox Pro | same as Hyrox | Time |
| Hyrox Pro Simulation | same as Hyrox | Time |
| Hyrox Pro Double | same as Hyrox | Time |
| Hyrox Pro Double Simulation | same as Hyrox | Time |
| Hyrox Pro Mixed Double | same as Hyrox | Time |
| Hyrox Pro Mixed Double Simulation | same as Hyrox | Time |
| Swimming | — | Time |
| Cycling | — | Time |
| Timed Run | — | Distance |
| Timed Cycling | — | Distance |
| Backyard Ultra | — | Laps |
| ATHX | strength:kg, endurance:m, metcon_x | Points |
| Power Lifting | squat:kg, bench:kg, deadlift:kg | Weight (kg) |
