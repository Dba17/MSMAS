
import { Router } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { randomInt } from "node:crypto";
import pool from "../db.js";
import { sendStudentCredentials } from "../mailer.js";

const router = Router();

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const nameRegex = /^[A-Za-z]+$/;

function generatePassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let password = "MSM-";

  for (let i = 0; i < 8; i++) {
    password += chars[randomInt(chars.length)];
  }

  return password;
}

// LOGIN
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    const result = await pool.query(
      "SELECT * FROM users WHERE username = $1",
      [username]
    );

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        error: "Invalid username or password"
      });
    }

    let displayName = user.username;

    if (user.role === "teacher") {
      const teacher = await pool.query(
        "SELECT name FROM teachers WHERE user_id = $1",
        [user.id]
      );

      if (teacher.rows.length) {
        displayName = teacher.rows[0].name;
      }
    }

    if (user.role === "student") {
      const student = await pool.query(
        "SELECT name FROM students WHERE user_id = $1",
        [user.id]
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
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({
      token,
      role: user.role,
      username: user.username,
      name: displayName
    });

  } catch (err) {
    console.error("Login error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// TEACHER REGISTRATION
router.post("/register", async (req, res) => {
  const {
    first_name,
    last_name,
    department_id,
    password
  } = req.body;

  if (!first_name || !last_name || !department_id || !password) {
    return res.status(400).json({
      error: "All fields are required"
    });
  }

  if (typeof password !== "string" || password.length < 8) {
    return res.status(400).json({
      error: "Password must contain at least 8 characters"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const department = await client.query(
      "SELECT id FROM departments WHERE id = $1",
      [department_id]
    );

    if (!department.rows.length) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "Invalid department"
      });
    }

    const existing = await client.query(
      `SELECT username
       FROM users
       WHERE username LIKE 'TEACH-%'
       ORDER BY username DESC
       LIMIT 1
       FOR UPDATE`
    );

    let nextNum = 1;

    if (existing.rows.length) {
      const num = parseInt(
        existing.rows[0].username.split("-")[1],
        10
      );

      if (!Number.isNaN(num)) nextNum = num + 1;
    }

    const username = `TEACH-${String(nextNum).padStart(4, "0")}`;
    const fullName = `${first_name.trim()} ${last_name.trim()}`;
    const hashedPassword = await bcrypt.hash(password, 12);

    const userResult = await client.query(
      `INSERT INTO users (username, password, role)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [username, hashedPassword, "teacher"]
    );

    await client.query(
      `INSERT INTO teachers (user_id, name, department_id)
       VALUES ($1, $2, $3)`,
      [userResult.rows[0].id, fullName, department_id]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Registration successful",
      username
    });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Teacher registration error:", err.message);

    res.status(500).json({
      error: "Teacher registration failed"
    });

  } finally {
    client.release();
  }
});

// STUDENT REGISTRATION
router.post("/register-student", async (req, res) => {
  const { first_name, middle_name, last_name, gender } = req.body;

  const email = (req.body.email || "").trim().toLowerCase();

  if (!first_name || !last_name || !email || !gender) {
    return res.status(400).json({
      error: "First name, last name, gender and email are required"
    });
  }

  if (!nameRegex.test(first_name.trim()) ||
      !nameRegex.test(last_name.trim()) ||
      (middle_name && !nameRegex.test(middle_name.trim()))) {
    return res.status(400).json({
      error: "Names must contain letters only"
    });
  }

  if (!emailRegex.test(email)) {
    return res.status(400).json({
      error: "Invalid email address"
    });
  }

  if (!["male", "female"].includes(gender)) {
    return res.status(400).json({
      error: "Invalid gender"
    });
  }

  let username;
  let password;
  let fullName;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const duplicate = await client.query(
      "SELECT id FROM students WHERE email = $1",
      [email]
    );

    if (duplicate.rows.length) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        error: "This email is already registered"
      });
    }

    const existing = await client.query(
      "SELECT student_id FROM students"
    );

    const taken = existing.rows
      .map(row => parseInt(row.student_id.split("-")[1], 10))
      .filter(Number.isInteger);

    let next = 1;

    while (taken.includes(next)) next++;

    username = `STU-${String(next).padStart(4, "0")}`;
    password = generatePassword();

    fullName = [
      first_name,
      middle_name,
      last_name
    ]
      .map(s => s?.trim())
      .filter(Boolean)
      .join(" ");

    const hashedPassword = await bcrypt.hash(password, 12);

    const userResult = await client.query(
      `INSERT INTO users (username, password, role)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [username, hashedPassword, "student"]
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
        userResult.rows[0].id
      ]
    );

    await client.query("COMMIT");

  } catch (err) {
    await client.query("ROLLBACK");

    console.error("Student registration error:", err.message);

    return res.status(500).json({
      error: "Student registration failed"
    });

  } finally {
    client.release();
  }

  let emailSent = true;

  try {
    await sendStudentCredentials({
      to: email,
      fullName,
      username,
      password
    });
  } catch (mailErr) {
    console.error("Email error:", mailErr.message);
    emailSent = false;
  }

  res.status(201).json({
    message: emailSent
      ? "Registration successful. Your credentials have been sent to your email."
      : "Registration successful, but the email could not be sent. Contact the administrator.",
    username,
    email_sent: emailSent
  });
});

export default router;
