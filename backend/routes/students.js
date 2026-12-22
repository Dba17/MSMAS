
import { Router } from "express";
import pool from "../db.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();

// GET students with pagination
router.get("/", authenticate, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const studentsResult = await pool.query(
      "SELECT * FROM students ORDER BY id LIMIT $1 OFFSET $2",
      [limit, offset]
    );

    const countResult = await pool.query(
      "SELECT COUNT(*) AS total FROM students"
    );

    res.json({
      data: studentsResult.rows,
      total: Number(countResult.rows[0].total),
      page,
      limit
    });
  } catch (err) {
    console.error("Get students error:", err.message);
    res.status(500).json({ error: "Failed to fetch students" });
  }
});

// CREATE student
router.post("/", authenticate, requireAdmin, async (req, res) => {
  const { name, gender } = req.body;

  if (!name || !gender) {
    return res.status(400).json({ error: "Name and gender are required" });
  }

  try {
    // Find existing student IDs
    const result = await pool.query(
      "SELECT student_id FROM students ORDER BY id ASC"
    );

    // Find the first available student number
    const existing = new Set(
      result.rows.map((row) => {
        const match = row.student_id.match(/^STU-(\\d+)$/);
        return match ? parseInt(match[1], 10) : null;
      })
    );

    let next = 1;
    while (existing.has(next)) {
      next++;
    }

    const student_id = `STU-${String(next).padStart(4, "0")}`;

    const insertResult = await pool.query(
      `INSERT INTO students (student_id, name, gender)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [student_id, name, gender]
    );

    res.status(201).json({
      message: "Student created",
      student_id,
      id: insertResult.rows[0].id
    });
  } catch (err) {
    console.error("Create student error:", err.message);
    res.status(400).json({ error: "Could not create student" });
  }
});

// UPDATE student
router.put("/:id", authenticate, requireAdmin, async (req, res) => {
  const { name, gender } = req.body;

  try {
    const result = await pool.query(
      `UPDATE students
       SET name = $1, gender = $2
       WHERE id = $3
       RETURNING id`,
      [name, gender, req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Student not found" });
    }

    res.json({ message: "Student updated" });
  } catch (err) {
    console.error("Update student error:", err.message);
    res.status(400).json({ error: "Could not update student" });
  }
});

// DELETE student
router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM students WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Student not found" });
    }

    res.json({ message: "Student deleted" });
  } catch (err) {
    console.error("Delete student error:", err.message);
    res.status(400).json({ error: "Could not delete student" });
  }
});

export default router;
