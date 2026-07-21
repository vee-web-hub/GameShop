// src/pages/admin/ManageGames.jsx
import { useEffect, useState } from "react";
import DataTable from "../../components/DataTable";
import StatusBadge from "../../components/StatusBadge";
import Modal from "../../components/Modal";
import GameForm from "../../components/GameForm";
import { GENRES } from "../../data/mockData";
import authService from "../../../AuthSystem/authService.js";

const PAGE_SIZE = 15;

function normalizeGame(raw) {
  return {
    ...raw,
    id: raw.game_id,
    genre: raw.genre_name || raw.genre,
    status: raw.stock_status === "In Stock" ? "active" : "inactive",
    stock_status: raw.stock_status,
    price: Number(raw.price || 0),
  };
}

export default function ManageGames() {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [genreFilter, setGenreFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [page, setPage] = useState(1);

  const [sortConfig, setSortConfig] = useState({
    key: null,
    direction: "asc",
  });

  function toggleSort(key) {
    setSortConfig((prev) => {
      if (prev.key !== key) {
        return {
          key,
          direction: "asc",
        };
      }

      return {
        key,
        direction: prev.direction === "asc" ? "desc" : "asc",
      };
    });
  }

  function sortIcon(key) {
    if (sortConfig.key !== key) return "⇅";

    return sortConfig.direction === "asc" ? "▲" : "▼";
  }

  async function loadGames() {
    setLoading(true);

    try {
      const data = await authService.request("/games");
      setGames((data.games || []).map(normalizeGame));
    } catch (err) {
      console.error("Load games failed", err);
      setGames([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadGames();
  }, []);

  const filtered = games.filter((g) => {
    if (
      search &&
      !g.title.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }

    if (genreFilter !== "All" && g.genre !== genreFilter) {
      return false;
    }

    if (statusFilter !== "All" && g.status !== statusFilter) {
      return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (!sortConfig.key) return 0;

    const dir = sortConfig.direction === "asc" ? 1 : -1;

    if (sortConfig.key === "title") {
      return a.title.localeCompare(b.title, "th") * dir;
    }

    if (sortConfig.key === "price") {
      return (a.price - b.price) * dir;
    }

    return 0;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(sorted.length / PAGE_SIZE)
  );

  const paginatedGames = sorted.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  useEffect(() => {
    setPage(1);
  }, [
    search,
    genreFilter,
    statusFilter,
    sortConfig,
  ]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [totalPages, page]);

  async function handleSave(data) {
    const payload = {
      genre_id: GENRES.indexOf(data.genre) + 1,
      title: data.title,
      description: data.description || null,
      price: data.price,
      stock_status:
        data.status === "active"
          ? "In Stock"
          : "Out of Stock",
    };

    try {
      if (editing === "new") {
        await authService.request("/games", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      } else {
        await authService.request(`/games/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      }

      setEditing(null);
      await loadGames();
    } catch (err) {
      console.error("Save game failed", err);
    }
  }

  async function confirmDelete() {
    try {
      await authService.request(`/games/${deleting.id}`, {
        method: "DELETE",
      });

      setDeleting(null);
      await loadGames();
    } catch (err) {
      console.error("Delete game failed", err);
    }
  }

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="admin-page-title">
            Games Management
          </div>

          <div className="admin-page-sub">
            จัดการเกมในร้าน ({games.length} เกม)
          </div>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setEditing("new")}
        >
          + Add New Game
        </button>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search">
          <span>🔍</span>
          <input
            placeholder="Search game..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="admin-select"
          value={genreFilter}
          onChange={(e) => setGenreFilter(e.target.value)}
        >
          <option value="All">All Genres</option>

          {GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          className="admin-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="admin-panel">
        <DataTable
          rowKey={(g) => g.id}
          rows={paginatedGames}
          emptyText={
            loading
              ? "กำลังโหลดข้อมูล..."
              : "ไม่พบเกมที่ตรงกับตัวกรอง"
          }
          columns={[
            {
              key: "title",
              label: (
                <span
                  onClick={() => toggleSort("title")}
                  style={{
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  Game{" "}
                  <span style={{ fontSize: 10 }}>
                    {sortIcon("title")}
                  </span>
                </span>
              ),
              render: (g) => (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <div style={{ fontSize: 22 }}>
                    {g.emoji}
                  </div>

                  <div>
                    <div className="admin-cell-title">
                      {g.title}
                    </div>

                    <div className="admin-cell-sub">
                      {g.genre}
                    </div>
                  </div>
                </div>
              ),
            },

            {
              key: "price",
              label: (
                <span
                  onClick={() => toggleSort("price")}
                  style={{
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  Price{" "}
                  <span style={{ fontSize: 10 }}>
                    {sortIcon("price")}
                  </span>
                </span>
              ),
              render: (g) =>
                `฿${g.price.toLocaleString()}`,
            },

            {
              key: "status",
              label: "Status",
              render: (g) => (
                <StatusBadge
                  tone={
                    g.status === "active"
                      ? "success"
                      : "muted"
                  }
                  label={
                    g.status === "active"
                      ? "Active"
                      : "Inactive"
                  }
                />
              ),
            },

            {
              key: "action",
              label: "Action",
              render: (g) => (
                <div className="admin-row-actions">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditing(g)}
                  >
                    Edit
                  </button>

                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setDeleting(g)}
                  >
                    Delete
                  </button>
                </div>
              ),
            },
          ]}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 12,
            marginTop: 16,
          }}
        >
          <button
            className="btn btn-ghost btn-sm"
            disabled={page <= 1}
            onClick={() =>
              setPage((p) => Math.max(1, p - 1))
            }
          >
            ก่อนหน้า
          </button>

          <span
            style={{
              color: "var(--muted)",
              fontSize: 13,
            }}
          >
            หน้า {page} / {totalPages}
          </span>

          <button
            className="btn btn-ghost btn-sm"
            disabled={page >= totalPages}
            onClick={() =>
              setPage((p) => Math.min(totalPages, p + 1))
            }
          >
            ถัดไป
          </button>
        </div>
      </div>

      {editing && (
        <Modal
          title={
            editing === "new"
              ? "Add New Game"
              : "Edit Game"
          }
          onClose={() => setEditing(null)}
        >
          <GameForm
            initial={
              editing === "new"
                ? undefined
                : editing
            }
            onSave={handleSave}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {deleting && (
        <Modal
          title="Are you sure?"
          onClose={() => setDeleting(null)}
          width={360}
        >
          <div
            style={{
              color: "var(--muted)",
              fontSize: 13.5,
              marginBottom: 4,
            }}
          >
            ต้องการลบเกม “{deleting.title}”
            ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
          </div>

          <div className="admin-modal-actions">
            <button
              className="btn btn-secondary btn-full"
              onClick={() => setDeleting(null)}
            >
              Cancel
            </button>

            <button
              className="btn btn-primary btn-full"
              onClick={confirmDelete}
            >
              Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
