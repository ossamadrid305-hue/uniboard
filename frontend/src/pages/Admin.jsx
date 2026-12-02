import { Link } from "react-router-dom";
import { api, fmtDate } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useFlash } from "../flash.jsx";
import { useFetch } from "../useFetch.js";
import Status from "../components/Status.jsx";

export default function Admin() {
  const { expire } = useAuth();
  const { flash } = useFlash();
  const list = useFetch(() => api.announcements());

  async function onDelete(a) {
    if (!window.confirm(`Delete announcement #${a.id} "${a.title}"?`)) return;
    try {
      await api.deleteAnnouncement(a.id);
      flash("Announcement deleted.");
      list.reload();
    } catch (err) {
      if (err.status === 401) expire();
      flash(err.message, "error");
    }
  }

  return (
    <>
      <div className="row">
        <h1>Manage announcements</h1>
        <Link className="btn" to="/admin/new">+ New announcement</Link>
      </div>
      <Status {...list}>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr><th>ID</th><th>Title</th><th>Department</th><th>Created</th><th>Updated</th><th></th></tr>
            </thead>
            <tbody>
              {list.data?.length ? (
                list.data.map((a) => (
                  <tr key={a.id}>
                    <td>{a.id}</td>
                    <td>{a.title}</td>
                    <td>{a.department || "University-wide"}</td>
                    <td>{fmtDate(a.created_at)}</td>
                    <td>{a.updated_at ? fmtDate(a.updated_at) : "—"}</td>
                    <td className="actions">
                      <Link to={`/admin/${a.id}/edit`}>Edit</Link>
                      <button className="link danger" onClick={() => onDelete(a)}>Delete</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={6} className="muted">No announcements.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Status>
    </>
  );
}
