// src/components/AdminSidebar.jsx
const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: "📊" },
  { key: "games", label: "Games Management", icon: "🎮" },
  { key: "orders", label: "Orders", icon: "🧾" },
  { key: "payments", label: "Payment Verification", icon: "💳" },
  { key: "keys", label: "Game Keys", icon: "🔑" },
  { key: "reviews", label: "Reviews", icon: "⭐" },
  { key: "users", label: "Users", icon: "👤" },
  { key: "notifications", label: "Notifications", icon: "🔔" },
];

export default function AdminSidebar({ current, onNavigate, onLogout, unreadCount = 0 }) {
  return (
    <div className="admin-sidebar">
      <div className="admin-sidebar-brand">
        GameVerse <span>Admin</span>
      </div>

      <div className="admin-nav">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            className={`admin-nav-item ${current === item.key ? "active" : ""}`}
            onClick={() => onNavigate(item.key)}
          >
            <span className="admin-nav-icon">{item.icon}</span>
            {item.label}
            {item.key === "notifications" && unreadCount > 0 && (
              <span className="notif-badge">{unreadCount}</span>
            )}
          </button>
        ))}
      </div>

      <div className="admin-sidebar-footer">
        <button className="admin-nav-item" onClick={onLogout}>
          <span className="admin-nav-icon">🚪</span>
          Logout
        </button>
      </div>
    </div>
  );
}