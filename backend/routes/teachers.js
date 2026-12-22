
import { Router } from "express";
import pool from "../db.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();

// GET all teachers with their departments, classes and subjects
router.get("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const teachersResult = await pool.query(`
      SELECT
        t.*,
        u.username,
        d.name AS department_name,
        c.grade_name AS homeroom_class
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      LEFT JOIN departments d ON t.department_id = d.id
      LEFT JOIN classes c ON c.homeroom_teacher_id = t.id
      ORDER BY t.id
    `);

    const subjectsResult = await pool.query(`
      SELECT DISTINCT
        ta.teacher_id,
        s.id AS subject_id,
        s.name AS subject_name
      FROM teaching_assignments ta
      JOIN subjects s ON ta.subject_id = s.id
    `);

    const teachers = teachersResult.rows.map((teacher) => ({
      ...teacher,
      subjects: subjectsResult.rows
        .filter((subject) => subject.teacher_id === teacher.id)
        .map((subject) => ({
          id: subject.subject_id,
          name: subject.subject_name
        }))
    }));

    res.json(teachers);
  } catch (err) {
    console.error("Get teachers error:", err.message);
    res.status(500).json({ error: "Failed to fetch teachers" });
  }
});

// UPDATE teacher
router.put("/:id", authenticate, requireAdmin, async (req, res) => {
  const { name, department_id, subject_ids } = req.body;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const teacherResult = await client.query(
      "SELECT id FROM teachers WHERE id = $1",
      [req.params.id]
    );

    if (!teacherResult.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Teacher not found" });
    }

    await client.query(
      `UPDATE teachers
       SET name = $1, department_id = $2
       WHERE id = $3`,
      [name, department_id, req.params.id]
    );

    if (Array.isArray(subject_ids)) {
      // Save the existing class assignments before deleting anything
      const classesResult = await client.query(
        `SELECT DISTINCT class_id
         FROM teaching_assignments
         WHERE teacher_id = $1`,
        [req.params.id]
      );

      await client.query(
        "DELETE FROM teaching_assignments WHERE teacher_id = $1",
        [req.params.id]
      );

      // Re-create assignments for the previous classes
      for (const subjectId of subject_ids) {
        for (const { class_id } of classesResult.rows) {
          await client.query(
            `INSERT INTO teaching_assignments
             (teacher_id, subject_id, class_id)
             VALUES ($1, $2, $3)
             ON CONFLICT (teacher_id, subject_id, class_id) DO NOTHING`,
            [req.params.id, subjectId, class_id]
          );
        }
      }
    }

    await client.query("COMMIT");

    res.json({ message: "Teacher updated" });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Update teacher error:", err.message);
    res.status(500).json({ error: "Failed to update teacher" });
  } finally {
    client.release();
  }
});

// DELETE teacher
router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const teacherResult = await client.query(
      "SELECT user_id FROM teachers WHERE id = $1",
      [req.params.id]
    );

    if (!teacherResult.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Teacher not found" });
    }

    const classResult = await client.query(
      `SELECT id
       FROM classes
       WHERE homeroom_teacher_id = $1
       LIMIT 1`,
      [req.params.id]
    );

    if (classResult.rowCount > 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "Cannot delete: teacher is a homeroom teacher"
      });
    }

    const marksResult = await client.query(
      `SELECT m.id
       FROM marks m
       JOIN enrollments e ON m.enrollment_id = e.id
       JOIN classes c ON e.class_id = c.id
       WHERE c.homeroom_teacher_id = $1
       LIMIT 1`,
      [req.params.id]
    );

    if (marksResult.rowCount > 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "Cannot delete: teacher has mark records"
      });
    }

    const userId = teacherResult.rows[0].user_id;

    await client.query(
      "DELETE FROM teachers WHERE id = $1",
      [req.params.id]
    );

    await client.query(
      "DELETE FROM users WHERE id = $1",
      [userId]
    );

    await client.query("COMMIT");

    res.json({ message: "Teacher deleted" });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Delete teacher error:", err.message);
    res.status(500).json({ error: "Failed to delete teacher" });
  } finally {
    client.release();
  }
});

export default router;
