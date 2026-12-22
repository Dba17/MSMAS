import { Router } from "express";
import pool from "../db.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();

// STUDENT: Get only the logged-in student's dashboard
router.get("/me/dashboard", authenticate, async (req, res) => {
  if (req.user.role !== "student") {
    return res.status(403).json({
      error: "Student access required",
    });
  }

  try {
    // Find the student using the authenticated account ID.
    const enrollmentResult = await pool.query(
      `SELECT
         s.id AS student_record_id,
         s.student_id AS student_code,
         s.name AS student_name,
         e.id AS enrollment_id,
         e.class_id,
         e.grade,
         e.academic_year,
         e.semester,
         c.grade_name
       FROM students s
       JOIN enrollments e ON e.student_id = s.id
       JOIN classes c ON c.id = e.class_id
       WHERE s.user_id = $1
       ORDER BY e.academic_year DESC, e.semester DESC, e.id DESC
       LIMIT 1`,
      [req.user.id],
    );

    if (!enrollmentResult.rowCount) {
      return res.status(404).json({
        error: "Student record or enrollment not found",
      });
    }

    const enrollment = enrollmentResult.rows[0];

    // Get subjects assigned to this student's class.
    // Marks are returned only for this student's enrollment.
    const subjectsResult = await pool.query(
      `SELECT
         sub.id AS subject_id,
         sub.name AS subject_name,
         m.score
       FROM teaching_assignments ta
       JOIN subjects sub ON sub.id = ta.subject_id
       LEFT JOIN marks m
         ON m.subject_id = sub.id
         AND m.enrollment_id = $1
       WHERE ta.class_id = $2
       ORDER BY sub.name`,
      [enrollment.enrollment_id, enrollment.class_id],
    );

    const subjects = subjectsResult.rows.map((subject) => ({
      subject_id: subject.subject_id,
      subject_name: subject.subject_name,
      score: subject.score === null ? null : Number(subject.score),
    }));

    const totalSubjects = subjects.length;
    const markedSubjects = subjects.filter(
      (subject) => subject.score !== null,
    ).length;

    const allMarksEntered =
      totalSubjects > 0 && markedSubjects === totalSubjects;

    const total = allMarksEntered
      ? subjects.reduce((sum, subject) => sum + subject.score, 0)
      : null;

    const average = allMarksEntered
      ? Number((total / totalSubjects).toFixed(2))
      : null;

    let rank = null;

    // Calculate rank only among students with all assigned marks.
    if (allMarksEntered) {
      const rankResult = await pool.query(
        `WITH class_subjects AS (
           SELECT DISTINCT subject_id
           FROM teaching_assignments
           WHERE class_id = $1
         ),
         progress AS (
           SELECT
             e.id AS enrollment_id,
             COUNT(m.id) FILTER (
               WHERE m.subject_id IN (
                 SELECT subject_id FROM class_subjects
               )
             ) AS marked_count,
             AVG(m.score) FILTER (
               WHERE m.subject_id IN (
                 SELECT subject_id FROM class_subjects
               )
             ) AS average
           FROM enrollments e
           LEFT JOIN marks m ON m.enrollment_id = e.id
           WHERE e.class_id = $1
             AND e.academic_year = $2
             AND e.semester = $3
           GROUP BY e.id
         ),
         ranked AS (
           SELECT
             enrollment_id,
             RANK() OVER (ORDER BY average DESC) AS rank_position
           FROM progress
           WHERE marked_count = (
             SELECT COUNT(*) FROM class_subjects
           )
           AND (
             SELECT COUNT(*) FROM class_subjects
           ) > 0
         )
         SELECT rank_position
         FROM ranked
         WHERE enrollment_id = $4`,
        [
          enrollment.class_id,
          enrollment.academic_year,
          enrollment.semester,
          enrollment.enrollment_id,
        ],
      );

      rank = rankResult.rows[0]?.rank_position ?? null;
    }

    res.json({
      student: {
        name: enrollment.student_name,
        student_code: enrollment.student_code,
      },
      enrollment: {
        class_id: enrollment.class_id,
        class_name: enrollment.grade_name,
        grade: enrollment.grade,
        academic_year: enrollment.academic_year,
        semester: enrollment.semester,
      },
      subjects,
      summary: {
        totalSubjects,
        markedSubjects,
        allMarksEntered,
        total,
        average,
        rank,
      },
    });
  } catch (err) {
    console.error("Student dashboard error:", err.message);
    res.status(500).json({
      error: "Failed to load student dashboard",
    });
  }
});

// ADMIN: Get students with pagination
router.get("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const studentsResult = await pool.query(
      "SELECT * FROM students ORDER BY id LIMIT $1 OFFSET $2",
      [limit, offset],
    );

    const countResult = await pool.query(
      "SELECT COUNT(*) AS total FROM students",
    );

    res.json({
      data: studentsResult.rows,
      total: Number(countResult.rows[0].total),
      page,
      limit,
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
    const result = await pool.query(
      "SELECT student_id FROM students ORDER BY id ASC",
    );

    const existing = new Set(
      result.rows.map((row) => {
        const match = row.student_id.match(/^STU-(\d+)$/);
        return match ? parseInt(match[1], 10) : null;
      }),
    );

    let next = 1;
    while (existing.has(next)) next++;

    const student_id = `STU-${String(next).padStart(4, "0")}`;

    const insertResult = await pool.query(
      `INSERT INTO students (student_id, name, gender)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [student_id, name, gender],
    );

    res.status(201).json({
      message: "Student created",
      student_id,
      id: insertResult.rows[0].id,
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
      [name, gender, req.params.id],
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
      [req.params.id],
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
