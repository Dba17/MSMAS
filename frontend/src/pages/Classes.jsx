import { useEffect, useState } from "react";
import api from "../api.js";

const EMPTY = { grade_name: "", homeroom_teacher_id: "" };

export default function Classes() {
  const [items, setItems] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    const [c, t] = await Promise.all([
      api.get("/classes"),
      api.get("/teachers"),
    ]);
    setItems(c.data);
    setTeachers(t.data);
  };
  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setForm(EMPTY);
    setEditing(null);
    setError("");
    setModal(true);
  };
  const openEdit = (c) => {
    setForm({
      grade_name: c.grade_name,
      homeroom_teacher_id: c.homeroom_teacher_id || "",
    });
    setEditing(c.id);
    setError("");
    setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editing) await api.put(`/classes/${editing}`, form);
      else await api.post("/classes", form);
      setModal(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Error");
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this class?")) return;
    try {
      await api.delete(`/classes/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.error || "Error");
    }
  };

  return (
    <div>
      <h5 className="mb-3">Classes</h5>
      <div className="card p-3">
        <div className="d-flex justify-content-end mb-3">
          <button className="btn btn-primary btn-sm" onClick={openAdd}>
            + Add Class
          </button>
        </div>
        <table className="table table-hover table-sm">
          <thead className="table-light">
            <tr>
              <th>Grade Name</th>
              <th>Homeroom Teacher</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>{c.grade_name}</td>
                <td>{c.teacher_name || "—"}</td>
                <td>
                  <button
                    className="btn btn-outline-secondary btn-sm me-1"
                    onClick={() => openEdit(c)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => remove(c.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="modal d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {editing ? "Edit Class" : "Add Class"}
                </h5>
                <button className="btn-close" onClick={() => setModal(false)} />
              </div>
              <form onSubmit={save}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Grade Name</label>
                    <input
                      className="form-control"
                      value={form.grade_name}
                      onChange={(e) =>
                        setForm({ ...form, grade_name: e.target.value })
                      }
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Homeroom Teacher</label>
                    <select
                      className="form-select"
                      value={form.homeroom_teacher_id}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          homeroom_teacher_id: e.target.value,
                        })
                      }
                    >
                      <option value="">Select teacher</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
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
