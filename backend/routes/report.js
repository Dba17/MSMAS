import { Router } from "express";
import pool from "../db.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

router.get("/", authenticate, async (req, res) => {
  if (req.user.role !== "admin" && req.user.role !== "teacher") {
    return res.status(403).json({
      error: "Only administrators and teachers can access class reports",
    });
  }
  const { class_id, academic_year, semester } = req.query;

  if (!class_id || !academic_year || !semester) {
    return res.status(400).json({
      error: "class_id, academic_year and semester are required",
    });
  }

  try {
    // Teachers can only view reports for their homeroom classes
    if (req.user.role === "teacher") {
      const teacher = await pool.query(
        "SELECT id FROM teachers WHERE user_id = $1",
        [req.user.id],
      );

      if (!teacher.rowCount) {
        return res.status(403).json({ error: "Teacher not found" });
      }

      const cls = await pool.query(
        `SELECT id FROM classes
         WHERE id = $1 AND homeroom_teacher_id = $2`,
        [class_id, teacher.rows[0].id],
      );

      if (!cls.rowCount) {
        return res.status(403).json({
          error: "Not authorized to view this class report",
        });
      }
    }

    // Get all enrollments for this class/year/semester
    const enrollmentsResult = await pool.query(
      `SELECT
         e.id AS enrollment_id,
         s.student_id AS student_code,
         s.name AS student_name,
         s.gender
       FROM enrollments e
       JOIN students s ON e.student_id = s.id
       WHERE e.class_id = $1
       AND e.academic_year = $2
       AND e.semester = $3`,
      [class_id, academic_year, semester],
    );

    const allEnrollments = enrollmentsResult.rows;
    const enrollmentIds = allEnrollments.map(
      (enrollment) => enrollment.enrollment_id,
    );

    // Store marks by enrollment and subject
    const markMap = {};
    const enteredSubjectIds = new Set();

    if (enrollmentIds.length > 0) {
      const marksResult = await pool.query(
        `SELECT enrollment_id, subject_id, score
         FROM marks
         WHERE enrollment_id = ANY($1::int[])`,
        [enrollmentIds],
      );

      marksResult.rows.forEach((mark) => {
        if (!markMap[mark.enrollment_id]) {
          markMap[mark.enrollment_id] = {};
        }

        markMap[mark.enrollment_id][mark.subject_id] = Number(mark.score);

        enteredSubjectIds.add(mark.subject_id);
      });
    }

    // Count subjects that have at least one submitted mark
    const totalSubjects = enteredSubjectIds.size;

    // Get calculated report from the PostgreSQL view
    const reportResult = await pool.query(
      `SELECT *
       FROM student_report
       WHERE class_id = $1
       AND academic_year = $2
       AND semester = $3
       ORDER BY rank_position`,
      [class_id, academic_year, semester],
    );

    const subjectsResult = await pool.query(
      "SELECT id, name FROM subjects ORDER BY name",
    );

    // Show totals, averages and rankings only when all marks are entered
    const enriched = reportResult.rows.map((row) => {
      const studentSubjectCount = Object.keys(
        markMap[row.enrollment_id] || {},
      ).length;

      const allMarksEntered =
        totalSubjects > 0 && studentSubjectCount >= totalSubjects;

      return {
        ...row,
        marks: markMap[row.enrollment_id] || {},
        average: allMarksEntered ? row.average : null,
        total: allMarksEntered ? row.total : null,
        rank_position: allMarksEntered ? row.rank_position : null,
        status: allMarksEntered ? row.status : "Incomplete",
      };
    });

    // Get class information
    const classResult = await pool.query(
      `SELECT
         c.grade_name,
         t.name AS teacher_name
       FROM classes c
       LEFT JOIN teachers t
         ON c.homeroom_teacher_id = t.id
       WHERE c.id = $1`,
      [class_id],
    );

    const classInfo = classResult.rows[0] || null;

    // Include students who have no marks yet
    const reportIds = new Set(enriched.map((row) => row.enrollment_id));

    const incomplete = allEnrollments
      .filter((enrollment) => !reportIds.has(enrollment.enrollment_id))
      .map((enrollment) => ({
        ...enrollment,
        total: null,
        average: null,
        status: "Incomplete",
        rank_position: null,
        marks: {},
      }));

    res.json({
      subjects: subjectsResult.rows,
      report: [...enriched, ...incomplete],
      classInfo,
    });
  } catch (err) {
    console.error("Generate report error:", err.message);
    res.status(500).json({
      error: "Failed to generate student report",
    });
  }
});

export default router;
