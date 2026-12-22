import { useEffect, useState } from "react";
import api from "../api.js";

export default function Dashboard() {
  const role = localStorage.getItem("role");
  const username = localStorage.getItem("username");
  const name = localStorage.getItem("name") || username;

  const [stats, setStats] = useState(null);
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");

    const endpoint =
      role === "admin"
        ? "/stats/admin"
        : role === "teacher"
          ? "/stats/teacher"
          : "/students/me/dashboard";

    api
      .get(endpoint)
      .then((response) => {
        if (role === "student") {
          setStudentData(response.data);
        } else {
          setStats(response.data);
        }
      })
      .catch((err) => {
        setError(
          err.response?.data?.error || "Failed to load dashboard data.",
        );
      })
      .finally(() => setLoading(false));
  }, [role]);

  return (
    <div>
      <h5 className="mb-3">Home</h5>

      <div className="card mb-4 p-3">
        <p className="mb-0">
          Welcome, <strong>{name}</strong> — logged in as{" "}
          <strong>{role}</strong>.
        </p>
      </div>

      {loading && <p className="text-muted">Loading dashboard...</p>}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {/* ADMIN DASHBOARD */}
      {role === "admin" && stats && (
        <div className="row g-3">
          <StatCard
            label="Total Students"
            value={stats.totalStudents}
            color="#3b82f6"
          />
          <StatCard
            label="Total Teachers"
            value={stats.totalTeachers}
            color="#8b5cf6"
          />
          <StatCard
            label="Total Classes"
            value={stats.totalClasses}
            color="#10b981"
          />
          <StatCard
            label="Total Subjects"
            value={stats.totalSubjects}
            color="#f59e0b"
          />
        </div>
      )}

      {/* TEACHER DASHBOARD */}
      {role === "teacher" && stats && (
        <div>
          <div className="row g-3 mb-3">
            <StatCard
              label="Total Students"
              value={stats.totalStudents}
              color="#3b82f6"
            />
          </div>

          <div className="card p-3">
            <p className="fw-semibold mb-2">My Assigned Subjects</p>

            {stats.subjects.length === 0 ? (
              <p className="text-muted small mb-0">
                No subjects assigned yet. Contact admin.
              </p>
            ) : (
              <div className="d-flex flex-wrap gap-2">
                {stats.subjects.map((subject) => (
                  <span
                    key={subject.id}
                    className="badge rounded-pill text-bg-primary px-3 py-2"
                  >
                    {subject.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STUDENT DASHBOARD */}
      {role === "student" && studentData && (
        <StudentDashboard data={studentData} />
      )}
    </div>
  );
}

function StudentDashboard({ data }) {
  const { student, enrollment, subjects, summary } = data;

  return (
    <div>
      {/* Student information */}
      <div className="card p-3 mb-4">
        <h5 className="mb-3">My Student Information</h5>

        <div className="row g-3">
          <InfoItem label="Full Name" value={student.name} />
          <InfoItem label="Student ID" value={student.student_code} />
          <InfoItem label="Class" value={enrollment.class_name} />
          <InfoItem label="Grade" value={enrollment.grade} />
          <InfoItem label="Academic Year" value={enrollment.academic_year} />
          <InfoItem label="Semester" value={enrollment.semester} />
        </div>
      </div>

      {/* Academic summary */}
      <h5 className="mb-3">My Academic Performance</h5>

      <div className="row g-3 mb-4">
        <StatCard
          label="Total Subjects"
          value={summary.totalSubjects}
          color="#3b82f6"
        />

        <StatCard
          label="Marks Entered"
          value={`${summary.markedSubjects}/${summary.totalSubjects}`}
          color="#8b5cf6"
        />

        <StatCard
          label="Total Marks"
          value={summary.allMarksEntered ? summary.total : "Pending"}
          color="#10b981"
        />

        <StatCard
          label="Average"
          value={
            summary.allMarksEntered ? `${summary.average}%` : "Pending"
          }
          color="#f59e0b"
        />
      </div>

      {/* Rank */}
      <div className="card p-3 mb-4">
        <h6 className="text-muted">My Class Rank</h6>

        <div style={{ fontSize: 32, fontWeight: 700, color: "#2563eb" }}>
          {summary.rank !== null ? `#${summary.rank}` : "Pending"}
        </div>

        <small className="text-muted">
          {summary.allMarksEntered
            ? "Based on students with all assigned subject marks entered."
            : "Your rank will appear after all your subject marks are entered."}
        </small>
      </div>

      {/* Subject marks */}
      <div className="card p-3">
        <h5 className="mb-3">My Subject Marks</h5>

        {subjects.length === 0 ? (
          <p className="text-muted mb-0">
            No subjects have been assigned to your class yet.
          </p>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Subject</th>
                  <th>Mark</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {subjects.map((subject, index) => (
                  <tr key={subject.subject_id}>
                    <td>{index + 1}</td>
                    <td>{subject.subject_name}</td>
                    <td>
                      {subject.score !== null
                        ? `${subject.score}/100`
                        : "—"}
                    </td>
                    <td>
                      {subject.score !== null ? (
                        <span className="badge text-bg-success">
                          Available
                        </span>
                      ) : (
                        <span className="badge text-bg-warning">
                          Pending
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div className="col-6 col-md-4">
      <div className="text-muted small">{label}</div>
      <div className="fw-semibold">{value ?? "—"}</div>
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div className="col-6 col-md-3">
      <div
        className="card text-center p-3 h-100"
        style={{ borderTop: `4px solid ${color}` }}
      >
        <div style={{ fontSize: 30, fontWeight: 700, color }}>
          {value ?? "—"}
        </div>
        <div className="text-muted small mt-1">{label}</div>
      </div>
    </div>
  );
}
