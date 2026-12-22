// One-off cleanup: removes the audit-log feature from the live msmas database.
// Run with:  node drop-audit-log.mjs   (requires MySQL to be running)
import mysql from "mysql2/promise";

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "msmas",
});

const [trg] = await conn.query(
  "SELECT trigger_name FROM information_schema.triggers WHERE trigger_schema='msmas'",
);
console.log("Triggers found:", trg.map((t) => t.trigger_name).join(", ") || "(none)");
for (const t of trg) await conn.query(`DROP TRIGGER IF EXISTS \`${t.trigger_name}\``);

const [tbl] = await conn.query("SHOW TABLES LIKE 'audit_log'");
if (tbl.length) {
  await conn.query("DROP TABLE audit_log");
  console.log("Dropped table audit_log");
} else {
  console.log("audit_log table not present");
}

const [after] = await conn.query(
  "SELECT trigger_name FROM information_schema.triggers WHERE trigger_schema='msmas'",
);
console.log("Triggers remaining:", after.map((t) => t.trigger_name).join(", ") || "(none)");
await conn.end();
