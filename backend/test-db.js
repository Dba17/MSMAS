
import "dotenv/config";
import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

try {
  const result = await pool.query(
    "SELECT current_database() AS database, version()"
  );

  console.log("Database connected successfully!");
  console.log(result.rows[0]);
} catch (error) {
  console.error("Database connection failed:", error.message);
} finally {
  await pool.end();
}
