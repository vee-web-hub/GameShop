// src/components/StatusBadge.jsx
const PRESETS = {
  paid: { text: "ชำระเงินแล้ว", tone: "success" },
  pending: { text: "รอตรวจสอบ", tone: "warning" },
  rejected: { text: "ถูกปฏิเสธ", tone: "danger" },
  active: { text: "ใช้งานได้", tone: "success" },
  inactive: { text: "ปิดการขาย", tone: "muted" },
  available: { text: "ว่าง", tone: "success" },
  sold: { text: "ขายแล้ว", tone: "muted" },
  blocked: { text: "ถูกระงับ", tone: "danger" },
};

// แปลงสถานะ Order เป็นกลุ่มสีของ StatusBadge
// (แยกจาก PRESETS เพราะค่า status ของ order เป็น string ตัวพิมพ์ใหญ่/เว้นวรรค
// เช่น "Waiting Payment" ไม่ตรงกับ key แบบ lowercase ด้านบน)
export function getOrderStatusVariant(status) {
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

// แยกสี role: member สีนึง, admin อีกสีนึง
export function getRoleVariant(role) {
  return role === "admin" ? "warning" : "success";
}

export default function StatusBadge({ status, label, tone }) {
  const preset = PRESETS[status] || {};
  const finalTone = tone || preset.tone || "muted";
  const finalLabel = label || preset.text || status;

  return (
    <span className={`admin-badge ${finalTone}`}>
      <span className="admin-badge-dot" />
      {finalLabel}
    </span>
  );
}