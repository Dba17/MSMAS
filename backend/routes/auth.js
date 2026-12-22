import { Router } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import pool from "../db.js";

const router = Router();

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const nameRegex = /^[A-Za-z]+$/;

// Generate a unique username inside the current transaction.
async function generateUsername(client, prefix) {
  // Prevent simultaneous registrations from selecting the same username.
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [prefix]);

  let next = 1;

  while (true) {
    const username = `${prefix}-${String(next).padStart(4, "0")}`;

    const existing = await client.query(
      "SELECT id FROM users WHERE username = $1",
      [username],
    );

    if (existing.rows.length === 0) {
      return username;
    }

    next++;
  }
}

// LOGIN
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    const result = await pool.query("SELECT * FROM users WHERE username = $1", [
      username,
    ]);

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        error: "Invalid username or password",
      });
    }

    let displayName = user.username;

    if (user.role === "teacher") {
      const teacher = await pool.query(
        "SELECT name FROM teachers WHERE user_id = $1",
        [user.id],
      );

      if (teacher.rows.length) {
        displayName = teacher.rows[0].name;
      }
    }

    if (user.role === "student") {
      const student = await pool.query(
        "SELECT name FROM students WHERE user_id = $1",
        [user.id],
      );

      if (student.rows.length) {
        displayName = student.rows[0].name;
      }
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        name: displayName,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" },
    );

    return res.json({
      token,
      role: user.role,
      username: user.username,
      name: displayName,
    });
  } catch (err) {
    console.error("Login error:", err.message);

    return res.status(500).json({
      error: "Server error",
    });
  }
});

// TEACHER REGISTRATION
router.post("/register", async (req, res) => {
  const { first_name, last_name, department_id, password } = req.body;

  if (!first_name || !last_name || !department_id || !password) {
    return res.status(400).json({
      error: "All fields are required",
    });
  }

  if (typeof password !== "string" || password.length < 8) {
    return res.status(400).json({
      error: "Password must contain at least 8 characters",
    });
  }

  if (!nameRegex.test(first_name.trim()) || !nameRegex.test(last_name.trim())) {
    return res.status(400).json({
      error: "Names must contain letters only",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const department = await client.query(
      "SELECT id FROM departments WHERE id = $1",
      [department_id],
    );

    if (!department.rows.length) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        error: "Invalid department",
      });
    }

    const username = await generateUsername(client, "TCH");

    const fullName = `${first_name.trim()} ${last_name.trim()}`;

    const hashedPassword = await bcrypt.hash(password, 12);

    const userResult = await client.query(
      `INSERT INTO users (username, password, role)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [username, hashedPassword, "teacher"],
    );

    await client.query(
      `INSERT INTO teachers (user_id, name, department_id)
       VALUES ($1, $2, $3)`,
      [userResult.rows[0].id, fullName, department_id],
    );

    await client.query("COMMIT");

    return res.status(201).json({
      message: "Teacher registration successful!",
      username,
    });
  } catch (err) {
    await client.query("ROLLBACK");

    console.error("Teacher registration error:", err.message);

    return res.status(500).json({
      error: "Teacher registration failed",
    });
  } finally {
    client.release();
  }
});

// STUDENT REGISTRATION
router.post("/register-student", async (req, res) => {
  const { first_name, middle_name, last_name, gender, password } = req.body;

  const email = (req.body.email || "").trim().toLowerCase();

  if (!first_name || !last_name || !email || !gender || !password) {
    return res.status(400).json({
      error: "First name, last name, gender, email and password are required",
    });
  }

  if (typeof password !== "string" || password.length < 8) {
    return res.status(400).json({
      error: "Password must contain at least 8 characters",
    });
  }

  if (
    !nameRegex.test(first_name.trim()) ||
    !nameRegex.test(last_name.trim()) ||
    (middle_name && !nameRegex.test(middle_name.trim()))
  ) {
    return res.status(400).json({
      error: "Names must contain letters only",
    });
  }

  if (!emailRegex.test(email)) {
    return res.status(400).json({
      error: "Invalid email address",
    });
  }

  if (!["male", "female"].includes(gender)) {
    return res.status(400).json({
      error: "Invalid gender",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const duplicate = await client.query(
      "SELECT id FROM students WHERE email = $1",
      [email],
    );

    if (duplicate.rows.length) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        error: "This email is already registered",
      });
    }

    // Generate a unique student username.
    const username = await generateUsername(client, "STU");

    const fullName = [first_name, middle_name, last_name]
      .map((s) => s?.trim())
      .filter(Boolean)
      .join(" ");

    // Hash the password before saving it.
    const hashedPassword = await bcrypt.hash(password, 12);

    const userResult = await client.query(
      `INSERT INTO users (username, password, role)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [username, hashedPassword, "student"],
    );

    await client.query(
      `INSERT INTO students
       (student_id, name, gender, first_name, middle_name,
        last_name, email, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        username,
        fullName,
        gender,
        first_name.trim(),
        middle_name?.trim() || null,
        last_name.trim(),
        email,
        userResult.rows[0].id,
      ],
    );

    await client.query("COMMIT");

    return res.status(201).json({
      message: "Registration successful!",
      username,
    });
  } catch (err) {
    await client.query("ROLLBACK");

    console.error("Student registration error:", err.message);

    return res.status(500).json({
      error: "Student registration failed",
    });
  } finally {
    client.release();
  }
});

export default router;
