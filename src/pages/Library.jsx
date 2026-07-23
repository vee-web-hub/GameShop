import { useEffect, useState } from "react";
import authService from "../../AuthSystem/authService.js";

// สร้าง gradient ปกเกมแบบ deterministic จากชื่อเกม เพื่อให้แต่ละเกมมีปกไม่ซ้ำกัน
const COVER_PALETTES = [
  ["#f0a500", "#7a3b00"],
  ["#7c3aed", "#1e0a4d"],
  ["#0ea5a5", "#04302f"],
  ["#e74c3c", "#3d0d0d"],
  ["#3b82f6", "#0a1a3d"],
  ["#ec4899", "#3d0a24"],
];
function coverGradient(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  const [c1, c2] = COVER_PALETTES[Math.abs(hash) % COVER_PALETTES.length];
  return `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`;
}

export default function LibraryPage({ user }) {
  const [search, setSearch] = useState("");
  const [revealedKey, setRevealedKey] = useState(null);
  const [library, setLibrary] = useState([]);
  const [loading, setLoading] = useState(false);

  async function loadLibrary() {
    if (!user) return;
    setLoading(true);
    try {
      const data = await authService.request("/library");
      const formattedLibrary = (data.library || []).map((item) => ({
        id: item.game_id,
        title: item.title,
        genre: item.genre_name,
        key: item.key_code,
        purchasedAt: item.purchase_date,
        emoji: item.emoji || "🎮",
      }));
      setLibrary(formattedLibrary);
    } catch (err) {
      console.error("Load library failed:", err);
      setLibrary([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadLibrary();
  }, [user]);

  const filtered = library.filter((g) =>
    g.title.toLowerCase().includes(search.toLowerCase())
  );

  if (!user) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="empty-icon">🔒</div>
          <div className="empty-title">กรุณาเข้าสู่ระบบ</div>
          <div className="empty-sub">เข้าสู่ระบบเพื่อดูคลังเกมของคุณ</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div className="hero-eyebrow" style={{ marginBottom: 8 }}>YOUR COLLECTION</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 34, fontWeight: 700 }}>
            My <span className="text-accent">Library</span>
          </div>
        </div>
        <div className="badge badge-accent" style={{ fontSize: 12, padding: "6px 14px" }}>
          {library.length} เกมในคลัง
        </div>
      </div>

      <div className="nav-search" style={{ width: 320, marginBottom: 28, background: "var(--surface)" }}>
        <span style={{ color: "var(--muted)", fontSize: 14 }}>🔍</span>
        <input
          placeholder="ค้นหาเกมในคลังของคุณ..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && <div style={{ color: "var(--muted)", marginBottom: 16 }}>กำลังโหลดคลังเกม...</div>}

      {!loading && filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <div className="empty-title">
            {search ? "ไม่พบเกมที่ค้นหา" : "ยังไม่มีเกมในคลัง"}
          </div>
          <div className="empty-sub">
            {search ? "ลองเปลี่ยนคำค้นหาใหม่อีกครั้ง" : "เกมที่คุณซื้อจะปรากฏที่นี่หลังชำระเงินสำเร็จ"}
          </div>
        </div>
      ) : (
        <div className="game-grid">
          {filtered.map((g) => (
            <div key={g.id} className="library-card">
              <div className="library-cover" style={{ background: coverGradient(g.title) }}>
                <span className="library-owned-badge">✓ OWNED</span>
                <span style={{ fontSize: 44, filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.4))" }}>
                  {g.emoji}
                </span>
              </div>

              <div className="library-body">
                <div className="game-card-title">{g.title}</div>
                <div className="library-genre-tag">{g.genre}</div>

                {revealedKey === g.id ? (
                  <div className="key-reveal">
                    <div className="key-label">Game Key</div>
                    <div className="key-value" style={{ fontSize: 14, wordBreak: "break-all" }}>
                      {g.key}
                    </div>
                  </div>
                ) : (
                  <button
                    className="btn btn-secondary btn-sm btn-full"
                    style={{ marginTop: 14 }}
                    onClick={() => setRevealedKey(g.id)}
                  >
                    🔑 แสดง Game Key
                  </button>
                )}

                <div className="library-footer">
                  <span>📅</span>
                  ซื้อเมื่อ {new Date(g.purchasedAt).toLocaleDateString("th-TH")}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}