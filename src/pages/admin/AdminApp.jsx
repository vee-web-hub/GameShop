// src/pages/admin/AdminApp.jsx
//
// Entry point for the whole Admin side. Wire this into App.jsx, e.g.:
//
//   import AdminApp from "./pages/admin/AdminApp";
//   ...
//   {page === "admin" && <AdminApp onExit={() => setPage("home")} />}
//
// It manages its own login gate and internal sidebar navigation, so the
// rest of the app only needs to know about a single "admin" page.

import { useState } from "react";
import "../../styles/admin.css";
import AdminSidebar from "../../components/AdminSidebar";
import AdminLogin from "./AdminLogin";
import Dashboard from "./Dashboard";
import ManageGames from "./ManageGames";
import Orders from "./Orders";
import PaymentVerify from "./PaymentVerify";
import GameKeys from "./GameKeys";
import Reviews from "./Reviews";
import Users from "./Users";
import AdminNotifications from "./AdminNotifications";
import { getAdminSession, adminLogout } from "../../admin/adminAuthStore.js";

const PAGES = {
  dashboard: Dashboard,
  games: ManageGames,
  orders: Orders,
  payments: PaymentVerify,
  keys: GameKeys,
  reviews: Reviews,
  users: Users,
  notifications: AdminNotifications
};

export default function AdminApp({ onExit, onLogin }) {
  const [session, setSession] = useState(getAdminSession());
  const [tab, setTab] = useState("dashboard");

  if (!session) {
    return (
      <AdminLogin
        onSuccess={(user) => {
          setSession(getAdminSession());
          if (typeof onLogin === "function") {
            onLogin(user);
          }
        }}
        onExit={onExit}
      />
    );
  }

  const ActivePage = PAGES[tab] || Dashboard;

  return (
    <div className="admin-shell">
      <AdminSidebar
        current={tab}
        onNavigate={setTab}
        onLogout={() => {
          adminLogout();
          setSession(null);
        }}
      />
      <div className="admin-main">
        <ActivePage />
      </div>
    </div>
  );
}
