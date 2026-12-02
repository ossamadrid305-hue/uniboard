import { useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { useFlash } from "../flash.jsx";

export default function Login() {
  const { user, login } = useAuth();
  const { flash } = useFlash();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const next = params.get("next");
  const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/admin";

  if (user.isAdmin) return <Navigate to={target} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(form.username, form.password);
      flash("Logged in as administrator.");
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="narrow">
      <h1>Administrator login</h1>
      {error && <div className="flash error">{error}</div>}
      <form className="form" onSubmit={onSubmit}>
        <label>
          Username <input value={form.username} onChange={set("username")} required autoFocus autoComplete="username" />
        </label>
        <label>
          Password{" "}
          <input type="password" value={form.password} onChange={set("password")} required autoComplete="current-password" />
        </label>
        <button className="btn" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
    </div>
  );
}
