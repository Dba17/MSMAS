import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api.js";

export default function RegisterStudent() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    first_name: "",
    middle_name: "",
    last_name: "",
    gender: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) =>
    setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    const nameRegex = /^[A-Za-z]+$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!nameRegex.test(form.first_name.trim()))
      return setError("First name must contain letters only.");

    if (form.middle_name.trim() && !nameRegex.test(form.middle_name.trim()))
      return setError("Middle name must contain letters only.");

    if (!nameRegex.test(form.last_name.trim()))
      return setError("Last name must contain letters only.");

    if (!emailRegex.test(form.email.trim()))
      return setError("Please enter a valid email address.");

    if (!form.gender)
      return setError("Please select your gender.");

    if (form.password.length < 8)
      return setError("Password must contain at least 8 characters.");

    setLoading(true);

    try {
      const { data } = await api.post("/auth/register-student", {
        first_name: form.first_name.trim(),
        middle_name: form.middle_name.trim(),
        last_name: form.last_name.trim(),
        gender: form.gender,
        email: form.email.trim(),
        password: form.password,
      });

      setSuccess({
        message: data.message,
        username: data.username,
      });
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light">
      <div className="card shadow p-4" style={{ width: 440 }}>
        <h4 className="text-center mb-1">MSMAS</h4>
        <p className="text-center text-muted small mb-4">
          Student Registration
        </p>

        {success ? (
          <div className="text-center">
            <div className="text-success fw-semibold mb-3">
              {success.message}
            </div>

            <div className="alert alert-success">
              <div className="small mb-1">Your generated username</div>
              <h4 className="fw-bold mb-0">{success.username}</h4>
            </div>

            <p className="text-muted small">
              Keep your username and password safe. Use them to log in.
            </p>

            <button
              className="btn btn-primary w-100"
              onClick={() => navigate("/login")}
            >
              Go to Login
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="row g-2 mb-3">
              <div className="col">
                <label className="form-label">First Name</label>
                <input
                  className="form-control"
                  value={form.first_name}
                  onChange={set("first_name")}
                  required
                />
              </div>

              <div className="col">
                <label className="form-label">Middle Name</label>
                <input
                  className="form-control"
                  value={form.middle_name}
                  onChange={set("middle_name")}
                />
              </div>

              <div className="col">
                <label className="form-label">Last Name</label>
                <input
                  className="form-control"
                  value={form.last_name}
                  onChange={set("last_name")}
                  required
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label">Email</label>
              <input
                className="form-control"
                type="email"
                value={form.email}
                onChange={set("email")}
                required
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Password</label>
              <input
                className="form-control"
                type="password"
                value={form.password}
                onChange={set("password")}
                minLength={8}
                required
              />
              <div className="form-text">
                Use at least 8 characters.
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label">Gender</label>
              <select
                className="form-select"
                value={form.gender}
                onChange={set("gender")}
                required
              >
                <option value="">-- Select Gender --</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            {error && (
              <div className="text-danger small mb-2">{error}</div>
            )}

            <button
              className="btn btn-primary w-100"
              type="submit"
              disabled={loading}
            >
              {loading ? "Registering..." : "Register"}
            </button>

            <p className="text-center mt-3 small text-muted">
              Already have an account? <Link to="/login">Login</Link>
            </p>

            <p className="text-center small text-muted">
              Are you a teacher?{" "}
              <Link to="/register">Register as teacher</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
