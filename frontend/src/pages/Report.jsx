import { useEffect, useState } from "react";
import api from "../api.js";

export default function Report() {
  const [classes, setClasses] = useState([]);
  const [filter, setFilter] = useState({
    class_id: "",
    academic_year: "",
    semester: "1",
  });
  const [report, setReport] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [classInfo, setClassInfo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/classes").then((r) => setClasses(r.data));
  }, []);

  const generate = async () => {
    setError("");
    setReport(null);
    try {
      const { data } = await api.get(
        `/report?class_id=${filter.class_id}&academic_year=${filter.academic_year}&semester=${filter.semester}`,
      );
      setSubjects(data.subjects);
      setReport(data.report);
      setClassInfo(data.classInfo);
    } catch (err) {
      setError(err.response?.data?.error || "Error generating report");
    }
  };

  const sorted = report
    ? [...report].sort(
        (a, b) => (a.rank_position ?? 999) - (b.rank_position ?? 999),
      )
    : [];

  return (
    <div>
      <h5 className="mb-3">Academic Report</h5>

      <div className="card p-3 mb-3 no-print">
        <div className="d-flex gap-2 flex-wrap align-items-end">
          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={filter.class_id}
            onChange={(e) => setFilter({ ...filter, class_id: e.target.value })}
          >
            <option value="">Select Class</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.grade_name}
              </option>
            ))}
          </select>
          <input
            className="form-control form-control-sm"
            style={{ width: "auto" }}
            placeholder="Enter Academic Year"
            value={filter.academic_year}
            onChange={(e) =>
              setFilter({ ...filter, academic_year: e.target.value })
            }
          />
          <select
            className="form-select form-select-sm"
            style={{ width: "auto" }}
            value={filter.semester}
            onChange={(e) => setFilter({ ...filter, semester: e.target.value })}
          >
            <option value="1">Semester 1</option>
            <option value="2">Semester 2</option>
          </select>
          <button className="btn btn-primary btn-sm" onClick={generate}>
            Generate
          </button>
          {report && (
            <button
              className="btn btn-outline-secondary btn-sm"
              onClick={() => window.print()}
            >
              🖨 Print
            </button>
          )}
        </div>
        {error && <div className="text-danger small mt-2">{error}</div>}
      </div>

      {report && (
        <div className="card p-0" id="report-area">
          <div
            className="text-white text-center py-3 px-4 fw-bold"
            style={{ background: "#2196f3", lineHeight: 1.8 }}
          >
            <div
              style={{
                fontSize: 16,
                textTransform: "uppercase",
                letterSpacing: 1,
              }}
            >
              MSMAS HIGH SCHOOL STUDENT ROSTER
            </div>
            <div style={{ fontSize: 14 }}>
              GRADE: {classInfo?.grade_name?.toUpperCase()}
            </div>
            <div style={{ fontSize: 14 }}>
              HOMEROOM TEACHER: {classInfo?.teacher_name?.toUpperCase() || "—"}
            </div>
            <div style={{ fontSize: 14 }}>
              ACADEMIC YEAR: {filter.academic_year} | SEMESTER{" "}
              {filter.semester === "1" ? "I" : "II"}
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table
              className="table table-bordered table-sm mb-0"
              style={{ fontSize: 13 }}
            >
              <thead className="table-light">
                <tr>
                  <th rowSpan={2}>STUDENT NAME</th>
                  <th rowSpan={2}>GENDER</th>
                  <th rowSpan={2}>ID</th>
                  <th colSpan={subjects.length} className="text-center">
                    SUBJECTS
                  </th>
                  <th rowSpan={2}>TOTAL</th>
                  <th rowSpan={2}>AVG</th>
                  <th rowSpan={2}>RANK</th>
                  <th rowSpan={2}>STATUS</th>
                </tr>
                <tr>
                  {subjects.map((s) => (
                    <th key={s.id} className="text-center">
                      {s.name.toUpperCase()}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((r, i) => (
                  <tr
                    key={r.enrollment_id}
                    className={i % 2 === 0 ? "" : "table-light"}
                  >
                    <td>{r.student_name}</td>
                    <td className="text-center">
                      {r.gender === "male" ? "M" : "F"}
                    </td>
                    <td>{r.student_code}</td>
                    {subjects.map((s) => (
                      <td key={s.id} className="text-center">
                        {r.marks?.[s.id] ?? "—"}
                      </td>
                    ))}
                    <td className="text-center fw-semibold">
                      {r.total ?? "—"}
                    </td>
                    <td className="text-center">{r.average ?? "—"}</td>
                    <td className="text-center fw-semibold">
                      {r.rank_position ?? "—"}
                    </td>
                    <td className="text-center">
                      {r.status === "PASS" && (
                        <span className="badge bg-success">PASS</span>
                      )}
                      {r.status === "FAIL" && (
                        <span className="badge bg-danger">FAIL</span>
                      )}
                      {r.status === "Incomplete" && (
                        <span className="badge bg-warning text-dark">
                          INCOMPLETE
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
