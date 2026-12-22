import { useEffect, useState } from "react";
import api from "../api.js";

export default function Departments() {
  const [items, setItems] = useState([]);
  const [modal, setModal] = useState(false);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    const { data } = await api.get("/departments");
    setItems(data);
  };
  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setName("");
    setEditing(null);
    setError("");
    setModal(true);
  };
  const openEdit = (d) => {
    setName(d.name);
    setEditing(d.id);
    setError("");
    setModal(true);
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editing) await api.put(`/departments/${editing}`, { name });
      else await api.post("/departments", { name });
      setModal(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Error");
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this department?")) return;
    try {
      await api.delete(`/departments/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.error || "Error");
    }
  };

  return (
    <div>
      <h5 className="mb-3">Departments</h5>
      <div className="card p-3">
        <div className="d-flex justify-content-end mb-3">
          <button className="btn btn-primary btn-sm" onClick={openAdd}>
            + Add Department
          </button>
        </div>
        <table className="table table-hover table-sm">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((d) => (
              <tr key={d.id}>
                <td>{d.id}</td>
                <td>{d.name}</td>
                <td>
                  <button
                    className="btn btn-outline-secondary btn-sm me-1"
                    onClick={() => openEdit(d)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => remove(d.id)}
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
                  {editing ? "Edit Department" : "Add Department"}
                </h5>
                <button className="btn-close" onClick={() => setModal(false)} />
              </div>
              <form onSubmit={save}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Name</label>
                    <input
                      className="form-control"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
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
