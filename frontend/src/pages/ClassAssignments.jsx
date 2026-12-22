import { useEffect, useState } from "react";
import api from "../api.js";

export default function ClassAssignments() {
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [modal, setModal] = useState(null);
  const [sel, setSel] = useState({ teacher_id: "", subject_id: "" });
  const [error, setError] = useState("");

  const load = async () => {
    const [ca, t, s] = await Promise.all([
      api.get("/teacher-classes"),
      api.get("/teachers"),
      api.get("/subjects"),
    ]);
    setClasses(ca.data);
    setTeachers(t.data);
    setSubjects(s.data);
  };
  useEffect(() => {
    load();
  }, []);

  const openModal = (cls) => {
    setModal(cls);
    setSel({ teacher_id: "", subject_id: "" });
    setError("");
  };

  const teacherSubjects = sel.teacher_id
    ? (() => {
        const t = teachers.find((t) => String(t.id) === String(sel.teacher_id));
        return subjects.filter((s) => s.department_id === t?.department_id);
      })()
    : [];

  const assign = async () => {
    if (!sel.teacher_id || !sel.subject_id)
      return setError("Select both a teacher and a subject.");
    setError("");
    try {
      await api.post(`/teacher-classes/${modal.id}/assign`, {
        teacher_id: parseInt(sel.teacher_id),
        subject_id: parseInt(sel.subject_id),
      });
      const updated = await api.get("/teacher-classes");
      setClasses(updated.data);
      setModal(updated.data.find((c) => c.id === modal.id));
      setSel({ teacher_id: "", subject_id: "" });
    } catch (err) {
      setError(err.response?.data?.error || "Error");
    }
  };

  const unassign = async (classId, teacher_id, subject_id) => {
    try {
      await api.delete(`/teacher-classes/${classId}/assign`, {
        data: { teacher_id, subject_id },
      });
      const updated = await api.get("/teacher-classes");
      setClasses(updated.data);
      if (modal) setModal(updated.data.find((c) => c.id === classId));
    } catch (err) {
      alert(err.response?.data?.error || "Error");
    }
  };

  return (
    <div>
      <h5 className="mb-3">Class Assignments</h5>
      <div className="card p-3">
        <table className="table table-hover table-sm">
          <thead className="table-light">
            <tr>
              <th>Class</th>
              <th>Homeroom Teacher</th>
              <th>Teaching Assignments</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {classes.map((c) => (
              <tr key={c.id}>
                <td>{c.grade_name}</td>
                <td>{c.homeroom_name || "—"}</td>
                <td>
                  {c.assignments.length === 0 ? (
                    <span className="text-muted small">None assigned</span>
                  ) : (
                    <div className="d-flex flex-wrap gap-1">
                      {c.assignments.map((a, i) => (
                        <span
                          key={i}
                          className="badge text-bg-primary d-flex align-items-center gap-1"
                          style={{ fontSize: 12 }}
                        >
                          {a.teacher_name} — {a.subject_name}
                          <span
                            style={{ cursor: "pointer", fontWeight: 700 }}
                            onClick={() =>
                              unassign(c.id, a.teacher_id, a.subject_id)
                            }
                          >
                            ×
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </td>
                <td>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => openModal(c)}
                  >
                    Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="modal d-block" tabIndex="-1">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  Assignments — {modal.grade_name}
                </h5>
                <button className="btn-close" onClick={() => setModal(null)} />
              </div>
              <div className="modal-body">
                <p className="text-muted small mb-2">Current assignments:</p>
                {modal.assignments.length === 0 ? (
                  <p className="text-muted small">No assignments yet.</p>
                ) : (
                  <div className="d-flex flex-wrap gap-2 mb-3">
                    {modal.assignments.map((a, i) => (
                      <span
                        key={i}
                        className="badge text-bg-primary d-flex align-items-center gap-2"
                        style={{ fontSize: 13 }}
                      >
                        {a.teacher_name} — {a.subject_name}
                        <span
                          className="text-white-50"
                          style={{ fontSize: 11 }}
                        >
                          ({a.department_name})
                        </span>
                        <span
                          style={{ cursor: "pointer", fontWeight: 700 }}
                          onClick={() =>
                            unassign(modal.id, a.teacher_id, a.subject_id)
                          }
                        >
                          ×
                        </span>
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-muted small mb-2">Add assignment:</p>
                <div className="d-flex gap-2 flex-wrap">
                  <select
                    className="form-select form-select-sm"
                    style={{ flex: 1 }}
                    value={sel.teacher_id}
                    onChange={(e) =>
                      setSel({ teacher_id: e.target.value, subject_id: "" })
                    }
                  >
                    <option value="">-- Teacher --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.department_name})
                      </option>
                    ))}
                  </select>
                  <select
                    className="form-select form-select-sm"
                    style={{ flex: 1 }}
                    value={sel.subject_id}
                    onChange={(e) =>
                      setSel({ ...sel, subject_id: e.target.value })
                    }
                    disabled={!sel.teacher_id}
                  >
                    <option value="">-- Subject --</option>
                    {teacherSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <button className="btn btn-primary btn-sm" onClick={assign}>
                    Assign
                  </button>
                </div>
                {error && <div className="text-danger small mt-2">{error}</div>}
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => setModal(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {modal && <div className="modal-backdrop show" />}
    </div>
  );
}
