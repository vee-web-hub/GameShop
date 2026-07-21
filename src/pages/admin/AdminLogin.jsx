// src/pages/admin/AdminLogin.jsx
import { useState } from "react";
import authService from "../../../AuthSystem/authService.js";
import { setAdminSession } from "../../admin/adminAuthStore.js";

export default function AdminLogin({ onSuccess, onExit }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const user = await authService.login(username, password);
      if (user.role !== "admin") {
        authService.logout();
        setError("บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ");
        return;
      }

      setAdminSession({
        name: user.username || user.name || "Admin",
        email: user.email,
        role: user.role,
        loggedInAt: new Date().toISOString(),
      });
      onSuccess(user);
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-login-shell">
      <form className="admin-login-card" onSubmit={handleSubmit}>
        <div style={{ fontFamily: "var(--font-display, inherit)", fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
          GameVerse <span style={{ color: "var(--accent, #6c5ce7)" }}>Admin</span>
        </div>
        <div style={{ color: "var(--muted, #9497a6)", fontSize: 13, marginBottom: 22 }}>
          เข้าสู่ระบบเพื่อจัดการ Marketplace
        </div>

        <div className="form-group">
          <label className="form-label">Email</label>
          <input
            className="form-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="admin@gameverse.com"
            autoFocus
          />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <input
            className="form-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>

        {error && <div className="form-error">{error}</div>}

        <button className="btn btn-primary btn-full" type="submit" style={{ marginTop: 8 }} disabled={loading}>
          {loading ? "Loading..." : "Login"}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-full btn-sm"
          style={{ marginTop: 10 }}
          onClick={onExit}
          disabled={loading}
        >
          ← Back to Store
        </button>

        <div style={{ marginTop: 16, fontSize: 11.5, color: "var(--muted, #9497a6)", textAlign: "center" }}>
          Demo account: admin@gameverse.com / admin1234
        </div>
      </form>
    </div>
  );
}
