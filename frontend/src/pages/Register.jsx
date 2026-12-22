import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api.js";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    department_id: "",
    subject_ids: [],
    password: "",
    confirm_password: "",
  });
  const [depts, setDepts] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/departments").then((r) => setDepts(r.data || []));
  }, []);

  useEffect(() => {
    if (!form.department_id) {
      setSubjects([]);
      setForm((f) => ({ ...f, subject_ids: [] }));
      return;
    }
    api.get("/subjects").then((r) => {
      setSubjects(
        (r.data || []).filter(
          (s) => String(s.department_id) === String(form.department_id),
        ),
      );
      setForm((f) => ({ ...f, subject_ids: [] }));
    });
  }, [form.department_id]);

  const toggleSubject = (id) => {
    setForm((f) => ({
      ...f,
      subject_ids: f.subject_ids.includes(id)
        ? f.subject_ids.filter((s) => s !== id)
        : [...f.subject_ids, id],
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const nameRegex = /^[A-Za-z]+$/;
    if (!nameRegex.test(form.first_name.trim()))
      return setError("First name must contain letters only.");
    if (!nameRegex.test(form.last_name.trim()))
      return setError("Last name must contain letters only.");
    if (form.password !== form.confirm_password)
      return setError("Passwords do not match.");
    if (form.password.length < 4)
      return setError("Password must be at least 4 characters.");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", {
        first_name: form.first_name,
        last_name: form.last_name,
        department_id: form.department_id,
        subject_ids: form.subject_ids,
        password: form.password,
      });
      setSuccess(`Registration successful! Your ID is: ${data.username}`);
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed.");
    }
    setLoading(false);
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light">
      <div className="card shadow p-4" style={{ width: 440 }}>
        <h4 className="text-center mb-1">MSMAS</h4>
        <p className="text-center text-muted small mb-4">
          Teacher Registration
        </p>

        {success ? (
          <div className="text-center">
            <div className="text-success fw-semibold mb-2">{success}</div>
            <p className="text-muted small mb-3">
              Save your ID — you'll use it to log in.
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
                  onChange={(e) =>
                    setForm({ ...form, first_name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="col">
                <label className="form-label">Last Name</label>
                <input
                  className="form-control"
                  value={form.last_name}
                  onChange={(e) =>
                    setForm({ ...form, last_name: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label">Department</label>
              <select
                className="form-select"
                value={form.department_id}
                onChange={(e) =>
                  setForm({ ...form, department_id: e.target.value })
                }
                required
              >
                <option value="">-- Select Department --</option>
                {depts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {form.department_id && (
              <div className="mb-3">
                <label className="form-label">Subjects</label>
                {subjects.length === 0 ? (
                  <p className="text-muted small">
                    No subjects in this department.
                  </p>
                ) : (
                  <div className="d-flex flex-wrap gap-2 mt-1">
                    {subjects.map((s) => (
                      <label
                        key={s.id}
                        className="d-flex align-items-center gap-1 px-2 py-1 rounded border"
                        style={{
                          cursor: "pointer",
                          fontSize: 13,
                          background: form.subject_ids.includes(s.id)
                            ? "#eff6ff"
                            : "#fff",
                          borderColor: form.subject_ids.includes(s.id)
                            ? "#3b82f6"
                            : "#dee2e6",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={form.subject_ids.includes(s.id)}
                          onChange={() => toggleSubject(s.id)}
                        />
                        {s.name}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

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
            <div className="mb-3">
              <label className="form-label">Confirm Password</label>
              <input
                className="form-control"
                type="password"
                value={form.confirm_password}
                onChange={(e) =>
                  setForm({ ...form, confirm_password: e.target.value })
                }
                required
              />
            </div>

            {error && <div className="text-danger small mb-2">{error}</div>}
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
              Are you a student?{" "}
              <Link to="/register-student">Register as student</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
