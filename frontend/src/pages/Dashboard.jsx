import { useEffect, useState } from "react";
import api from "../api.js";

export default function Dashboard() {
  const role = localStorage.getItem("role");
  const username = localStorage.getItem("username");
  const name = localStorage.getItem("name") || username;
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const endpoint = role === "admin" ? "/stats/admin" : "/stats/teacher";
    api
      .get(endpoint)
      .then((r) => setStats(r.data))
      .catch(() => {});
  }, []);

  return (
    <div>
      <h5 className="mb-3">Home</h5>
      <div className="card mb-4 p-3">
        <p className="mb-0">
          Welcome, <strong>{name}</strong> — logged in as{" "}
          <strong>{role}</strong>.
        </p>
      </div>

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
                {stats.subjects.map((s) => (
                  <span
                    key={s.id}
                    className="badge rounded-pill text-bg-primary px-3 py-2"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div className="col-6 col-md-3">
      <div
        className="card text-center p-3"
        style={{ borderTop: `4px solid ${color}` }}
      >
        <div style={{ fontSize: 36, fontWeight: 700, color }}>{value}</div>
        <div className="text-muted small mt-1">{label}</div>
      </div>
    </div>
  );
}
