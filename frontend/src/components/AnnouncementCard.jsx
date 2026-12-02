import { fmtDate } from "../api.js";

export default function AnnouncementCard({ a, showEdited = false }) {
  return (
    <article className="card">
      <div className="meta">
        {fmtDate(a.created_at)} · {a.department || "University-wide"}
        {showEdited && a.updated_at && <> · edited {fmtDate(a.updated_at)}</>}
      </div>
      <h3>{a.title}</h3>
      <p>{a.body}</p>
    </article>
  );
}
