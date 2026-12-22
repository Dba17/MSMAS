
import { Router } from "express";
import pool from "../db.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();

// GET all departments
router.get("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM departments ORDER BY id"
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Get departments error:", err.message);
    res.status(500).json({ error: "Failed to fetch departments" });
  }
});

// CREATE department
router.post("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "INSERT INTO departments (name) VALUES ($1) RETURNING *",
      [req.body.name]
    );

    res.status(201).json({
      message: "Department created",
      department: result.rows[0]
    });
  } catch (err) {
    console.error("Create department error:", err.message);
    res.status(400).json({ error: "Could not create department" });
  }
});

// UPDATE department
router.put("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "UPDATE departments SET name = $1 WHERE id = $2 RETURNING *",
      [req.body.name, req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Department not found" });
    }

    res.json({
      message: "Department updated",
      department: result.rows[0]
    });
  } catch (err) {
    console.error("Update department error:", err.message);
    res.status(400).json({ error: "Could not update department" });
  }
});

// DELETE department
router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM departments WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Department not found" });
    }

    res.json({ message: "Department deleted" });
  } catch (err) {
    console.error("Delete department error:", err.message);
    res.status(400).json({ error: "Could not delete department" });
  }
});

export default router;
