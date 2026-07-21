// src/pages/admin/GameKeys.jsx
import { useEffect, useMemo, useState } from "react";
import DataTable from "../../components/DataTable";
import StatusBadge from "../../components/StatusBadge";
import Modal from "../../components/Modal";
import KeyForm from "../../components/KeyForm";
import authService from "../../../AuthSystem/authService.js";

const GENRES = ["Action", "RPG", "Strategy", "Indie", "Visual Novel", "Horror"];

const SORT_OPTIONS = [
  { value: "oldest", label: "เก่า → ใหม่" },
  { value: "newest", label: "ใหม่ → เก่า" },
  { value: "title", label: "ชื่อเกม (A-Z)" },
  { value: "username", label: "ชื่อ User (A-Z)" },
];

const PAGE_SIZE = 10;

export default function GameKeys() {
  const [games, setGames] = useState([]);
  const [keys, setKeys] = useState([]);
  const [gameFilter, setGameFilter] = useState("All");
  const [genreFilter, setGenreFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [usernameInput, setUsernameInput] = useState("");
  const [usernameSearch, setUsernameSearch] = useState("");

  // debounce: รอ 400ms หลังหยุดพิมพ์ ค่อยยิง search จริง กันยิง request ทุกตัวอักษร
  useEffect(() => {
    const timer = setTimeout(() => {
      setUsernameSearch(usernameInput);
    }, 400);
    return () => clearTimeout(timer);
  }, [usernameInput]);

  const [sortBy, setSortBy] = useState("oldest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);

  const normalizedGames = useMemo(
    () => games.map((game) => ({ ...game, id: game.game_id ?? game.id, title: game.title })),
    [games]
  );

  async function loadGames() {
    try {
      const data = await authService.request("/games");
      setGames(data.games || []);
    } catch (err) {
      console.error("Load games failed", err);
      setGames([]);
    }
  }

  async function loadKeys() {
    setLoading(true);
    try {
    const params = new URLSearchParams();
if (gameFilter !== "All") params.set("game_id", gameFilter);
if (genreFilter !== "All") params.set("genre", genreFilter);
if (statusFilter !== "All") params.set("status", statusFilter);
if (usernameSearch.trim() !== "") params.set("username", usernameSearch.trim());
      params.set("sort", sortBy);
      params.set("page", String(page));
      params.set("limit", String(PAGE_SIZE));

      const data = await authService.request(`/admin/key?${params.toString()}`);
      // หมายเหตุ: backend จะส่ง key_code ที่ mask แล้วเสมอ (เช่น *****-*****-****)
      // หน้านี้จึงไม่มีทางแสดง Key จริงได้ แม้ Admin Session จะหลุดไปก็ตาม
      setKeys(data.keys || []);
      setTotal(data.total ?? (data.keys ? data.keys.length : 0));
      setTotalPages(data.totalPages ?? 1);
    } catch (err) {
      console.error("Load admin keys failed", err);
      setKeys([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadGames();
  }, []);

  // เปลี่ยนตัวกรอง/การเรียง ให้กลับไปหน้า 1 เสมอ
 useEffect(() => {
  setPage(1);
}, [gameFilter, genreFilter, statusFilter, usernameSearch, sortBy]);

useEffect(() => {
  void loadKeys();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [gameFilter, genreFilter, statusFilter, usernameSearch, sortBy, page]);

  async function handleSave(data) {
    try {
      const payload = {
        game_id: Number(data.gameId),
        quantity: Number(data.quantity),
      };
      await authService.request("/admin/key", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setAdding(false);
      await loadKeys();
    } catch (err) {
      console.error("Generate game keys failed", err);
    }
  }

  async function deleteKey(key) {
    // ป้องกันฝั่ง UI: ลบได้เฉพาะ Key ที่ยังไม่ถูกใช้เท่านั้น
    // (backend ก็เช็คซ้ำอีกชั้นหนึ่งเสมอ ห้ามพึ่ง UI check อย่างเดียว)
    if (key.status !== "Unused") return;

    try {
      await authService.request(`/admin/key/${key.key_id}`, { method: "DELETE" });
      await loadKeys();
    } catch (err) {
      console.error("Delete game key failed", err);
    }
  }

  const stats = useMemo(() => {
    const available = keys.filter((k) => k.status === "Unused").length;
    const sold = keys.filter((k) => k.status === "Used").length;
    return { available, sold };
  }, [keys]);

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="admin-page-title">Game Key Management ⭐</div>
          <div className="admin-page-sub">จัดการ Key Digital ({total} Keys ทั้งหมด)</div>
        </div>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>+ Generate Keys</button>
      </div>

      <div className="admin-key-grid">
        <div className="admin-key-card" key="summary">
          <div className="admin-key-card-title">Key Summary (หน้านี้)</div>
          <div className="admin-key-card-row"><span>Unused</span><span>{stats.available}</span></div>
          <div className="admin-key-card-row"><span>Used</span><span>{stats.sold}</span></div>
        </div>
      </div>

      <div className="admin-toolbar" style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
        <select className="admin-select" value={gameFilter} onChange={(e) => setGameFilter(e.target.value)}>
          <option value="All">All Games</option>
          {normalizedGames.map((g) => (
            <option key={g.id} value={g.id}>{g.title}</option>
          ))}
        </select>

        <select className="admin-select" value={genreFilter} onChange={(e) => setGenreFilter(e.target.value)}>
  <option value="All">All Genres</option>
  {GENRES.map((genre) => (
    <option key={genre} value={genre}>{genre}</option>
  ))}
</select>

<select className="admin-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
  <option value="All">All Status</option>
  <option value="Unused">Unused</option>
  <option value="Used">Used</option>
</select>

        <select className="admin-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        <div style={{ display: "flex", gap: "4px" }}>
          <input
            className="admin-select"
            type="text"
            placeholder="ค้นหา Username (ดูว่า user นี้มี Key เกมอะไรบ้าง)"
            value={usernameInput}
            onChange={(e) => setUsernameInput(e.target.value)}
            style={{ minWidth: "260px" }}
          />
          {usernameInput && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setUsernameInput("")}
            >
              ล้าง
            </button>
          )}
        </div>
      </div>

      <div className="admin-panel">
        <DataTable
          rowKey={(k) => k.key_id}
          rows={keys}
          emptyText={loading ? "Loading keys..." : "ยังไม่มี Key ในระบบ"}
          columns={[
            { key: "title", label: "Game", render: (k) => k.title },
            { key: "genre", label: "Genre", render: (k) => k.genre || "—" },
            // key_code ที่ได้จาก backend ถูก mask ไว้แล้วเสมอ ไม่มี Key จริงหลุดมาถึงหน้านี้
            { key: "key_code", label: "Key", render: (k) => <span style={{ fontFamily: "monospace" }}>{k.key_code}</span> },
            { key: "status", label: "Status", render: (k) => <StatusBadge status={k.status === "Unused" ? "active" : "inactive"} label={k.status} /> },
            { key: "assigned_username", label: "Assigned To", render: (k) => k.assigned_username || "—" },
            {
              key: "action",
              label: "Action",
              render: (k) =>
                k.status === "Unused" ? (
                  <button className="btn btn-ghost btn-sm" onClick={() => deleteKey(k)}>
                    Delete
                  </button>
                ) : (
                  <span style={{ opacity: 0.4 }}>—</span>
                ),
            },
          ]}
        />

        <div
          className="admin-pagination"
          style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "12px", marginTop: "12px" }}
        >
          <button
            className="btn btn-ghost btn-sm"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ก่อนหน้า
          </button>
          <span>หน้า {page} / {totalPages}</span>
          <button
            className="btn btn-ghost btn-sm"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            ถัดไป
          </button>
        </div>
      </div>

      {adding && (
        <Modal title="Generate Game Keys" onClose={() => setAdding(false)}>
          <KeyForm
            games={normalizedGames}
            onSave={handleSave}
            onCancel={() => setAdding(false)}
          />
        </Modal>
      )}
    </div>
  );
}