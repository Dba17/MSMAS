
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

import authRoutes from "./routes/auth.js";
import studentRoutes from "./routes/students.js";
import departmentRoutes from "./routes/departments.js";
import subjectRoutes from "./routes/subjects.js";
import teacherRoutes from "./routes/teachers.js";
import classRoutes from "./routes/classes.js";
import enrollmentRoutes from "./routes/enrollments.js";
import markRoutes from "./routes/marks.js";
import reportRoutes from "./routes/report.js";
import teacherClassRoutes from "./routes/teacher-classes.js";
import statsRoutes from "./routes/stats.js";

import { nullify } from "./middleware/nullify.js";
import pool from "./db.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use(nullify);

// Health check
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "MSMAS Backend is running!"
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/marks", markRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/teacher-classes", teacherClassRoutes);
app.use("/api/stats", statsRoutes);

const PORT = process.env.PORT || 5000;

// Verify PostgreSQL connection before starting the server
pool.query("SELECT 1")
  .then(() => {
    console.log("PostgreSQL database connected successfully.");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to connect to PostgreSQL. Server not started.");
    console.error(err.message);
    process.exit(1);
  });
