
import { Router } from "express";
import pool from "../db.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();

// GET all classes
router.get("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.*, t.name AS teacher_name
      FROM classes c
      LEFT JOIN teachers t
        ON c.homeroom_teacher_id = t.id
      ORDER BY c.id
    `);

    res.json(result.rows);
  } catch (err) {
    console.error("Get classes error:", err.message);
    res.status(500).json({ error: "Failed to fetch classes" });
  }
});

// CREATE class
router.post("/", authenticate, requireAdmin, async (req, res) => {
  const { grade_name, homeroom_teacher_id } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO classes (grade_name, homeroom_teacher_id)
       VALUES ($1, $2)
       RETURNING *`,
      [grade_name, homeroom_teacher_id]
    );

    res.status(201).json({
      message: "Class created",
      class: result.rows[0]
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(400).json({
        error: "Class name or teacher already assigned"
      });
    }

    console.error("Create class error:", err.message);
    res.status(500).json({ error: "Failed to create class" });
  }
});

// UPDATE class
router.put("/:id", authenticate, requireAdmin, async (req, res) => {
  const { grade_name, homeroom_teacher_id } = req.body;

  try {
    const result = await pool.query(
      `UPDATE classes
       SET grade_name = $1, homeroom_teacher_id = $2
       WHERE id = $3
       RETURNING *`,
      [grade_name, homeroom_teacher_id, req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Class not found" });
    }

    res.json({
      message: "Class updated",
      class: result.rows[0]
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(400).json({
        error: "Teacher already assigned to another class, or class name already exists"
      });
    }

    console.error("Update class error:", err.message);
    res.status(500).json({ error: "Failed to update class" });
  }
});

// DELETE class
router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const enrollment = await pool.query(
      "SELECT id FROM enrollments WHERE class_id = $1 LIMIT 1",
      [req.params.id]
    );

    if (enrollment.rows.length > 0) {
      return res.status(400).json({
        error: "Cannot delete: class has active enrollments"
      });
    }

    const result = await pool.query(
      "DELETE FROM classes WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Class not found" });
    }

    res.json({ message: "Class deleted" });
  } catch (err) {
    console.error("Delete class error:", err.message);
    res.status(500).json({ error: "Failed to delete class" });
  }
});

export default router;
