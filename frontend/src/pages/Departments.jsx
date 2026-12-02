import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useFetch } from "../useFetch.js";
import Status from "../components/Status.jsx";

export default function Departments() {
  const depts = useFetch(() => api.departments());

  return (
    <>
      <h1>Departments</h1>
      <Status {...depts}>
        <div className="grid">
          {depts.data?.map((d) => (
            <article className="card" key={d.id}>
              <h3>{d.name}</h3>
              <p>{d.description}</p>
              <dl>
                <dt>Head</dt><dd>{d.head}</dd>
                <dt>Building</dt><dd>{d.building}</dd>
                <dt>Contact</dt><dd>{d.email}</dd>
              </dl>
              <Link to={`/news?department=${d.id}`}>{d.n_announcements} announcement(s) →</Link>
            </article>
          ))}
        </div>
      </Status>
    </>
  );
}
