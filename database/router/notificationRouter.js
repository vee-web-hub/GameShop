//database/router/notificationRouter.js
import express from "express";
import pool from "../db.js";
import { verifyToken } from "../../AuthSystem/auth.js";

const router = express.Router();

router.use(verifyToken);

// GET /api/notifications
router.get("/", async (req, res) => {
  try {
    const { user_id } = req.user;

    const [rows] = await pool.query(
      `SELECT notification_id, user_id, title, message, is_read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC, notification_id DESC`,
      [user_id]
    );

    return res.status(200).json({
      success: true,
      count: rows.length,
      notifications: rows,
    });
  } catch (err) {
    console.error("Get Notifications Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// GET /api/notifications/unread-count
router.get("/unread-count", async (req, res) => {
  try {
    const { user_id } = req.user;

    const [rows] = await pool.query(
  `
  SELECT COUNT(*) AS unread_count
  FROM notifications
  WHERE user_id = ?
  AND (is_read = FALSE OR is_read IS NULL)
  `,
  [user_id]
);

    return res.status(200).json({
      success: true,
      unread_count: rows[0]?.unread_count || 0,
    });
  } catch (err) {
    console.error("Get Unread Notification Count Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// POST /api/notifications
// body: { target_user_id?, title, message }
router.post("/", async (req, res) => {
  try {
    const { user_id, role } = req.user;
    const { target_user_id, title, message } = req.body;

    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุ title และ message",
      });
    }

    const recipientId = target_user_id ?? user_id;

    if (recipientId !== user_id && role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "คุณไม่มีสิทธิ์สร้าง notification สำหรับผู้ใช้อื่น",
      });
    }

    const [result] = await pool.query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES (?, ?, ?)`,
      [recipientId, title, message]
    );

    return res.status(201).json({
      success: true,
      message: "สร้าง notification สำเร็จ",
      notification_id: result.insertId,
    });
  } catch (err) {
    console.error("Create Notification Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// PATCH /api/notifications/:id/read
router.patch("/:id/read", async (req, res) => {
  try {
    const { user_id } = req.user;
    const { id } = req.params;

    const [result] = await pool.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE notification_id = ? AND user_id = ?`,
      [id, user_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบ notification นี้",
      });
    }

    return res.status(200).json({
      success: true,
      message: "อ่าน notification แล้ว",
    });
  } catch (err) {
    console.error("Mark Notification As Read Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// PATCH /api/notifications/read-all
router.patch("/read-all", async (req, res) => {
  try {
    const { user_id } = req.user;

    await pool.query(
      `UPDATE notifications
       SET is_read = TRUE
       WHERE user_id = ? AND is_read = FALSE`,
      [user_id]
    );

    return res.status(200).json({
      success: true,
      message: "mark all notifications as read",
    });
  } catch (err) {
    console.error("Mark All Notifications As Read Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// DELETE /api/notifications/:id
router.delete("/:id", async (req, res) => {
  try {
    const { user_id } = req.user;
    const { id } = req.params;

    const [result] = await pool.query(
      `DELETE FROM notifications
       WHERE notification_id = ? AND user_id = ?`,
      [id, user_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบ notification นี้",
      });
    }

    return res.status(200).json({
      success: true,
      message: "ลบ notification สำเร็จ",
    });
  } catch (err) {
    console.error("Delete Notification Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

export default router;
