// src/components/KeyForm.jsx
import { useState } from "react";

export default function KeyForm({ games, onSave, onCancel }) {
  const [gameId, setGameId] = useState(games[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  function handleSubmit() {
    if (!gameId) {
      setError("กรุณาเลือกเกม");
      return;
    }
    if (!quantity || Number(quantity) < 1) {
      setError("กรุณาระบุจำนวน Key อย่างน้อย 1 ชิ้น");
      return;
    }
    setError("");
    onSave({ gameId: Number(gameId), quantity: Number(quantity) });
  }

  return (
    <div>
      <div className="form-group">
        <label className="form-label">เลือกเกม</label>
        <select
          className="form-input"
          value={gameId}
          onChange={(e) => setGameId(e.target.value)}
        >
          {games.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label">จำนวน Keys</label>
        <input
          className="form-input"
          type="number"
          min={1}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="5"
        />
      </div>

      <div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 12 }}>
        ระบบจะสร้าง Key Code อัตโนมัติให้เมื่อกดบันทึก
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="admin-modal-actions">
        <button className="btn btn-secondary btn-full" onClick={onCancel}>
          ยกเลิก
        </button>
        <button className="btn btn-primary btn-full" onClick={handleSubmit}>
          สร้าง Keys
        </button>
      </div>
    </div>
  );
}
