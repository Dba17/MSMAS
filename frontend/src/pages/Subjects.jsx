import { useEffect, useState } from "react";
import api from "../api.js";

const EMPTY = { name: "", department_id: "" };

export default function Subjects() {
  const role = localStorage.getItem("role");
  const [items, setItems] = useState([]);
  const [depts, setDepts] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [rowError, setRowError] = useState({});

  const load = async () => {
    const [s, d] = await Promise.all([
      api.get("/subjects"),
      api.get("/departments"),
    ]);
    setItems(s.data);
    setDepts(d.data);
  };
  useEffect(() => {
    load();
  }, []);

  const openAdd = (dept_id = "") => {
    setForm({ ...EMPTY, department_id: dept_id });
    setEditing(null);
    setError("");
    setModal(true);
  };
  const openEdit = (s) => {
    setForm({ name: s.name, department_id: s.department_id });
    setEditing(s.id);
    setError("");
    setRowError((prev) => ({ ...prev, [s.id]: "" }));
    setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editing) await api.put(`/subjects/${editing}`, form);
      else await api.post("/subjects", form);
      setModal(false);
      load();
    } catch (err) {
      const msg = err.response?.data?.error || "Error";
      setError(msg);
      if (editing) {
        setRowError((prev) => ({ ...prev, [editing]: msg }));
        setModal(false);
      }
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this subject?")) return;
    setRowError((prev) => ({ ...prev, [id]: "" }));
    try {
      await api.delete(`/subjects/${id}`);
      load();
    } catch (err) {
      setRowError((prev) => ({
        ...prev,
        [id]: err.response?.data?.error || "Error",
      }));
    }
  };

  const grouped = depts.map((d) => ({
    ...d,
    subjects: items.filter((s) => s.department_id === d.id),
  }));

  return (
    <div>
      <h5 className="mb-3">Subjects</h5>
      {role === "admin" && (
        <div className="d-flex justify-content-end mb-3">
          <button className="btn btn-primary btn-sm" onClick={() => openAdd()}>
            + Add Subject
          </button>
        </div>
      )}
      <div className="d-flex flex-column gap-3">
        {grouped.map((dept) => (
          <div className="card p-3" key={dept.id}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="mb-0">{dept.name}</h6>
              {role === "admin" && (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => openAdd(dept.id)}
                >
                  + Add
                </button>
              )}
            </div>
            {dept.subjects.length === 0 ? (
              <p className="text-muted small mb-0">No subjects yet.</p>
            ) : (
              <table className="table table-hover table-sm mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Subject Name</th>
                    {role === "admin" && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {dept.subjects.map((s, i) => (
                    <tr key={s.id}>
                      <td>{i + 1}</td>
                      <td>{s.name}</td>
                      {role === "admin" && (
                        <td>
                          <button
                            className="btn btn-outline-secondary btn-sm me-1"
                            onClick={() => openEdit(s)}
                            disabled={s.has_marks === true}
                            title={
                              s.has_marks === true
                                ? "Cannot edit: marks exist for this subject"
                                : ""
                            }
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => remove(s.id)}
                          >
                            Delete
                          </button>
                          {rowError[s.id] && (
                            <div className="text-danger small mt-1">
                              {rowError[s.id]}
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))}
      </div>

      {modal && (
        <div className="modal d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {editing ? "Edit Subject" : "Add Subject"}
                </h5>
                <button className="btn-close" onClick={() => setModal(false)} />
              </div>
              <form onSubmit={save}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Name</label>
                    <input
                      className="form-control"
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      required
                    />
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
                      <option value="">Select department</option>
                      {depts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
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
