import { Router } from "express";
import pool from "../db.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

// ADMIN DASHBOARD STATISTICS
router.get("/admin", authenticate, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      error: "Administrator access required",
    });
  }
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM students) AS "totalStudents",
        (SELECT COUNT(*) FROM teachers) AS "totalTeachers",
        (SELECT COUNT(*) FROM classes) AS "totalClasses",
        (SELECT COUNT(*) FROM subjects) AS "totalSubjects"
    `);

    const stats = result.rows[0];

    res.json({
      totalStudents: Number(stats.totalStudents),
      totalTeachers: Number(stats.totalTeachers),
      totalClasses: Number(stats.totalClasses),
      totalSubjects: Number(stats.totalSubjects),
    });
  } catch (err) {
    console.error("Admin stats error:", err.message);
    res.status(500).json({ error: "Failed to fetch admin statistics" });
  }
});

// TEACHER DASHBOARD STATISTICS
router.get("/teacher", authenticate, async (req, res) => {
  if (req.user.role !== "teacher") {
    return res.status(403).json({
      error: "Teacher access required"
    });
  }
  try {
    const teacherResult = await pool.query(
      `SELECT id, name
       FROM teachers
       WHERE user_id = $1`,
      [req.user.id],
    );

    if (!teacherResult.rowCount) {
      return res.json({
        subjects: [],
        totalStudents: 0,
        name: "",
      });
    }

    const teacherId = teacherResult.rows[0].id;
    const teacherName = teacherResult.rows[0].name;

    // Get teacher's assigned subjects
    const subjectsResult = await pool.query(
      `SELECT DISTINCT s.id, s.name
       FROM teaching_assignments ta
       JOIN subjects s ON ta.subject_id = s.id
       WHERE ta.teacher_id = $1
       ORDER BY s.name`,
      [teacherId],
    );

    // Count distinct enrolled students across the teacher's assigned classes
    const studentsResult = await pool.query(
      `SELECT COUNT(DISTINCT e.student_id) AS "totalStudents"
       FROM enrollments e
       JOIN teaching_assignments ta ON ta.class_id = e.class_id
       WHERE ta.teacher_id = $1`,
      [teacherId],
    );

    res.json({
      subjects: subjectsResult.rows,
      totalStudents: Number(studentsResult.rows[0].totalStudents),
      name: teacherName,
    });
  } catch (err) {
    console.error("Teacher stats error:", err.message);
    res.status(500).json({ error: "Failed to fetch teacher statistics" });
  }
});

export default router;
