// One-off runner: executes database/schema.sql against the local MySQL
// server, handling DELIMITER blocks (which the mysql2 driver doesn't parse).
import fs from "fs";
import mysql from "mysql2/promise";

const schemaPath = new URL("../database/schema.sql", import.meta.url);
const sql = fs.readFileSync(schemaPath, "utf8");

// Split into segments: default delimiter (;) and $-delimiter blocks
const segments = [];
const lines = sql.split("\n");
let current = { delim: ";", text: [] };
for (const line of lines) {
  const m = line.match(/^\s*DELIMITER\s+(.+?)\s*$/i);
  if (m) {
    segments.push(current);
    current = { delim: m[1], text: [] };
  } else {
    current.text.push(line);
  }
}
segments.push(current);

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  multipleStatements: false,
});

let executed = 0;
for (const seg of segments) {
  const text = seg.text.join("\n");
  // Split statements on the segment's delimiter at end-of-statement
  const stmts = text
    .split(seg.delim)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const stmt of stmts) {
    try {
      await conn.query(stmt);
      executed++;
    } catch (err) {
      console.error("FAILED:", err.message, "\n---\n", stmt.slice(0, 120));
      process.exit(1);
    }
  }
}
console.log(`Schema loaded: ${executed} statements executed.`);
await conn.end();
