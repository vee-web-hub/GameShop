// src/pages/admin/Reviews.jsx
import { useEffect, useState } from "react";
import DataTable from "../../components/DataTable";
import authService from "../../../AuthSystem/authService.js";
import StatusBadge, { getRoleVariant } from "../../components/StatusBadge";


const PAGE_SIZE = 15;

export default function Users() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const currentUser = authService.getCurrentUser();

  async function loadUsers() {
    setLoading(true);
    try {
      const data = await authService.request("/admin/users");
      setUsers(data.users || []);
    } catch (err) {
      console.error("Load admin users failed", err);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, []);

  async function deleteUser(u) {
    if (u.role === "admin") return;
    if (currentUser?.id === u.user_id) return;

    try {
      await authService.request(`/admin/users/${u.user_id}`, {
        method: "DELETE",
      });
      await loadUsers();
    } catch (err) {
      console.error("Delete user failed", err);
    }
  }

  const filtered = users.filter((u) => {
    const matchesSearch =
      u.username?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (roleFilter !== "All" && u.role !== roleFilter) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginatedUsers = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="admin-page-title">User Management</div>
          <div className="admin-page-sub">{users.length} ผู้ใช้ทั้งหมด</div>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search">
          <span>🔍</span>
          <input
            placeholder="Search username or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="admin-select"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="All">All Roles</option>
          <option value="admin">Admin</option>
          <option value="member">Member</option>
        </select>
      </div>

      <div className="admin-panel">
        <DataTable
          rowKey={(u) => u.user_id}
          rows={paginatedUsers}
          emptyText={loading ? "กำลังโหลดข้อมูล..." : "ไม่พบผู้ใช้"}
          columns={[
            { key: "username", label: "Username" },
            { key: "email", label: "Email" },
           {
  key: "role",
  label: "Role",
  render: (u) => (
    <StatusBadge
      tone={getRoleVariant(u.role)}
      label={u.role === "admin" ? "Admin" : "Member"}
    />
  ),
},

            {
              key: "action",
              label: "Action",
              render: (u) =>
                u.role === "admin" ? (
                  <span style={{ opacity: 0.4 }}>—</span>
                ) : (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => deleteUser(u)}
                  >
                    Delete
                  </button>
                ),
            },
          ]}
        />

        <div
          style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12, marginTop: 16 }}
        >
          <button
            className="btn btn-ghost btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ก่อนหน้า
          </button>
          <span style={{ color: "var(--muted)", fontSize: 13 }}>
            หน้า {page} / {totalPages}
          </span>
          <button
            className="btn btn-ghost btn-sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            ถัดไป
          </button>
        </div>
      </div>
    </div>
  );
}