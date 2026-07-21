// src/components/GameForm.jsx
import { useState } from "react";
import { GENRES } from "../data/mockData";

const EMPTY = {
  title: "",
  genre: GENRES?.[0] || "RPG",
  price: "",
  emoji: "🎮",
  description: "",
  status: "active",
};

export default function GameForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({ ...EMPTY, ...initial });
  const [error, setError] = useState("");

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function handleSubmit() {
    if (!form.title.trim()) {
      setError("กรุณากรอกชื่อเกม");
      return;
    }
    if (!form.price || Number(form.price) <= 0) {
      setError("กรุณากรอกราคาที่ถูกต้อง");
      return;
    }
    setError("");
    onSave({ ...form, title: form.title.trim(), price: Number(form.price) });
  }

  return (
    <div>
      <div className="form-group">
        <label className="form-label">ไอคอนเกม (emoji)</label>
        <input
          className="form-input"
          value={form.emoji}
          onChange={(e) => update("emoji", e.target.value)}
          placeholder="🎮"
          maxLength={4}
        />
      </div>

      <div className="form-group">
        <label className="form-label">ชื่อเกม</label>
        <input
          className="form-input"
          value={form.title}
          onChange={(e) => update("title", e.target.value)}
          placeholder="Cyberpunk 2077"
        />
      </div>

      <div className="form-group">
        <label className="form-label">ประเภทเกม</label>
        <select
          className="form-input"
          value={form.genre}
          onChange={(e) => update("genre", e.target.value)}
        >
          {(GENRES || ["RPG", "Action", "Strategy"]).map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label">ราคา (฿)</label>
        <input
          className="form-input"
          type="number"
          value={form.price}
          onChange={(e) => update("price", e.target.value)}
          placeholder="1599"
        />
      </div>

      <div className="form-group">
        <label className="form-label">รายละเอียดเกม</label>
        <textarea
          className="form-input"
          rows={4}
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          style={{ resize: "vertical" }}
        />
      </div>

      <div className="form-group">
        <label className="form-label">สถานะ</label>
        <select
          className="form-input"
          value={form.status}
          onChange={(e) => update("status", e.target.value)}
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="admin-modal-actions">
        <button className="btn btn-secondary btn-full" onClick={onCancel}>
          ยกเลิก
        </button>
        <button className="btn btn-primary btn-full" onClick={handleSubmit}>
          บันทึก
        </button>
      </div>
    </div>
  );
}
