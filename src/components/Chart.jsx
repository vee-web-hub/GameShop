// src/components/Chart.jsx
// Simple bar chart for admin sales overview.

export default function Chart({ data, formatValue }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="admin-chart-shell">
      {data.map((item) => (
        <div key={`${item.year}-${item.month}`} className="admin-chart-row">
          <div className="admin-chart-label">{item.label}</div>
          <div className="admin-chart-bar-wrapper">
            <div className="admin-chart-bar" style={{ width: `${(item.value / max) * 100}%` }} />
            <div className="admin-chart-value">{formatValue ? formatValue(item.value) : item.value}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
