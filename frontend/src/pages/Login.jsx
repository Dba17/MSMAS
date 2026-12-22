import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api.js";

export default function Login() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/auth/login", form);
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("username", data.username);
      localStorage.setItem("name", data.name);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed");
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light">
      <div className="card shadow p-4" style={{ width: 360 }}>
        <h4 className="text-center mb-1">MSMAS</h4>
        <p className="text-center text-muted small mb-4">
          Student Academic Record Management
        </p>
        <form onSubmit={submit}>
          <div className="mb-3">
            <label className="form-label">Username</label>
            <input
              className="form-control"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
            />
          </div>
          <div className="mb-3">
            <label className="form-label">Password</label>
            <input
              className="form-control"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          {error && <div className="text-danger small mb-2">{error}</div>}
          <button className="btn btn-primary w-100" type="submit">
            Login
          </button>
        </form>
        <p className="text-center mt-3 small text-muted">
          New teacher?{" "}
          <button
            type="button"
            className="btn btn-link p-0 small"
            onClick={() => navigate("/register")}
          >
            Register here
          </button>
        </p>
        <p className="text-center small text-muted">
          Are you a student?{" "}
          <button
            type="button"
            className="btn btn-link p-0 small"
            onClick={() => navigate("/register-student")}
          >
            Register here
          </button>
        </p>
      </div>
    </div>
  );
}
