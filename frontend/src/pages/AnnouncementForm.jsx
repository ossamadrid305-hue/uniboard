import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useFlash } from "../flash.jsx";
import { useFetch } from "../useFetch.js";

export default function AnnouncementForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { expire } = useAuth();
  const { flash } = useFlash();
  const depts = useFetch(() => api.departments());
  const [form, setForm] = useState({ title: "", body: "", department_id: "" });
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    api
      .announcement(id)
      .then((a) => setForm({ title: a.title, body: a.body, department_id: a.department_id ?? "" }))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  async function onSubmit(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) {
      setError("Title and text are required.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (isEdit) await api.updateAnnouncement(id, form);
      else await api.createAnnouncement(form);
      flash(isEdit ? "Announcement updated." : "Announcement created.");
      navigate("/admin");
    } catch (err) {
      if (err.status === 401) expire();
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (loading) return <p className="muted">Loading…</p>;

  return (
    <div className="narrow">
      <h1>{isEdit ? `Edit announcement #${id}` : "New announcement"}</h1>
      {error && <div className="flash error">{error}</div>}
      <form className="form" onSubmit={onSubmit}>
        <label>
          Title <input value={form.title} onChange={set("title")} maxLength={200} required />
        </label>
        <label>
          Department
          <select value={form.department_id} onChange={set("department_id")}>
            <option value="">University-wide</option>
            {depts.data?.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
        <label>
          Text <textarea rows={6} value={form.body} onChange={set("body")} required />
        </label>
        <div className="row">
          <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
          <Link to="/admin">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
