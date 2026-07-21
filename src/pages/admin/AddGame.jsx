// src/pages/admin/AddGame.jsx
//
// Standalone "Add New Game" page, as listed in the spec's pages/admin
// folder. In practice ManageGames.jsx opens GameForm in a Modal for both
// add and edit, which covers the same flow — this page is here for
// anyone wiring a dedicated route to it instead.

import { useState } from "react";
import GameForm from "../../components/GameForm";
import { GENRES } from "../../data/mockData";
import authService from "../../../AuthSystem/authService.js";

export default function AddGamePage({ onDone }) {
  const [saving, setSaving] = useState(false);

  async function handleSave(data) {
    setSaving(true);
    try {
      await authService.request("/games", {
        method: "POST",
        body: JSON.stringify({
          genre_id: GENRES.indexOf(data.genre) + 1,
          title: data.title,
          description: data.description || null,
          price: data.price,
          stock_status: data.status === "active" ? "In Stock" : "Out of Stock",
        }),
      });
      onDone?.();
    } catch (err) {
      console.error("Add game failed", err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="admin-page-title">Add New Game</div>
          <div className="admin-page-sub">เพิ่มเกมใหม่เข้าสู่ร้านค้า</div>
        </div>
      </div>

      <div className="admin-panel" style={{ maxWidth: 480 }}>
        <GameForm
          initial={{ status: "active" }}
          onSave={handleSave}
          onCancel={() => onDone?.()}
        />
        {saving && <div style={{ marginTop: 12, color: "var(--muted)" }}>กำลังบันทึก...</div>}
      </div>
    </div>
  );
}
