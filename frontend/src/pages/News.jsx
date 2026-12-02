import { useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useFetch } from "../useFetch.js";
import AnnouncementCard from "../components/AnnouncementCard.jsx";
import Status from "../components/Status.jsx";

export default function News() {
  const [params, setParams] = useSearchParams();
  const department = params.get("department") || "";
  const depts = useFetch(() => api.departments());
  const news = useFetch(() => api.announcements({ department }), [department]);

  function onChange(e) {
    const v = e.target.value;
    setParams(v ? { department: v } : {});
  }

  return (
    <>
      <h1>News and announcements</h1>
      <div className="filter">
        <label>
          Department
          <select value={department} onChange={onChange}>
            <option value="">All departments</option>
            {depts.data?.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
      </div>
      <Status {...news}>
        {news.data?.length ? (
          news.data.map((a) => <AnnouncementCard key={a.id} a={a} showEdited />)
        ) : (
          <p className="muted">No announcements for this selection.</p>
        )}
      </Status>
    </>
  );
}
