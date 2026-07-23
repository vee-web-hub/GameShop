import { useState, useEffect, useMemo } from "react";
import authService from "../../../AuthSystem/authService.js";
import DashboardCard from "../../components/DashboardCard";
import Chart from "../../components/Chart";
import DataTable from "../../components/DataTable";
import StatusBadge from "../../components/StatusBadge";

const MONTH_LABELS = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

// แปลงสถานะ Order เป็นกลุ่มสีของ StatusBadge
function getOrderStatusVariant(status) {
  switch (status) {
    case "Paid":
    case "Completed":
      return "success";

    case "Waiting Payment":
    case "Pending":
      return "warning";

    case "Rejected":
      return "danger";

    default:
      return "muted";
  }
}

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setError(null);

      try {
        const [dashboardData, ordersData] = await Promise.all([
          authService.request("/admin/dashboard"),
          authService.request("/admin/orders"),
        ]);

        setDashboard(dashboardData.dashboard || null);

        setOrders(
          (ordersData.orders || []).map((o) => ({
            id: o.order_id,
            userEmail: o.username || o.email || "-",
            total: Number(o.final_price ?? o.total_price ?? 0),
            status: o.status || "Unknown",
            createdAt: o.created_at,
          }))
        );
      } catch (err) {
        console.error("Admin dashboard load failed", err);
        setError(err.message || "ไม่สามารถโหลดข้อมูลได้");
      } finally {
        setLoading(false);
      }
    }

    void loadDashboard();
  }, []);

  const paidOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          String(o.status).toLowerCase() === "paid" ||
          String(o.status).toLowerCase() === "completed"
      ),
    [orders]
  );

  const revenue =
    dashboard?.total_revenue ??
    paidOrders.reduce((sum, o) => sum + o.total, 0);

  const salesByMonth = useMemo(() => {
    const now = new Date();
    const months = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);

      months.push({
        year: d.getFullYear(),
        month: d.getMonth(),
        label: MONTH_LABELS[d.getMonth()],
        value: 0,
      });
    }

    paidOrders.forEach((o) => {
      const d = new Date(o.createdAt);

      const slot = months.find(
        (m) =>
          m.year === d.getFullYear() &&
          m.month === d.getMonth()
      );

      if (slot) {
        slot.value += o.total;
      }
    });

    return months;
  }, [paidOrders]);

  const recentOrders = orders.slice(0, 5);

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <div className="admin-page-title">Dashboard</div>
          <div className="admin-page-sub">
            ภาพรวมธุรกิจ GameVerse
          </div>
        </div>
      </div>

      {error && (
        <div
          className="admin-error-message"
          style={{
            marginBottom: 16,
            color: "var(--danger, #ff6b6b)",
          }}
        >
          {error}
        </div>
      )}

      <div className="admin-cards">
        <DashboardCard
          icon="👥"
          label="Total Users"
          value={(dashboard?.total_users ?? 0).toLocaleString()}
        />

        <DashboardCard
          icon="🎮"
          label="Total Games"
          value={(dashboard?.total_games ?? 0).toLocaleString()} 
        />

        <DashboardCard
          icon="🧾"
          label="Total Orders"
          value={(dashboard?.total_orders ?? orders.length).toLocaleString()}
        />

        <DashboardCard
          icon="💰"
          label="Revenue"
          value={`฿${(Number(revenue) || 0).toLocaleString()}`}
        />
      </div>

      <div className="admin-panel">
        <div className="admin-panel-title">
          Sales Overview
        </div>

        <Chart
          data={salesByMonth}
          formatValue={(v) => `฿${v.toLocaleString()}`}
        />
      </div>

      <div className="admin-panel">
        <div className="admin-panel-title">
          Recent Orders
        </div>

        <DataTable
          rowKey={(o) => o.id}
          emptyText={
            loading
              ? "กำลังโหลดข้อมูล..."
              : "ยังไม่มีคำสั่งซื้อ"
          }
          rows={recentOrders}
          columns={[
            {
              key: "id",
              label: "Order ID",
              render: (o) => `#${String(o.id).slice(-6)}`,
            },

            {
              key: "userEmail",
              label: "User",
            },

            {
              key: "total",
              label: "Amount",
              render: (o) =>
                `฿${o.total.toLocaleString()}`,
            },

           {
  key: "status",
  label: "Status",
  render: (o) => (
    <StatusBadge
      tone={getOrderStatusVariant(o.status)}
      label={o.status}
    />
  ),
},
          ]}
        />
      </div>
    </div>
  );
}
