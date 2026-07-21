//src//navbar
import { useState } from "react";

export default function Navbar({ user, setPage, page, cart, wishlist, onLogout, allGames, onViewGame, unreadNotifications }) {
  const [search, setSearch] = useState("");
  const [showDD, setShowDD] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  const results =
    search.trim().length > 0
      ? allGames
          .filter((g) => g.title.toLowerCase().includes(search.toLowerCase()))
          .slice(0, 5)
      : [];

  const isAdmin = user?.role === "admin";
  const isUser = user && !isAdmin;

  return (
    <nav className="navbar">
      <div className="nav-logo" onClick={() => setPage("home")}>
        GAME<span>VERSE</span>
      </div>

      <div className="nav-links">
        <button
          className={`nav-link ${page === "home" ? "active" : ""}`}
          onClick={() => setPage("home")}
        >
         หน้าแรก
        </button>
        <button
          className={`nav-link ${page === "store" ? "active" : ""}`}
          onClick={() => setPage("store")}
        >
          หน้าร้านค้า
        </button>
        {isUser && (
          <button
            className={`nav-link ${page === "wishlist" ? "active" : ""}`}
            onClick={() => setPage("wishlist")}
          >
            Wishlist {wishlist.length > 0 && `(${wishlist.length})`}
          </button>
        )}
        {isUser && (
          <button
            className={`nav-link ${page === "library" ? "active" : ""}`}
            onClick={() => setPage("library")}
          >
            Library
          </button>
        )}
        {isUser && (
          <button
            className={`nav-link ${page === "coupons" ? "active" : ""}`}
            onClick={() => setPage("coupons")}
          >
            🎟️ Coupons
          </button>
        )}
        {isUser && (
          <button
            className={`nav-link ${page === "orders" ? "active" : ""}`}
            onClick={() => setPage("orders")}
          >
            Orders
          </button>
        )}
        {isAdmin && (
          <button
            className={`nav-link ${page === "admin" ? "active" : ""}`}
            onClick={() => setPage("admin")}
          >
            Admin
          </button>
        )}
      </div>

      <div className="nav-spacer" />

      {/* SEARCH */}
      <div style={{ position: "relative" }}>
        <div className="nav-search">
          <span style={{ color: "var(--muted)", fontSize: 14 }}>🔍</span>
          <input
            placeholder="ค้นหาเกม..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setShowSearch(true);
            }}
            onFocus={() => setShowSearch(true)}
            onBlur={() => setTimeout(() => setShowSearch(false), 200)}
          />
        </div>
        {showSearch && results.length > 0 && (
          <div className="search-results-dropdown">
            {results.map((g) => (
              <div
                key={g.id}
                className="search-result-item"
                onClick={() => {
                  onViewGame(g);
                  setSearch("");
                }}
              >
                <span className="search-result-emoji">{g.emoji}</span>
                <div>
                  <div className="search-result-name">{g.title}</div>
                  <div className="search-result-genre">{g.genre}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* USER AREA */}
      {user ? (
        <div className="nav-user">
          {(isUser || isAdmin) && (unreadNotifications > 0 ? (
            <button
              className="btn btn-secondary btn-sm nav-notif-btn"
              onClick={() => setPage("notifications")}
            >
              🔔
              <span className="notif-badge">{unreadNotifications}</span>
            </button>
          ) : (
            <button
              className="btn btn-secondary btn-sm nav-notif-btn"
              onClick={() => setPage("notifications")}
            >
              🔔
            </button>
          ))}
          {isUser && cart.length > 0 && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setPage("cart")}
            >
              🛒 {cart.length}
            </button>
          )}
          <div className="dropdown">
            <div
              className="nav-avatar"
              onClick={() => setShowDD((d) => !d)}
            >
              {user.username[0].toUpperCase()}
            </div>
            {showDD && (
              <div className="dropdown-menu">
                <div
                  style={{ padding: "8px 12px 4px", fontSize: 12, color: "var(--muted)" }}
                >
                  {user.username}
                </div>
                <div className="divider" style={{ margin: "4px 0" }} />
                {isUser && (
                  <>
                    <button
                      className="dropdown-item"
                      onClick={() => {
                        setPage("profile");
                        setShowDD(false);
                      }}
                    >
                      👤 โปรไฟล์
                    </button>
                    <button
                      className="dropdown-item"
                      onClick={() => {
                        setPage("notifications");
                        setShowDD(false);
                      }}
                    >
                      🔔 แจ้งเตือน
                    </button>
                    <button
                      className="dropdown-item"
                      onClick={() => {
                        setPage("quiz");
                        setShowDD(false);
                      }}
                    >
                      🎮 Quiz
                    </button>
                  </>
                )}
                {isAdmin && (
                  <button
                    className="dropdown-item"
                    onClick={() => {
                      setPage("notifications");
                      setShowDD(false);
                    }}
                  >
                    🔔 แจ้งเตือน
                  </button>
                )}
                <button
                  className="dropdown-item danger"
                  onClick={() => {
                    onLogout();
                    setShowDD(false);
                  }}
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="nav-user">
          <button className="btn btn-ghost btn-sm" onClick={() => setPage("login")}>
            เข้าสู่ระบบ
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setPage("register")}>
            ลงทะเบียน
          </button>
        </div>
      )}
    </nav>
  );
}