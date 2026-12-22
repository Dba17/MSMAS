import { useEffect, useState } from "react";
import api from "../api.js";

const EMPTY = {
  student_id: "",
  class_id: "",
  grade: "",
  academic_year: "",
  semester: "1",
};

export default function Enrollments() {
  const [items, setItems] = useState([]);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [filter, setFilter] = useState({
    class_id: "",
    academic_year: "",
    semester: "",
  });
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [promoteMsg, setPromoteMsg] = useState("");
  const [promoting, setPromoting] = useState(false);
  const [removeAllMsg, setRemoveAllMsg] = useState("");
  const [removingAll, setRemovingAll] = useState(false);

  const load = async () => {
    const params = new URLSearchParams(filter).toString();
    const { data } = await api.get(`/enrollments?${params}`);
    setItems(data);
  };

  useEffect(() => {
    Promise.all([api.get("/students?limit=1000"), api.get("/classes")]).then(
      ([s, c]) => {
        setStudents(s.data.data);
        setClasses(c.data);
      },
    );
  }, []);

  useEffect(() => {
    load();
  }, [filter]);

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/enrollments", form);
      setModal(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Error");
    }
  };

  const promote = async () => {
    const label =
      filter.semester === "1"
        ? "semester 2"
        : `semester 1 of ${String(parseInt(filter.academic_year) + 1)}`;
    if (
      !confirm(
        `Enroll all passed students from Semester ${filter.semester} into ${label}?`,
      )
    )
      return;
    setPromoting(true);
    setPromoteMsg("");
    try {
      const { data } = await api.post("/enrollments/promote", {
        class_id: filter.class_id,
        academic_year: filter.academic_year,
        semester: filter.semester,
      });
      setPromoteMsg(`✓ ${data.message}`);
      load();
    } catch (err) {
      setPromoteMsg(`✗ ${err.response?.data?.error || "Failed to promote."}`);
    }
    setPromoting(false);
  };

  const removeAll = async () => {
    if (!confirm(`Remove ALL enrollments for this class / year / semester?`))
      return;
    setRemovingAll(true);
    setRemoveAllMsg("");
    try {
      const { data } = await api.delete("/enrollments/all", {
        params: {
          class_id: filter.class_id,
          academic_year: filter.academic_year,
          semester: filter.semester,
        },
      });
      setRemoveAllMsg(`✓ ${data.message}`);
      load();
    } catch (err) {
      setRemoveAllMsg(`✗ ${err.response?.data?.error || "Failed to remove."}`);
    }
    setRemovingAll(false);
  };

  const remove = async (id) => {
    if (!confirm("Remove this enrollment?")) return;
    await api.delete(`/enrollments/${id}`);
    load();
  };

  return (
    <div>
      <h5 className="mb-3">Enrollments</h5>
      <div className="card p-3">
        <div className="d-flex gap-2 mb-3 flex-wrap align-items-center">
          
          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={filter.class_id}
            onChange={(e) => setFilter({ ...filter, class_id: e.target.value })}
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.grade_name}
              </option>
            ))}
          </select>

          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={filter.academic_year}
            onChange={(e) =>
              setFilter({ ...filter, academic_year: e.target.value })
            }
          >
            <option value="">All Years</option>
            <option value="2026">2026</option>
            <option value="2027">2027</option>
          </select>

          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={filter.semester}
            onChange={(e) => setFilter({ ...filter, semester: e.target.value })}
          >
            <option value="">All Semesters</option>
            <option value="1">Semester 1</option>
            <option value="2">Semester 2</option>
          </select>
          <button
            className="btn btn-primary btn-sm ms-auto"
            onClick={() => {
              setForm(EMPTY);
              setError("");
              setModal(true);
            }}
          >
            + Enroll Student
          </button>
          {filter.class_id &&
            filter.academic_year &&
            (filter.semester === "1" ||
              (filter.semester === "2" && filter.academic_year !== "2027")) && (
              <button
                className="btn btn-success btn-sm"
                onClick={promote}
                disabled={promoting}
              >
                {promoting
                  ? "Promoting..."
                  : filter.semester === "1"
                    ? "Promote Passed to Sem 2"
                    : `Promote Passed to ${String(parseInt(filter.academic_year) + 1)} Sem 1`}
              </button>
            )}
          {filter.class_id &&
            filter.academic_year &&
            filter.semester &&
            items.length > 0 && (
              <button
                className="btn btn-danger btn-sm"
                onClick={removeAll}
                disabled={removingAll}
              >
                {removingAll ? "Removing..." : "Remove All"}
              </button>
            )}
        </div>
        {promoteMsg && (
          <div
            className={`small mb-2 ${promoteMsg.startsWith("✓") ? "text-success" : "text-danger"}`}
          >
            {promoteMsg}
          </div>
        )}
        {removeAllMsg && (
          <div
            className={`small mb-2 ${removeAllMsg.startsWith("✓") ? "text-success" : "text-danger"}`}
          >
            {removeAllMsg}
          </div>
        )}
        <table className="table table-hover table-sm">
          <thead className="table-light">
            <tr>
              <th>Student ID</th>
              <th>Student Name</th>
              <th>Class</th>
              <th>Grade</th>
              <th>Year</th>
              <th>Semester</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id}>
                <td>{e.student_id}</td>
                <td>{e.student_name}</td>
                <td>{e.grade_name}</td>
                <td>{e.grade}</td>
                <td>{e.academic_year}</td>
                <td>{e.semester}</td>
                <td>
                  <button
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => remove(e.id)}
                  >
                    Remove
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
                <h5 className="modal-title">Enroll Student</h5>
                <button className="btn-close" onClick={() => setModal(false)} />
              </div>
              <form onSubmit={save}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Student</label>
                    <select
                      className="form-select"
                      value={form.student_id}
                      onChange={(e) =>
                        setForm({ ...form, student_id: e.target.value })
                      }
                    >
                      <option value="">Select student</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.student_id} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Class</label>
                    <select
                      className="form-select"
                      value={form.class_id}
                      onChange={(e) =>
                        setForm({ ...form, class_id: e.target.value })
                      }
                    >
                      <option value="">Select class</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.grade_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Grade</label>
                    <input
                      className="form-control"
                      value={form.grade}
                      placeholder="Enter Grade"
                      onChange={(e) =>
                        setForm({ ...form, grade: e.target.value })
                      }
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Academic Year</label>
                    <select
                      className="form-select"
                      value={form.academic_year}
                      onChange={(e) =>
                        setForm({ ...form, academic_year: e.target.value })
                      }
                      required
                    >
                      <option value="">Select year</option>
                      <option value="2026">2026</option>
                      <option value="2027">2027</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Semester</label>
                    <select
                      className="form-select"
                      value={form.semester}
                      onChange={(e) =>
                        setForm({ ...form, semester: e.target.value })
                      }
                    >
                      <option value="1">Semester 1</option>
                      <option value="2">Semester 2</option>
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
                    Enroll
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
