// src/pages/ProfilePage.jsx
import { useState } from "react";
import authService from "../../AuthSystem/authService.js";

function validatePassword(password) {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

export default function ProfilePage({ user, setPage, onUpdateUser }) {
  const [username, setUsername] = useState(user?.username || "");
  const [email] = useState(user?.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  if (!user) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="empty-icon">🔒</div>
          <div className="empty-title">กรุณาเข้าสู่ระบบ</div>
          <div className="empty-sub">เข้าสู่ระบบเพื่อดูข้อมูลโปรไฟล์ของคุณ</div>
        </div>
      </div>
    );
  }

  function validate() {
    const next = {};
    if (!username.trim()) next.username = "ต้องระบุชื่อผู้ใช้";
    if (newPassword || confirmPassword || currentPassword) {
      if (!currentPassword) next.currentPassword = "กรุณากรอกรหัสผ่านปัจจุบัน";
      if (newPassword) {
        if (!validatePassword(newPassword)) {
          next.newPassword = "รหัสผ่านไม่ตรงตามเงื่อนไข";
        }
      }
      if (newPassword !== confirmPassword) next.confirmPassword = "รหัสผ่านไม่ตรงกัน";
    }
    return next;
  }

  async function handleSave() {
    const nextErrors = validate();
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    const payload = { username: username.trim() };
    if (newPassword) {
      if (!currentPassword) {
        setErrors({ currentPassword: "กรุณากรอกรหัสผ่านปัจจุบันเพื่อยืนยันการเปลี่ยนรหัสผ่าน" });
        return;
      }
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
    }

    setErrors({});
    setLoading(true);

    try {
      const data = await authService.request("/auth/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      const updatedUser = {
        ...user,
        username: data.user.username,
        email: data.user.email || user.email,
      };

      sessionStorage.setItem("user", JSON.stringify(updatedUser));
      onUpdateUser(updatedUser);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setErrors({ form: err.message || "ไม่สามารถบันทึกโปรไฟล์ได้" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page profile-page">
      <div className="profile-content">
        <div className="section-header" style={{ alignItems: "flex-start", gap: 16, justifyContent: "space-between" }}>
          <div>
            <div className="section-title">
              Profile <span className="text-accent">Settings</span>
            </div>
            <div style={{ color: "var(--muted)", fontSize: 14, marginTop: 6 }}>
              แก้ไขชื่อผู้ใช้หรือรหัสผ่านของคุณได้ที่นี่
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setPage("home")}>กลับหน้าหลัก</button>
            <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={loading}>
              {loading ? "กำลังบันทึก..." : "บันทึกโปรไฟล์"}
            </button>
          </div>
        </div>

        <div className="profile-card" style={{ maxWidth: 620 }}>
          <div className="profile-card-header">ข้อมูลโปรไฟล์</div>

          <div className="form-group">
            <label className="form-label">ชื่อผู้ใช้</label>
            <input
              className="form-input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            {errors.username && <div className="form-error">{errors.username}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">อีเมล</label>
            <input className="form-input" type="email" value={email} disabled />
          </div>

          <div className="divider" />

          <div className="profile-card-header">เปลี่ยนรหัสผ่าน</div>
          <div className="form-group">
            <label className="form-label">รหัสผ่านปัจจุบัน</label>
            <input
              className="form-input"
              type="password"
              placeholder="••••••••"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            {errors.currentPassword && <div className="form-error">{errors.currentPassword}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">รหัสผ่านใหม่</label>
            <input
              className="form-input"
              type="password"
              placeholder="อย่างน้อย 8 ตัวอักษร"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            {errors.newPassword && <div className="form-error">{errors.newPassword}</div>}
            
            <div
              style={{
                marginTop: 8,
                fontSize: 12,
                color: "var(--muted)",
                lineHeight: 1.6,
              }}
            >
              รหัสผ่านต้องมี:
              <br />
              • อย่างน้อย 8 ตัวอักษร
              <br />
              • ตัวพิมพ์ใหญ่ A-Z
              <br />
              • ตัวพิมพ์เล็ก a-z
              <br />
              • ตัวเลข 0-9
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">ยืนยันรหัสผ่านใหม่</label>
            <input
              className="form-input"
              type="password"
              placeholder="พิมพ์รหัสผ่านอีกครั้ง"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            {errors.confirmPassword && <div className="form-error">{errors.confirmPassword}</div>}
          </div>

          {errors.form && <div className="form-error">{errors.form}</div>}
          
          <div style={{ marginTop: 12, color: "var(--muted)", fontSize: 13 }}>
            * หากไม่ต้องการเปลี่ยนรหัสผ่าน ให้เว้นช่องรหัสผ่านไว้เปล่า
          </div>
        </div>
      </div>
    </div>
  );
}