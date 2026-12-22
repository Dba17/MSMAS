
import { Router } from "express";
import pool from "../db.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();

// GET all subjects
router.get("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        s.*,
        d.name AS department_name,
        EXISTS (
          SELECT 1
          FROM marks m
          WHERE m.subject_id = s.id
        ) AS has_marks
      FROM subjects s
      JOIN departments d ON s.department_id = d.id
      ORDER BY s.id
    `);

    res.json(result.rows);
  } catch (err) {
    console.error("Get subjects error:", err.message);
    res.status(500).json({ error: "Failed to fetch subjects" });
  }
});

// CREATE subject
router.post("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `INSERT INTO subjects (name, department_id)
       VALUES ($1, $2)
       RETURNING *`,
      [req.body.name, req.body.department_id]
    );

    res.status(201).json({
      message: "Subject created",
      subject: result.rows[0]
    });
  } catch (err) {
    console.error("Create subject error:", err.message);
    res.status(400).json({ error: "Could not create subject" });
  }
});

// UPDATE subject
router.put("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const marks = await pool.query(
      "SELECT COUNT(*)::INTEGER AS cnt FROM marks WHERE subject_id = $1",
      [req.params.id]
    );

    if (marks.rows[0].cnt > 0) {
      return res.status(400).json({
        error: "Cannot edit subject: marks exist for this subject."
      });
    }

    const result = await pool.query(
      `UPDATE subjects
       SET name = $1, department_id = $2
       WHERE id = $3
       RETURNING *`,
      [req.body.name, req.body.department_id, req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Subject not found" });
    }

    res.json({
      message: "Subject updated",
      subject: result.rows[0]
    });
  } catch (err) {
    console.error("Update subject error:", err.message);
    res.status(400).json({ error: "Could not update subject" });
  }
});

// DELETE subject
router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM subjects WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Subject not found" });
    }

    res.json({ message: "Subject deleted" });
  } catch (err) {
    console.error("Delete subject error:", err.message);
    res.status(400).json({ error: "Could not delete subject" });
  }
});

export default router;
