// src/admin/adminAuthStore.js
// Admin auth session helper for the admin UI.

import authService from "../../AuthSystem/authService.js";

const SESSION_KEY = "gameverse_admin_session";

function setAdminSession(session) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    /* ignore */
  }
}

function getAdminSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      return JSON.parse(raw);
    }

    const user = authService.getCurrentUser();
    if (user?.role === "admin") {
      return {
        name: user.username || user.name || "Admin",
        email: user.email,
        role: user.role,
        loggedInAt: new Date().toISOString(),
      };
    }

    return null;
  } catch {
    return null;
  }
}

function adminLogout() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
  authService.logout();
}

export { setAdminSession, getAdminSession, adminLogout };
