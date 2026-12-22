import { Router } from "express";
import pool from "../db.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

// TEACHERS: Get their assigned subjects
router.get("/my-subjects", authenticate, async (req, res) => {
  try {
    if (req.user.role === "admin") return res.json([]);

    const teacher = await pool.query(
      "SELECT id FROM teachers WHERE user_id = $1",
      [req.user.id],
    );

    if (!teacher.rowCount) return res.json([]);

    const result = await pool.query(
      `SELECT DISTINCT s.id, s.name
       FROM teaching_assignments ta
       JOIN subjects s ON ta.subject_id = s.id
       WHERE ta.teacher_id = $1`,
      [teacher.rows[0].id],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Get teacher subjects error:", err.message);
    res.status(500).json({ error: "Failed to fetch subjects" });
  }
});

// TEACHERS: Get their assigned classes
router.get("/my-classes", authenticate, async (req, res) => {
  try {
    if (req.user.role === "admin") return res.json([]);

    const teacher = await pool.query(
      "SELECT id FROM teachers WHERE user_id = $1",
      [req.user.id],
    );

    if (!teacher.rowCount) return res.json([]);

    const result = await pool.query(
      `SELECT DISTINCT c.id, c.grade_name
       FROM teaching_assignments ta
       JOIN classes c ON ta.class_id = c.id
       WHERE ta.teacher_id = $1
       ORDER BY c.grade_name`,
      [teacher.rows[0].id],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Get teacher classes error:", err.message);
    res.status(500).json({ error: "Failed to fetch classes" });
  }
});

// GET marks for a class, academic year and semester
// ADMIN AND TEACHERS: Get marks for an authorized class
router.get("/", authenticate, async (req, res) => {
  const { class_id, academic_year, semester } = req.query;
  let teacherId = null;

  if (req.user.role !== "admin" && req.user.role !== "teacher") {
    return res.status(403).json({
      error: "Access denied",
    });
  }

  if (!class_id || !academic_year || !semester) {
    return res.status(400).json({
      error: "class_id, academic_year and semester are required",
    });
  }

  try {
    // Teachers can only access classes and subjects assigned to them.
    if (req.user.role === "teacher") {
      const teacher = await pool.query(
        "SELECT id FROM teachers WHERE user_id = $1",
        [req.user.id],
      );

      if (!teacher.rowCount) {
        return res.status(403).json({
          error: "Teacher record not found",
        });
      }

      teacherId = teacher.rows[0].id;

      const assignment = await pool.query(
        `SELECT 1
         FROM teaching_assignments
         WHERE teacher_id = $1
         AND class_id = $2`,
        [teacherId, class_id],
      );

      if (!assignment.rowCount) {
        return res.status(403).json({
          error: "You are not assigned to this class",
        });
      }
    }

    const result = await pool.query(
      `SELECT
         m.id,
         m.score,
         m.subject_id,
         sub.name AS subject_name,
         m.enrollment_id,
         s.student_id,
         s.name AS student_name
       FROM marks m
       JOIN enrollments e ON m.enrollment_id = e.id
       JOIN students s ON e.student_id = s.id
       JOIN subjects sub ON m.subject_id = sub.id
       WHERE e.class_id = $1
       AND e.academic_year = $2
       AND e.semester = $3
       AND (
         $4::integer IS NULL
         OR m.subject_id IN (
           SELECT subject_id
           FROM teaching_assignments
           WHERE teacher_id = $4
           AND class_id = $1
         )
       )
       ORDER BY s.name, sub.name`,
      [class_id, academic_year, semester, teacherId],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Get marks error:", err.message);
    res.status(500).json({
      error: "Failed to fetch marks",
    });
  }
});

// TEACHERS: Submit marks
router.post("/", authenticate, async (req, res) => {
  const { enrollment_id, subject_id, score } = req.body;

  if (req.user.role !== "teacher") {
    return res.status(403).json({
      error: "Only teachers can enter marks",
    });
  }

  if (
    enrollment_id == null ||
    subject_id == null ||
    score == null ||
    !Number.isFinite(Number(score)) ||
    Number(score) < 0 ||
    Number(score) > 100
  ) {
    return res.status(400).json({
      error: "Valid enrollment, subject and score (0-100) are required",
    });
  }

  try {
    const teacher = await pool.query(
      "SELECT id FROM teachers WHERE user_id = $1",
      [req.user.id],
    );

    if (!teacher.rowCount) {
      return res.status(403).json({
        error: "Teacher record not found",
      });
    }

    const teacherId = teacher.rows[0].id;

    // Verify the teacher is assigned to this class and subject
    const classCheck = await pool.query(
      `SELECT 1
       FROM teaching_assignments ta
       JOIN enrollments e ON e.class_id = ta.class_id
       WHERE e.id = $1
       AND ta.teacher_id = $2
       AND ta.subject_id = $3`,
      [enrollment_id, teacherId, subject_id],
    );

    if (!classCheck.rowCount) {
      return res.status(403).json({
        error: "Not assigned to teach this subject in this class",
      });
    }

    // A submitted mark cannot be edited by the teacher
    const existing = await pool.query(
      `SELECT id FROM marks
       WHERE enrollment_id = $1
       AND subject_id = $2`,
      [enrollment_id, subject_id],
    );

    if (existing.rowCount) {
      return res.status(403).json({
        error: "Mark already submitted and cannot be edited.",
      });
    }

    await pool.query(
      `INSERT INTO marks (enrollment_id, subject_id, score)
       VALUES ($1, $2, $3)`,
      [enrollment_id, subject_id, Number(score)],
    );

    res.json({ message: "Mark saved" });
  } catch (err) {
    console.error("Save mark error:", err.message);
    res.status(400).json({ error: "Could not save mark" });
  }
});

export default router;
