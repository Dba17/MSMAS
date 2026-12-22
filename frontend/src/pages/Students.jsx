import { useEffect, useState } from "react";
import api from "../api.js";

const EMPTY = { first_name: "", last_name: "", gender: "male" };

export default function Students() {
  const role = localStorage.getItem("role");
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const limit = 10;

  const load = async (p = page) => {
    const { data } = await api.get(`/students?page=${p}&limit=${limit}`);
    setStudents(data.data);
    setTotal(data.total);
  };
  useEffect(() => {
    load();
  }, [page]);

  const openAdd = () => {
    setForm(EMPTY);
    setEditing(null);
    setError("");
    setModal(true);
  };
  const openEdit = (s) => {
    const parts = s.name.split(" ");
    setForm({
      first_name: parts[0] || "",
      last_name: parts.slice(1).join(" ") || "",
      gender: s.gender,
    });
    setEditing(s.id);
    setError("");
    setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    const nameRegex = /^[A-Za-z]+$/;
    if (!nameRegex.test(form.first_name.trim()))
      return setError("First name must contain letters only.");
    if (!nameRegex.test(form.last_name.trim()))
      return setError("Last name must contain letters only.");
    const name = `${form.first_name.trim()} ${form.last_name.trim()}`;
    try {
      if (editing)
        await api.put(`/students/${editing}`, { name, gender: form.gender });
      else await api.post("/students", { name, gender: form.gender });
      setModal(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Error saving student");
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this student?")) return;
    await api.delete(`/students/${id}`);
    load();
  };

  const pages = Math.ceil(total / limit);

  return (
    <div>
      <h5 className="mb-3">Students</h5>
      <div className="card p-3">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span className="text-muted small">{total} students total</span>
          {role === "admin" && (
            <button className="btn btn-primary btn-sm" onClick={openAdd}>
              + Add Student
            </button>
          )}
        </div>
        <table className="table table-hover table-sm">
          <thead className="table-light">
            <tr>
              <th>Student ID</th>
              <th>Name</th>
              <th>Gender</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td>{s.student_id}</td>
                <td>{s.name}</td>
                <td>{s.gender}</td>
                <td>
                  {role === "admin" && (
                    <>
                      <button
                        className="btn btn-outline-secondary btn-sm me-1"
                        onClick={() => openEdit(s)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => remove(s.id)}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="d-flex gap-1 mt-2">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              className={`btn btn-sm ${page === i + 1 ? "btn-primary" : "btn-outline-secondary"}`}
              onClick={() => setPage(i + 1)}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      {modal && (
        <div className="modal d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {editing ? "Edit Student" : "Add Student"}
                </h5>
                <button className="btn-close" onClick={() => setModal(false)} />
              </div>
              <form onSubmit={save}>
                <div className="modal-body">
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
                    <label className="form-label">Gender</label>
                    <select
                      className="form-select"
                      value={form.gender}
                      onChange={(e) =>
                        setForm({ ...form, gender: e.target.value })
                      }
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  </div>
                  {error && <div className="text-danger small">{error}</div>}
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {modal && <div className="modal-backdrop show" />}
    </div>
  );
}
