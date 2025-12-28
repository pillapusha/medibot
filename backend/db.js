import sqlite3 from "sqlite3";

const db = new sqlite3.Database("./medibot.db");

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT,
      role TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS history (
      id TEXT PRIMARY KEY,
      userId TEXT,
      symptoms TEXT,
      result TEXT,
      language TEXT,
      createdAt TEXT
    )
  `);
});

export default db;
