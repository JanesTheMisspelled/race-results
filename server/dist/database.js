"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, "..", "..", ".env") });
const DB_PATH = process.env.DB_PATH || path_1.default.join(__dirname, "..", "race-results.db");
const dbDir = path_1.default.dirname(DB_PATH);
if (!fs_1.default.existsSync(dbDir)) {
    fs_1.default.mkdirSync(dbDir, { recursive: true });
}
const db = new better_sqlite3_1.default(DB_PATH);
db.pragma("journal_mode = DELETE");
db.pragma("foreign_keys = ON");
db.exec(`
  CREATE TABLE IF NOT EXISTS race_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    discipline_fields TEXT NOT NULL DEFAULT '[]',
    result_type TEXT NOT NULL DEFAULT 'time' CHECK(result_type IN ('time', 'distance', 'laps', 'points', 'kg')),
    background_color TEXT,
    foreground_color TEXT
  );

  CREATE TABLE IF NOT EXISTS races (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    race_type_id INTEGER NOT NULL,
    location TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (race_type_id) REFERENCES race_types(id) ON DELETE RESTRICT,
    UNIQUE(name)
  );

  CREATE TABLE IF NOT EXISTS race_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    race_id INTEGER NOT NULL,
    year INTEGER NOT NULL,
    total_time INTEGER NOT NULL DEFAULT 0,
    distance REAL NOT NULL DEFAULT 0,
    laps INTEGER NOT NULL DEFAULT 0,
    points REAL NOT NULL DEFAULT 0,
    weight REAL NOT NULL DEFAULT 0,
    discipline_data TEXT NOT NULL DEFAULT '{}',
    additional_info TEXT NOT NULL DEFAULT '{}',
    notes TEXT NOT NULL DEFAULT '',
    organizer_changed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (race_id) REFERENCES races(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS race_images (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    result_id INTEGER NOT NULL,
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    data BLOB NOT NULL,
    thumbnail BLOB NOT NULL,
    caption TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (result_id) REFERENCES race_results(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS race_type_shadows (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_race_type_id INTEGER NOT NULL,
    discipline_field TEXT NOT NULL,
    target_race_type_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (source_race_type_id) REFERENCES race_types(id) ON DELETE CASCADE,
    FOREIGN KEY (target_race_type_id) REFERENCES race_types(id) ON DELETE CASCADE,
    UNIQUE(source_race_type_id, discipline_field, target_race_type_id)
  );

  CREATE INDEX IF NOT EXISTS idx_race_images_result ON race_images(result_id);
  CREATE INDEX IF NOT EXISTS idx_race_type_shadows_target ON race_type_shadows(target_race_type_id);
`);
const hasResultType = db.prepare("PRAGMA table_info(race_types)").all().some((col) => col.name === "result_type");
if (!hasResultType) {
    db.exec("ALTER TABLE race_types ADD COLUMN result_type TEXT NOT NULL DEFAULT 'time' CHECK(result_type IN ('time', 'distance', 'laps', 'points', 'kg'))");
}
// The result_type CHECK constraint must list every result type. 'kg' is the
// newest, so any database that does not permit it yet (including pre-'points' ones)
// has a tighter constraint and gets its race_types table rebuilt.
const raceTypesSchema = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='race_types'").get();
if (raceTypesSchema && !raceTypesSchema.sql.includes("'kg'")) {
    db.pragma("foreign_keys = OFF");
    db.exec(`
    CREATE TABLE race_types__new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      discipline_fields TEXT NOT NULL DEFAULT '[]',
      result_type TEXT NOT NULL DEFAULT 'time' CHECK(result_type IN ('time', 'distance', 'laps', 'points', 'kg'))
    );
    INSERT INTO race_types__new (id, name, discipline_fields, result_type)
      SELECT id, name, discipline_fields, result_type FROM race_types;
    DROP TABLE race_types;
    ALTER TABLE race_types__new RENAME TO race_types;
  `);
    db.pragma("foreign_keys = ON");
}
// Badge colors were added after the race_types table; both are nullable.
const raceTypeColumns = db.prepare("PRAGMA table_info(race_types)").all().map((col) => col.name);
for (const column of ["background_color", "foreground_color"]) {
    if (!raceTypeColumns.includes(column)) {
        db.exec(`ALTER TABLE race_types ADD COLUMN ${column} TEXT`);
    }
}
const hasDistance = db.prepare("PRAGMA table_info(race_results)").all().some((col) => col.name === "distance");
if (!hasDistance) {
    db.exec("ALTER TABLE race_results ADD COLUMN distance REAL NOT NULL DEFAULT 0");
}
const hasLaps = db.prepare("PRAGMA table_info(race_results)").all().some((col) => col.name === "laps");
if (!hasLaps) {
    db.exec("ALTER TABLE race_results ADD COLUMN laps INTEGER NOT NULL DEFAULT 0");
}
const hasPoints = db.prepare("PRAGMA table_info(race_results)").all().some((col) => col.name === "points");
if (!hasPoints) {
    db.exec("ALTER TABLE race_results ADD COLUMN points REAL NOT NULL DEFAULT 0");
}
const hasWeight = db.prepare("PRAGMA table_info(race_results)").all().some((col) => col.name === "weight");
if (!hasWeight) {
    db.exec("ALTER TABLE race_results ADD COLUMN weight REAL NOT NULL DEFAULT 0");
}
const hasOrganizerChanged = db.prepare("PRAGMA table_info(race_results)").all().some((col) => col.name === "organizer_changed");
if (!hasOrganizerChanged) {
    db.exec("ALTER TABLE race_results ADD COLUMN organizer_changed INTEGER NOT NULL DEFAULT 0");
}
const seedRaceTypes = db.prepare("SELECT COUNT(*) as count FROM race_types").get();
if (seedRaceTypes.count === 0) {
    const insertType = db.prepare("INSERT INTO race_types (name, discipline_fields, result_type) VALUES (?, ?, ?)");
    insertType.run("Running", JSON.stringify([]), "time");
    insertType.run("Triathlon", JSON.stringify(["swim", "cycle", "run"]), "time");
    insertType.run("Duathlon", JSON.stringify(["run_1", "cycle", "run_2"]), "time");
    // Hyrox variants share the same course: 8x1km runs interleaved with 8 workout stations; rox_zone = transition zone.
    const hyroxFields = JSON.stringify([
        "run_1", "ski_erg", "run_2", "sled_push", "run_3", "sled_pull", "run_4",
        "burpee_broad_jumps", "run_5", "row", "run_6", "farmers_carry", "run_7",
        "sandbag_lunges", "run_8", "wall_balls", "rox_zone",
    ]);
    insertType.run("Hyrox", hyroxFields, "time");
    insertType.run("Hyrox Simulation", hyroxFields, "time");
    insertType.run("Hyrox Double", hyroxFields, "time");
    insertType.run("Hyrox Double Simulation", hyroxFields, "time");
    insertType.run("Hyrox Mixed Double", hyroxFields, "time");
    insertType.run("Hyrox Mixed Double Simulation", hyroxFields, "time");
    insertType.run("Hyrox Pro", hyroxFields, "time");
    insertType.run("Hyrox Pro Simulation", hyroxFields, "time");
    insertType.run("Hyrox Pro Double", hyroxFields, "time");
    insertType.run("Hyrox Pro Double Simulation", hyroxFields, "time");
    insertType.run("Hyrox Pro Mixed Double", hyroxFields, "time");
    insertType.run("Hyrox Pro Mixed Double Simulation", hyroxFields, "time");
    insertType.run("Swimming", JSON.stringify([]), "time");
    insertType.run("Cycling", JSON.stringify([]), "time");
    insertType.run("Timed Run", JSON.stringify([]), "distance");
    insertType.run("Timed Cycling", JSON.stringify([]), "distance");
    insertType.run("Laps", JSON.stringify([]), "laps");
    // ATHX is decided on a points total (lowest ranks first) across three workouts with
    // different units: Strength (kg lifted), Endurance (m) and MetCon X (time).
    insertType.run("ATHX", JSON.stringify(["strength:kg", "endurance:m", "metcon_x"]), "points");
    insertType.run("Power Lifting", JSON.stringify(["squat:kg", "bench:kg", "deadlift:kg"]), "kg");
}
exports.default = db;
//# sourceMappingURL=database.js.map