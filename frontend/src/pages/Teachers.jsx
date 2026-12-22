import { useEffect, useState } from "react";
import api from "../api.js";

export default function Teachers() {
  const [items, setItems] = useState([]);
  const [depts, setDepts] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    name: "",
    department_id: "",
    subject_ids: [],
  });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    const [t, d, s] = await Promise.all([
      api.get("/teachers"),
      api.get("/departments"),
      api.get("/subjects"),
    ]);
    setItems(t.data);
    setDepts(d.data);
    setSubjects(s.data);
  };
  useEffect(() => {
    load();
  }, []);

  const openEdit = (t) => {
    setForm({
      name: t.name,
      department_id: t.department_id || "",
      subject_ids: t.subjects?.map((s) => s.id) || [],
    });
    setEditing(t.id);
    setError("");
    setModal(true);
  };

  const toggleSubject = (id) => {
    setForm((f) => ({
      ...f,
      subject_ids: f.subject_ids.includes(id)
        ? f.subject_ids.filter((s) => s !== id)
        : [...f.subject_ids, id],
    }));
  };

  const deptSubjects = subjects.filter(
    (s) => String(s.department_id) === String(form.department_id),
  );

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.put(`/teachers/${editing}`, {
        name: form.name,
        department_id: form.department_id,
        subject_ids: form.subject_ids,
      });
      setModal(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Error");
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this teacher?")) return;
    try {
      await api.delete(`/teachers/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.error || "Error");
    }
  };

  return (
    <div>
      <h5 className="mb-3">Teachers</h5>
      <div className="card p-3">
        <table className="table table-hover table-sm">
          <thead className="table-light">
            <tr>
              <th>Name</th>
              <th>Username</th>
              <th>Department</th>
              <th>Subjects</th>
              <th>Homeroom Class</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td>{t.username}</td>
                <td>{t.department_name || "—"}</td>
                <td>
                  {t.subjects?.length
                    ? t.subjects.map((s) => s.name).join(", ")
                    : "—"}
                </td>
                <td>{t.homeroom_class || "—"}</td>
                <td>
                  <button
                    className="btn btn-outline-secondary btn-sm me-1"
                    onClick={() => openEdit(t)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => remove(t.id)}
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
                <h5 className="modal-title">Edit Teacher</h5>
                <button className="btn-close" onClick={() => setModal(false)} />
              </div>
              <form onSubmit={save}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Full Name</label>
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
                        setForm({
                          ...form,
                          department_id: e.target.value,
                          subject_ids: [],
                        })
                      }
                    >
                      <option value="">Select department</option>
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
                      <div className="d-flex flex-wrap gap-2 mt-1">
                        {deptSubjects.map((s) => (
                          <label
                            key={s.id}
                            className="d-flex align-items-center gap-1"
                            style={{ fontSize: 13, cursor: "pointer" }}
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
                    </div>
                  )}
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
