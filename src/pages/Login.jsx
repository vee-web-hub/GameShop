// src/pages/Login.jsx
import { useState } from "react";
import authService from "../../AuthSystem/authService.js";

export default function LoginPage({ onLogin, setPage }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validate() {
    const e = {};
    if (!email.includes("@")) e.email = "กรุณากรอกอีเมลที่ถูกต้อง";
    if (!password) e.password = "ต้องระบุรหัสผ่าน";
    return e;
  }

  async function handleLogin() {
    const e = validate();
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const user = await authService.login(email, password);
      onLogin(user);
    } catch (err) {
      setErrors({ form: err.message || "อีเมลหรือรหัสผ่านไม่ถูกต้อง" });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-left-bg" />
        <div className="auth-left-content">
          <div className="auth-brand">GAMEVERSE</div>
          <div className="auth-tagline">ยินดีต้อนรับ</div>
          <div style={{ marginTop: 20, color: "var(--muted)", fontSize: 14, lineHeight: 1.8 }}>
            <div style={{ marginBottom: 6 }}>เข้าสู่ระบบเพื่อ:</div>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li>🎮 เข้าถึงเกมที่คุณเคยซื้อ</li>
              <li>❤️ ดู Wishlist ของคุณ</li>
              <li>⭐ ติดตามรีวิวและกิจกรรมล่าสุด</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-title">ยินดีต้อนรับ</div>
          <div className="auth-sub">เข้าสู่ระบบบัญชี GameVerse ของคุณ</div>

          {errors.form && (
            <div className="form-error" style={{ marginBottom: 16 }}>
              {errors.form}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">อีเมล</label>
            <input
              className="form-input"
              type="email"
              placeholder="example@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email && <div className="form-error">{errors.email}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">รหัสผ่าน</label>
            <input
              className="form-input"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            />
            {errors.password && <div className="form-error">{errors.password}</div>}
          </div>

          <button className="btn btn-primary btn-full" onClick={handleLogin} disabled={isSubmitting}>
            {isSubmitting ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
          </button>
          <div className="form-link">
            ยังไม่มีบัญชี?{" "}
            <a onClick={() => setPage("register")}>ลงทะเบียน</a>
          </div>

          <div
            style={{
              marginTop: 20,
              fontSize: 11,
              color: "var(--muted)",
              textAlign: "center",
              lineHeight: 1.6,
            }}
          >
            ทดสอบด้วยบัญชีตัวอย่าง: demo@gameverse.com / demo1234
          </div>
        </div>
      </div>
    </div>
  );
}