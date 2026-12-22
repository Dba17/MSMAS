
import { Router } from "express";
import pool from "../db.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();

// GET enrollments

// ADMIN: Get all enrollments
// TEACHER: Get enrollments only in assigned classes
router.get("/", authenticate, async (req, res) => {
  if (!["admin", "teacher"].includes(req.user.role)) {
    return res.status(403).json({
      error: "Access denied"
    });
  }

  try {
    const { class_id, academic_year, semester } = req.query;

    let query = `
      SELECT
        e.*,
        s.student_id,
        s.name AS student_name,
        c.grade_name
      FROM enrollments e
      JOIN students s ON e.student_id = s.id
      JOIN classes c ON e.class_id = c.id
      WHERE 1 = 1
    `;

    const params = [];

    if (req.user.role === "teacher") {
      const teacherResult = await pool.query(
        "SELECT id FROM teachers WHERE user_id = $1",
        [req.user.id]
      );

      if (!teacherResult.rowCount) {
        return res.status(403).json({
          error: "Teacher record not found"
        });
      }

      params.push(teacherResult.rows[0].id);
      query += `
        AND EXISTS (
          SELECT 1
          FROM teaching_assignments ta
          WHERE ta.class_id = e.class_id
          AND ta.teacher_id = $${params.length}
        )
      `;
    }

    if (class_id) {
      params.push(class_id);
      query += ` AND e.class_id = $${params.length}`;
    }

    if (academic_year) {
      params.push(academic_year);
      query += ` AND e.academic_year = $${params.length}`;
    }

    if (semester) {
      params.push(semester);
      query += ` AND e.semester = $${params.length}`;
    }

    query += " ORDER BY e.id";

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error("Get enrollments error:", err.message);
    res.status(500).json({
      error: "Failed to fetch enrollments"
    });
  }
});


// CREATE enrollment
router.post("/", authenticate, requireAdmin, async (req, res) => {
  const { student_id, class_id, grade, academic_year, semester } = req.body;

  if (!["2026", "2027"].includes(String(academic_year))) {
    return res.status(400).json({
      error: "Academic year must be 2026 or 2027."
    });
  }

  try {
    await pool.query(
      `INSERT INTO enrollments
       (student_id, class_id, grade, academic_year, semester)
       VALUES ($1, $2, $3, $4, $5)`,
      [student_id, class_id, grade, academic_year, semester]
    );

    res.status(201).json({ message: "Student enrolled" });
  } catch (err) {
    console.error("Create enrollment error:", err.message);
    res.status(400).json({ error: "Could not enroll student" });
  }
});

// PROMOTE students who passed
router.post("/promote", authenticate, requireAdmin, async (req, res) => {
  const { class_id, academic_year, semester } = req.body;

  if (!class_id || !academic_year || !semester) {
    return res.status(400).json({
      error: "class_id, academic_year and semester are required."
    });
  }

  const fromSemester = String(semester);
  const isEndOfYear = fromSemester === "2";
  const nextYear = String(parseInt(academic_year, 10) + 1);

  if (isEndOfYear && !["2026", "2027"].includes(nextYear)) {
    return res.status(400).json({
      error: "Cannot promote beyond 2027."
    });
  }

  if (!["1", "2"].includes(fromSemester)) {
    return res.status(400).json({ error: "Semester must be 1 or 2." });
  }

  if (!["2026", "2027"].includes(String(academic_year))) {
    return res.status(400).json({ error: "Invalid academic year." });
  }

  const toSemester = isEndOfYear ? "1" : "2";
  const toYear = isEndOfYear ? nextYear : String(academic_year);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const enrollmentsResult = await client.query(
      `SELECT id, student_id, class_id, grade, academic_year
       FROM enrollments
       WHERE class_id = $1
       AND academic_year = $2
       AND semester = $3`,
      [class_id, academic_year, fromSemester]
    );

    const enrollments = enrollmentsResult.rows;

    if (!enrollments.length) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: `No semester ${fromSemester} enrollments found.`
      });
    }

    // Calculate average marks for all enrollments in one query
    const averagesResult = await client.query(
      `SELECT
         enrollment_id,
         COALESCE(ROUND(AVG(score)::numeric, 2), 0) AS average
       FROM marks
       WHERE enrollment_id = ANY($1::int[])
       GROUP BY enrollment_id`,
      [enrollments.map((enrollment) => enrollment.id)]
    );

    const averages = new Map(
      averagesResult.rows.map((row) => [
        row.enrollment_id,
        Number(row.average)
      ])
    );

    const passed = enrollments.filter(
      (enrollment) => (averages.get(enrollment.id) || 0) >= 50
    );

    if (!passed.length) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: `No students passed semester ${fromSemester}.`
      });
    }

    let enrolled = 0;

    for (const enrollment of passed) {
      const insertResult = await client.query(
        `INSERT INTO enrollments
         (student_id, class_id, grade, academic_year, semester)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING
         RETURNING id`,
        [
          enrollment.student_id,
          enrollment.class_id,
          enrollment.grade,
          toYear,
          toSemester
        ]
      );

      if (insertResult.rowCount > 0) {
        enrolled++;
      }
    }

    await client.query("COMMIT");

    const label = isEndOfYear
      ? `semester 1 of ${toYear}`
      : `semester 2 of ${academic_year}`;

    res.json({
      message: `${enrolled} student(s) promoted to ${label}.`,
      promoted: enrolled,
      passed: passed.length
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Promote students error:", err.message);
    res.status(500).json({ error: "Failed to promote students" });
  } finally {
    client.release();
  }
});

// DELETE all enrollments for a class and semester
router.delete("/all", authenticate, requireAdmin, async (req, res) => {
  const { class_id, academic_year, semester } = req.query;

  if (!class_id || !academic_year || !semester) {
    return res.status(400).json({
      error: "class_id, academic_year and semester are required."
    });
  }

  try {
    const result = await pool.query(
      `DELETE FROM enrollments
       WHERE class_id = $1
       AND academic_year = $2
       AND semester = $3`,
      [class_id, academic_year, semester]
    );

    res.json({
      message: `${result.rowCount} enrollment(s) removed.`
    });
  } catch (err) {
    console.error("Delete enrollments error:", err.message);
    res.status(500).json({ error: "Failed to delete enrollments" });
  }
});

// DELETE one enrollment
router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM enrollments WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Enrollment not found" });
    }

    res.json({ message: "Enrollment removed" });
  } catch (err) {
    console.error("Delete enrollment error:", err.message);
    res.status(400).json({ error: "Could not remove enrollment" });
  }
});

export default router;
