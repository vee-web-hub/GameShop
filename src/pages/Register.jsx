// src/pages/Register.jsx
import { useState } from "react";
import authService from "../../AuthSystem/authService.js";

const calcStrength = (pw) => {
  const rules = {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    number: /[0-9]/.test(pw),
  };

  const score = Object.values(rules).filter(Boolean).length;

  const levels = [
    { label: "อ่อนมาก", class: "pw-weak", width: "25%" },
    { label: "อ่อน", class: "pw-medium", width: "50%" },
    { label: "ดี", class: "pw-good", width: "75%" },
    { label: "แข็งแรง", class: "pw-strong", width: "100%" },
  ];

  return {
    rules,
    score,
    level: score > 0 ? levels[score - 1] : null,
  };
};

export default function RegisterPage({ onRegister, setPage }) {
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { rules, score, level } = calcStrength(form.password);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function validate() {
    const e = {};
    if (!form.username) e.username = "ต้องระบุชื่อผู้ใช้";
    if (!form.email.includes("@")) e.email = "กรุณากรอกอีเมลที่ถูกต้อง";
    if (score < 4) e.password = "รหัสผ่านต้องมีตัวใหญ่ ตัวเล็ก ตัวเลข และอย่างน้อย 8 ตัว";
    if (form.password !== form.confirm) e.confirm = "รหัสผ่านไม่ตรงกัน";
    return e;
  }

  async function handleRegister() {
    const e = validate();
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await authService.register({
        username: form.username,
        email: form.email,
        password: form.password,
      });
      const user = await authService.login(form.email, form.password);
      onRegister(user);
    } catch (err) {
      setErrors({ email: err.message || "ไม่สามารถลงทะเบียนได้" });
    } finally {
      setIsSubmitting(false);
    }
  }

  const fields = [
    { key: "username", label: "ชื่อผู้ใช้", type: "text", placeholder: "" },
    { key: "email", label: "อีเมล", type: "email", placeholder: "example@domain.com" },
  ];

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-left-bg" />
        <div className="auth-left-content">
          <div className="auth-brand">GAMEVERSE</div>
          <div className="auth-tagline">ทางเข้าสู่เกมนับพัน</div>
          <div style={{ marginTop: 40, color: "var(--muted)", fontSize: 14, lineHeight: 1.8 }}>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li>🎮 ซื้อคีย์เกมได้ทันที</li>
              <li>✨ ค้นหาเกมที่เหมาะกับคุณ</li>
              <li>❤️ บันทึกเกมที่สนใจไว้ใน Wishlist</li>
              <li>⭐ เขียนรีวิวและอ่านความคิดเห็นจากผู้เล่นคนอื่น</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-title">สร้างบัญชี</div>
          <div className="auth-sub">เข้าร่วมชุมชน GameVerse</div>

          {fields.map(({ key, label, type, placeholder }) => (
            <div className="form-group" key={key}>
              <label className="form-label">{label}</label>
              <input
                className="form-input"
                type={type}
                placeholder={placeholder}
                value={form[key]}
                onChange={set(key)}
              />
              {errors[key] && <div className="form-error">{errors[key]}</div>}
            </div>
          ))}

          <div className="form-group">
            <label className="form-label">รหัสผ่าน</label>
            <div className="pw-wrap">
              <input
                className="form-input"
                type={showPw ? "text" : "password"}
                placeholder="อย่างน้อย 8 ตัว"
                value={form.password}
                onChange={set("password")}
              />
              <button
                type="button"
                className="eye-icon"
                onClick={() => setShowPw((v) => !v)}
              >
                👁
              </button>
            </div>

            {form.password && level && (
              <div className={level.class}>
                <div className="pw-strength-bar">
                  <div
                    className="pw-strength-fill"
                    style={{ width: level.width }}
                  />
                </div>
                <div className="pw-strength-label">{level.label}</div>
              </div>
            )}

           {form.password && (
  <div className="pw-rules">
    <div className={rules.length ? "ok" : ""}>
      {rules.length ? "✓" : "○"} อย่างน้อย 8 ตัว
    </div>

    <div className={rules.upper ? "ok" : ""}>
      {rules.upper ? "✓" : "○"} ตัวพิมพ์ใหญ่ A-Z
    </div>

    <div className={rules.lower ? "ok" : ""}>
      {rules.lower ? "✓" : "○"} ตัวพิมพ์เล็ก a-z
    </div>

    <div className={rules.number ? "ok" : ""}>
      {rules.number ? "✓" : "○"} ตัวเลข 0-9
    </div>
  </div>
)}


            {errors.password && (
              <div className="form-error">{errors.password}</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">ยืนยันรหัสผ่าน</label>
            <div className="pw-wrap">
              <input
                className="form-input"
                type={showConfirm ? "text" : "password"}
                placeholder="พิมพ์รหัสผ่านอีกครั้ง"
                value={form.confirm}
                onChange={set("confirm")}
              />
              <button
                type="button"
                className="eye-icon"
                onClick={() => setShowConfirm((v) => !v)}
              >
                👁
              </button>
            </div>

            {errors.confirm && (
              <div className="form-error">{errors.confirm}</div>
            )}
          </div>

          <button
            className="btn btn-primary btn-full"
            onClick={handleRegister}
            disabled={isSubmitting}
          >
            {isSubmitting ? "กำลังสร้างบัญชี..." : "สร้างบัญชี"}
          </button>
          <div className="form-link">
            มีบัญชีแล้ว? <a onClick={() => setPage("login")}>เข้าสู่ระบบ</a>
          </div>
        </div>
      </div>
    </div>
  );
}