//src//pages//Library.jsx
import { useEffect, useState } from "react";
import authService from "../../AuthSystem/authService.js";

export default function LibraryPage({ user }) {
  const [search, setSearch] = useState("");
  const [revealedKey, setRevealedKey] = useState(null);
  const [library, setLibrary] = useState([]);
  const [loading, setLoading] = useState(false);

  // ฟังก์ชันดึงข้อมูลจาก API /library
  async function loadLibrary() {
    if (!user) return;
    setLoading(true);

    try {
      const data = await authService.request("/library");
      
      // Map ข้อมูลจาก Database ให้เข้ากับฟีลด์ที่ใช้ใน UI ของคุณ
      const formattedLibrary = (data.library || []).map((item) => ({
        id: item.game_id,
        title: item.title,
        genre: item.genre_name,
        key: item.key_code,
        purchasedAt: item.purchase_date,
        // หากใน DB ไม่มี emoji สามารถใช้ fallback เป็นรูปกล่องหรือสุ่มตามแนวเกมได้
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

  // เรียกใช้เมื่อตัวแปร user เปลี่ยนแปลง (เช่น เข้าสู่ระบบสำเร็จ)
  useEffect(() => {
    void loadLibrary();
  }, [user]);

  // ค้นหาข้อมูลแบบ Client-side filter (ตามของเดิมที่คุณเขียนไว้)
  const filtered = library.filter((g) =>
    g.title.toLowerCase().includes(search.toLowerCase())
  );

  // กรณีไม่ได้เข้าสู่ระบบ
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
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 32, fontWeight: 700, marginBottom: 4 }}>
          My <span className="text-accent">Library</span>
        </div>
        <div style={{ color: "var(--muted)", fontSize: 14 }}>
          {library.length} เกมในคลังของคุณ
        </div>
      </div>

      <div className="nav-search" style={{ width: 320, marginBottom: 24 }}>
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
            <div key={g.id} className="card" style={{ padding: 16 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    fontSize: 36,
                    width: 56,
                    height: 56,
                    background: "var(--surface2)",
                    borderRadius: 8,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {g.emoji}
                </div>
                <div>
                  <div className="game-card-title">{g.title}</div>
                  <div className="game-card-genre">{g.genre}</div>
                </div>
              </div>

              {revealedKey === g.id ? (
                <div className="key-reveal" style={{ padding: 12 }}>
                  <div className="key-label">Game Key</div>
                  <div className="key-value" style={{ fontSize: 14, wordBreak: "break-all" }}>
                    {g.key}
                  </div>
                </div>
              ) : (
                <button
                  className="btn btn-secondary btn-sm btn-full"
                  onClick={() => setRevealedKey(g.id)}
                >
                  🔑 แสดง Game Key
                </button>
              )}
              <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 8 }}>
                ซื้อเมื่อ {new Date(g.purchasedAt).toLocaleDateString("th-TH")}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}