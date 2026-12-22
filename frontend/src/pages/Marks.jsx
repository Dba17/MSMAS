import { useEffect, useState } from "react";
import api from "../api.js";

export default function Marks() {
  const role = localStorage.getItem("role");
  const [classes, setClasses] = useState([]);
  const [subjectOptions, setSubjectOptions] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [savedMarks, setSavedMarks] = useState({});
  const [inputMarks, setInputMarks] = useState({});
  const [classId, setClassId] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [semester, setSemester] = useState("1");
  const [subjectId, setSubjectId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [loading, setLoading] = useState(false);
  const [initError, setInitError] = useState("");

  useEffect(() => {
    const init = async () => {
      try {
        const [cRes, sRes] = await Promise.all([
          role === "admin" ? api.get("/classes") : api.get("/marks/my-classes"),
          role === "admin"
            ? api.get("/subjects")
            : api.get("/marks/my-subjects"),
        ]);
        setClasses(cRes.data || []);
        setSubjectOptions(sRes.data || []);
      } catch {
        setInitError("Failed to load data. Please refresh.");
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (!classId || !academicYear || !semester) {
      setEnrollments([]);
      setSavedMarks({});
      setInputMarks({});
      return;
    }
    const fetchData = async () => {
      setLoading(true);
      try {
        const [enrRes, mrkRes] = await Promise.all([
          api.get(
            `/enrollments?class_id=${classId}&academic_year=${academicYear}&semester=${semester}`,
          ),
          api.get(
            `/marks?class_id=${classId}&academic_year=${academicYear}&semester=${semester}`,
          ),
        ]);
        setEnrollments(enrRes.data || []);
        const map = {};
        (mrkRes.data || []).forEach((m) => {
          if (!map[m.enrollment_id]) map[m.enrollment_id] = {};
          map[m.enrollment_id][m.subject_id] = m.score;
        });
        setSavedMarks(map);
      } catch {
        setEnrollments([]);
      }
      setLoading(false);
    };
    fetchData();
  }, [classId, academicYear, semester]);

  useEffect(() => {
    if (!subjectId) return;
    const initial = {};
    enrollments.forEach((enr) => {
      const existing = savedMarks[enr.id]?.[parseInt(subjectId)];
      initial[enr.id] = existing !== undefined ? String(existing) : "";
    });
    setInputMarks(initial);
  }, [subjectId, enrollments, savedMarks]);

  const handleInput = (enrollment_id, value) => {
    setInputMarks((prev) => ({ ...prev, [enrollment_id]: value }));
    setSubmitMsg("");
    setSubmitError("");
  };

  const submitAll = async () => {
    const entries = enrollments.filter(
      (enr) => inputMarks[enr.id] !== "" && inputMarks[enr.id] !== undefined,
    );
    if (entries.length === 0) {
      setSubmitError("No marks to submit.");
      return;
    }
    setSubmitting(true);
    setSubmitMsg("");
    setSubmitError("");
    try {
      await Promise.all(
        entries.map((enr) =>
          api.post("/marks", {
            enrollment_id: enr.id,
            subject_id: parseInt(subjectId),
            score: parseFloat(inputMarks[enr.id]),
          }),
        ),
      );
      setSubmitMsg(`✓ Marks saved for ${entries.length} student(s).`);
      const mrkRes = await api.get(
        `/marks?class_id=${classId}&academic_year=${academicYear}&semester=${semester}`,
      );
      const map = {};
      (mrkRes.data || []).forEach((m) => {
        if (!map[m.enrollment_id]) map[m.enrollment_id] = {};
        map[m.enrollment_id][m.subject_id] = m.score;
      });
      setSavedMarks(map);
    } catch (err) {
      setSubmitError(err.response?.data?.error || "Failed to save marks.");
    }
    setSubmitting(false);
  };

  const selectedSubject = subjectOptions.find((s) => s.id == subjectId);
  const selectedClass = classes.find((c) => c.id == classId);

  return (
    <div>
      <h5 className="mb-3">Enter Marks</h5>
      <div className="card p-3">
        {initError && <div className="text-danger small mb-3">{initError}</div>}
        {role === "teacher" && subjectOptions.length === 0 && !initError && (
          <div className="text-danger small mb-3">
            No subjects assigned to you yet. Contact admin.
          </div>
        )}

        <div className="row g-2 mb-3">
          <div className="col-auto">
            <label className="form-label small text-muted">Class</label>
            <select
              className="form-select form-select-sm"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
            >
              <option value="">-- Select Class --</option>
              {classes.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.grade_name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-auto">
            <label className="form-label small text-muted">Academic Year</label>
            <input
              className="form-control form-control-sm"
              placeholder="Enter Academic Year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
            />
          </div>
          <div className="col-auto">
            <label className="form-label small text-muted">Semester</label>
            <select
              className="form-select form-select-sm"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              <option value="1">Semester 1</option>
              <option value="2">Semester 2</option>
            </select>
          </div>
          <div className="col-auto">
            <label className="form-label small text-muted">Subject</label>
            <select
              className="form-select form-select-sm"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
            >
              <option value="">-- Select Subject --</option>
              {subjectOptions.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!classId && (
          <p className="text-muted small">Select a class to get started.</p>
        )}
        {classId && !academicYear && (
          <p className="text-muted small">Enter the academic year.</p>
        )}
        {classId && academicYear && !subjectId && (
          <p className="text-muted small">Select a subject to enter marks.</p>
        )}
        {loading && <p className="text-muted small">Loading students...</p>}

        {subjectId && !loading && enrollments.length > 0 && (
          <>
            <div className="alert alert-info py-2 px-3 small mb-3">
              Subject: <strong>{selectedSubject?.name}</strong> &nbsp;·&nbsp;
              Class: <strong>{selectedClass?.grade_name}</strong> &nbsp;·&nbsp;
              {academicYear} &nbsp;·&nbsp; Semester {semester}
            </div>
            <table className="table table-hover table-sm">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>Student ID</th>
                  <th>Student Name</th>
                  <th>Score (0–100)</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.map((enr, i) => (
                  <tr key={enr.id}>
                    <td>{i + 1}</td>
                    <td>{enr.student_id}</td>
                    <td>{enr.student_name}</td>
                    <td>
                      {savedMarks[enr.id]?.[parseInt(subjectId)] !==
                      undefined ? (
                        <input
                          type="number"
                          className="form-control form-control-sm"
                          style={{ width: 90 }}
                          value={savedMarks[enr.id][parseInt(subjectId)]}
                          disabled
                          title="Mark already submitted and cannot be edited"
                        />
                      ) : (
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          className="border-primary form-control form-control-sm"
                          style={{ width: 90 }}
                          value={inputMarks[enr.id] ?? ""}
                          onChange={(e) => handleInput(enr.id, e.target.value)}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-2">
              <button
                className="btn btn-primary btn-sm"
                onClick={submitAll}
                disabled={submitting}
              >
                {submitting ? "Saving..." : "Submit Marks"}
              </button>
              {submitMsg && (
                <div className="text-success small mt-2">{submitMsg}</div>
              )}
              {submitError && (
                <div className="text-danger small mt-2">{submitError}</div>
              )}
            </div>
          </>
        )}

        {subjectId &&
          !loading &&
          enrollments.length === 0 &&
          classId &&
          academicYear && (
            <p className="text-muted small">
              No students enrolled for the selected filters.
            </p>
          )}
      </div>
    </div>
  );
}
