import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import { RequireAdmin } from "./auth.jsx";
import Home from "./pages/Home.jsx";
import Departments from "./pages/Departments.jsx";
import News from "./pages/News.jsx";
import Login from "./pages/Login.jsx";
import Admin from "./pages/Admin.jsx";
import AnnouncementForm from "./pages/AnnouncementForm.jsx";
import NotFound from "./pages/NotFound.jsx";
import Admins from "./pages/Admins.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="departments" element={<Departments />} />
        <Route path="news" element={<News />} />
        <Route path="login" element={<Login />} />
        <Route path="admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
        <Route path="admin/admins" element={<RequireAdmin><Admins /></RequireAdmin>} />
        <Route path="admin/new" element={<RequireAdmin><AnnouncementForm /></RequireAdmin>} />
        <Route path="admin/:id/edit" element={<RequireAdmin><AnnouncementForm /></RequireAdmin>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
