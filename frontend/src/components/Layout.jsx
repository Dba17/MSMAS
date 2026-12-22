import { Outlet, NavLink, useNavigate } from "react-router-dom";

export default function Layout() {
  const navigate = useNavigate();
  const role = localStorage.getItem("role");
  const username = localStorage.getItem("username");

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <div className="d-flex">
      <aside className="sidebar d-flex flex-column">
        <div
          className="px-3 py-3"
          style={{
            color: "#94a3b8",
            fontSize: 12,
            textTransform: "uppercase",
            letterSpacing: 1,
          }}
        >
          MSMAS
        </div>

        <NavLink to="/">Home</NavLink>

        {role === "admin" && (
          <>
            <NavLink to="/students">Students</NavLink>
            <NavLink to="/departments">Departments</NavLink>
            <NavLink to="/subjects">Subjects</NavLink>
            <NavLink to="/teachers">Teachers</NavLink>
            <NavLink to="/classes">Classes</NavLink>
            <NavLink to="/class-assignments">Class Assignments</NavLink>
            <NavLink to="/enrollments">Enrollments</NavLink>
            <NavLink to="/report">Report</NavLink>
          </>
        )}

        {role === "teacher" && (
          <>
            <NavLink to="/marks">Marks</NavLink>
            <NavLink to="/report">Report</NavLink>
          </>
        )}

        <div className="mt-auto logout-btn" onClick={logout}>
          Logout ({username})
        </div>
      </aside>

      <main className="flex-grow-1 p-4">
        <Outlet />
      </main>
    </div>
  );
}
