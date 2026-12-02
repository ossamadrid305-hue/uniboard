// Small fetch wrapper for the Express API (same origin; cookies carry the admin session).
async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  meta: () => request("GET", "/api/meta"),
  stats: () => request("GET", "/api/stats"),
  departments: () => request("GET", "/api/departments"),
  announcements: ({ department, limit } = {}) => {
    const qs = new URLSearchParams();
    if (department) qs.set("department", department);
    if (limit) qs.set("limit", limit);
    const s = qs.toString();
    return request("GET", `/api/announcements${s ? `?${s}` : ""}`);
  },
  announcement: (id) => request("GET", `/api/announcements/${id}`),
  createAnnouncement: (data) => request("POST", "/api/announcements", data),
  updateAnnouncement: (id, data) => request("PUT", `/api/announcements/${id}`, data),
  deleteAnnouncement: (id) => request("DELETE", `/api/announcements/${id}`),
  me: () => request("GET", "/api/auth/me"),
  login: (username, password) => request("POST", "/api/auth/login", { username, password }),
  logout: () => request("POST", "/api/auth/logout"),
  changePassword: (currentPassword, newPassword) =>
    request("PUT", "/api/auth/password", { currentPassword, newPassword }),
  admins: () => request("GET", "/api/admins"),
  createAdmin: (username, password) => request("POST", "/api/admins", { username, password }),
  deleteAdmin: (id) => request("DELETE", `/api/admins/${id}`),
};

export const fmtDate = (iso) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
