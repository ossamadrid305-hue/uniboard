import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useFetch } from "../useFetch.js";
import AnnouncementCard from "../components/AnnouncementCard.jsx";
import Status from "../components/Status.jsx";

export default function Home() {
  const stats = useFetch(() => api.stats());
  const latest = useFetch(() => api.announcements({ limit: 3 }));

  return (
    <>
      <section className="hero">
        <h1>University M'hamed Bougara of Boumerdes</h1>
        <p>
          A public university of five departments serving students, staff and visitors. UMBB brings
          together department information and the latest official announcements.
        </p>
        <div className="stats">
          <div><b>{stats.data?.departments ?? "–"}</b><span>departments</span></div>
          <div><b>{stats.data?.announcements ?? "–"}</b><span>announcements</span></div>
        </div>
      </section>

      <h2>Recent announcements</h2>
      <Status {...latest}>
        {latest.data?.length ? (
          latest.data.map((a) => <AnnouncementCard key={a.id} a={a} />)
        ) : (
          <p className="muted">No announcements yet.</p>
        )}
      </Status>
      <p>
        <Link className="btn ghost" to="/news">All news →</Link>
      </p>
    </>
  );
}
