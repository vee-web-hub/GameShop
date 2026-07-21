// database/utils/gameKey.js
// =====================================================================
// Helper กลางสำหรับ Generate Game Key Code
// ใช้ร่วมกันทั้ง paymentRouter (Generate ตอน Approve) และ adminRouter
// (Generate ตอน Admin เพิ่ม Key ให้ User โดยตรง)
// =====================================================================

export function generateKeyCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 15; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${result.slice(0, 5)}-${result.slice(5, 10)}-${result.slice(10, 15)}`;
}

// Generate Key พร้อมเช็คว่าไม่ซ้ำกับที่มีอยู่ในฐานข้อมูล (ใช้ภายใน Transaction)
export async function generateUniqueKeyCode(connection) {
  let key;
  let exists = true;

  while (exists) {
    key = generateKeyCode();
    const [rows] = await connection.query(
      "SELECT key_id FROM game_keys WHERE key_code = ? LIMIT 1",
      [key]
    );
    exists = rows.length > 0;
  }

  return key;
}