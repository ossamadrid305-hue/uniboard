import { useState } from "react";
import { api, fmtDate } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useFlash } from "../flash.jsx";
import { useFetch } from "../useFetch.js";
import Status from "../components/Status.jsx";

export default function Admins() {
  const { user, expire } = useAuth();
  const { flash } = useFlash();
  const list = useFetch(() => api.admins());

  const [newAdmin, setNewAdmin] = useState({ username: "", password: "" });
  const [addError, setAddError] = useState("");
  const [pw, setPw] = useState({ current: "", next: "" });
  const [pwError, setPwError] = useState("");

  const handle = (err, setError) => {
    if (err.status === 401) expire();
    setError(err.message);
  };

  async function onAdd(e) {
    e.preventDefault();
    setAddError("");
    try {
      await api.createAdmin(newAdmin.username, newAdmin.password);
      flash(`Admin "${newAdmin.username}" created.`);
      setNewAdmin({ username: "", password: "" });
      list.reload();
    } catch (err) {
      handle(err, setAddError);
    }
  }

  async function onDelete(a) {
    if (!window.confirm(`Delete admin "${a.username}"? They will no longer be able to log in.`)) return;
    try {
      await api.deleteAdmin(a.id);
      flash(`Admin "${a.username}" deleted.`);
      list.reload();
    } catch (err) {
      if (err.status === 401) expire();
      flash(err.message, "error");
    }
  }

  async function onChangePassword(e) {
    e.preventDefault();
    setPwError("");
    try {
      await api.changePassword(pw.current, pw.next);
      flash("Your password was changed.");
      setPw({ current: "", next: "" });
    } catch (err) {
      handle(err, setPwError);
    }
  }

  return (
    <>
      <h1>Administrators</h1>
      <Status {...list}>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr><th>ID</th><th>Username</th><th>Created</th><th>Last login</th><th></th></tr>
            </thead>
            <tbody>
              {list.data?.map((a) => (
                <tr key={a.id}>
                  <td>{a.id}</td>
                  <td>
                    {a.username}
                    {a.id === user.id && <span className="muted"> (you)</span>}
                  </td>
                  <td>{fmtDate(a.created_at)}</td>
                  <td>{a.last_login_at ? fmtDate(a.last_login_at) : "never"}</td>
                  <td className="actions">
                    {a.id !== user.id && (
                      <button className="link danger" onClick={() => onDelete(a)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Status>

      <div className="grid two">
        <section className="card">
          <h3>Add an administrator</h3>
          {addError && <div className="flash error">{addError}</div>}
          <form className="form" onSubmit={onAdd}>
            <label>
              Username
              <input
                value={newAdmin.username}
                onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                required minLength={3} maxLength={60} autoComplete="off"
              />
            </label>
            <label>
              Password (min. 8 characters)
              <input
                type="password"
                value={newAdmin.password}
                onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                required minLength={8} autoComplete="new-password"
              />
            </label>
            <button className="btn">Add admin</button>
          </form>
        </section>

        <section className="card">
          <h3>Change my password</h3>
          {pwError && <div className="flash error">{pwError}</div>}
          <form className="form" onSubmit={onChangePassword}>
            <label>
              Current password
              <input
                type="password"
                value={pw.current}
                onChange={(e) => setPw({ ...pw, current: e.target.value })}
                required autoComplete="current-password"
              />
            </label>
            <label>
              New password (min. 8 characters)
              <input
                type="password"
                value={pw.next}
                onChange={(e) => setPw({ ...pw, next: e.target.value })}
                required minLength={8} autoComplete="new-password"
              />
            </label>
            <button className="btn">Change password</button>
          </form>
        </section>
      </div>
    </>
  );
}
