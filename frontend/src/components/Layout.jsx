import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { FlashMessages, useFlash } from "../flash.jsx";

const navClass = ({ isActive }) => (isActive ? "on" : undefined);

export default function Layout() {
  const { user, logout } = useAuth();
  const { flash } = useFlash();
  const navigate = useNavigate();
  const [meta, setMeta] = useState(null);

  useEffect(() => {
    api.meta().then(setMeta).catch(() => {});
  }, []);

  async function onLogout() {
    await logout();
    flash("Logged out.");
    navigate("/");
  }

  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <Link className="brand" to="/">
            <img className="logo" src="/logo.png" alt="University of Boumerdes logo" /> UMBB
          </Link>
          <nav>
            <NavLink to="/" end className={navClass}>Home</NavLink>
            <NavLink to="/departments" className={navClass}>Departments</NavLink>
            <NavLink to="/news" className={navClass}>News</NavLink>
            {user.isAdmin ? (
              <>
                <NavLink to="/admin" end className={navClass}>Announcements</NavLink>
                <NavLink to="/admin/admins" className={navClass}>Admins</NavLink>
                <button className="link" onClick={onLogout}>Log out</button>
              </>
            ) : (
              <NavLink to="/login" className={navClass}>Admin login</NavLink>
            )}
          </nav>
        </div>
      </header>
      <main className="wrap">
        <FlashMessages />
        <Outlet />
      </main>
      <footer className="wrap foot">
        Fictional university · Cloud Computing project
        {meta && (
          <>
            {" "}· environment: <strong>{meta.deployEnv}</strong> · served by container/host{" "}
            <code>{meta.hostname}</code>
          </>
        )}
      </footer>
    </>
  );
}
