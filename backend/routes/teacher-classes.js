
import { Router } from "express";
import pool from "../db.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();

// GET all classes with teaching assignments
router.get("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const classesResult = await pool.query(`
      SELECT
        c.id,
        c.grade_name,
        t.id AS homeroom_id,
        t.name AS homeroom_name
      FROM classes c
      LEFT JOIN teachers t ON c.homeroom_teacher_id = t.id
      ORDER BY c.grade_name
    `);

    const assignmentsResult = await pool.query(`
      SELECT
        ta.class_id,
        ta.teacher_id,
        ta.subject_id,
        t.name AS teacher_name,
        s.name AS subject_name,
        d.name AS department_name
      FROM teaching_assignments ta
      JOIN teachers t ON ta.teacher_id = t.id
      JOIN subjects s ON ta.subject_id = s.id
      LEFT JOIN departments d ON t.department_id = d.id
    `);

    const result = classesResult.rows.map((c) => ({
      ...c,
      assignments: assignmentsResult.rows.filter(
        (a) => a.class_id === c.id
      )
    }));

    res.json(result);
  } catch (err) {
    console.error("Get teaching assignments error:", err.message);
    res.status(500).json({ error: "Failed to fetch assignments" });
  }
});

// ASSIGN teacher and subject to class
router.post(
  "/:class_id/assign",
  authenticate,
  requireAdmin,
  async (req, res) => {
    const { class_id } = req.params;
    const { teacher_id, subject_id } = req.body;

    if (!teacher_id || !subject_id) {
      return res.status(400).json({
        error: "teacher_id and subject_id required"
      });
    }

    try {
      await pool.query(
        `INSERT INTO teaching_assignments
         (teacher_id, subject_id, class_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (teacher_id, subject_id, class_id) DO NOTHING`,
        [teacher_id, subject_id, class_id]
      );

      res.json({ message: "Assignment created" });
    } catch (err) {
      console.error("Create assignment error:", err.message);
      res.status(400).json({ error: "Could not create assignment" });
    }
  }
);

// REMOVE teacher assignment
router.delete(
  "/:class_id/assign",
  authenticate,
  requireAdmin,
  async (req, res) => {
    const { class_id } = req.params;
    const { teacher_id, subject_id } = req.body;

    try {
      const result = await pool.query(
        `DELETE FROM teaching_assignments
         WHERE teacher_id = $1
         AND subject_id = $2
         AND class_id = $3`,
        [teacher_id, subject_id, class_id]
      );

      res.json({
        message: result.rowCount
          ? "Assignment removed"
          : "Assignment not found"
      });
    } catch (err) {
      console.error("Remove assignment error:", err.message);
      res.status(400).json({ error: "Could not remove assignment" });
    }
  }
);

export default router;
