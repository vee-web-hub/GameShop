// src/components/DashboardCard.jsx
// Reusable dashboard statistic card for admin summary metrics.

export default function DashboardCard({ icon, label, value }) {
  return (
    <div className="admin-card admin-stat-card">
      <div className="admin-stat-icon">{icon}</div>
      <div>
        <div className="admin-stat-label">{label}</div>
        <div className="admin-stat-value">{value}</div>
      </div>
    </div>
  );
}
