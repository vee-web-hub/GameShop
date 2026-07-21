// database/router/notifyHelpers.js
// Helper สำหรับยิง notification ไปหา admin ทุกคนพร้อมกัน
// ใช้จากที่ไหนก็ได้ในฝั่ง backend เช่น ตอน checkout, อัปโหลดสลิป, รีวิวเกม ฯลฯ
import pool from "../db.js";

/**
 * ส่ง notification ให้ admin ทุกคนในระบบ (role = 'admin')
 * @param {{ title: string, message: string }} params
 */
export async function notifyAdmins({ title, message }) {
  try {
    const [admins] = await pool.query(
      `SELECT user_id FROM users WHERE role = 'admin'`
    );

    if (!admins.length) return;

    const values = admins.map((a) => [a.user_id, title, message]);

    await pool.query(
      `INSERT INTO notifications (user_id, title, message) VALUES ?`,
      [values]
    );
  } catch (err) {
    // ไม่โยน error ต่อ เพราะการแจ้งเตือนพังไม่ควรทำให้ order/review หลักพังตาม
    console.error("notifyAdmins failed:", err);
  }
}

/**
 * ส่ง notification ให้ user คนเดียว (เผื่อใช้แทนการยิง POST /api/notifications ตรง ๆ)
 * @param {{ userId: number, title: string, message: string }} params
 */
export async function notifyUser({ userId, title, message }) {
  try {
    await pool.query(
      `INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)`,
      [userId, title, message]
    );
  } catch (err) {
    console.error("notifyUser failed:", err);
  }
}