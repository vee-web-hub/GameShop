// database/router/wishlistRouter.js
// =====================================================================
// Router สำหรับจัดการ Wishlist ของสมาชิก
// Endpoints (ทุก Endpoint ต้อง Login เป็น Member):
//   GET    /wishlist            - ดูรายการ Wishlist ของตนเอง
//   POST   /wishlist             - เพิ่มเกมเข้า Wishlist
//   DELETE /wishlist/:gameId     - ลบเกมออกจาก Wishlist
// =====================================================================

import express from "express";
import pool from "../db.js";
import { verifyToken } from "../../AuthSystem/auth.js";

const router = express.Router();

router.use(verifyToken);

router.get("/", async (req, res) => {
  try {
    const { user_id } = req.user;

    const [items] = await pool.query(
      `SELECT
          w.wishlist_id,
          w.created_at AS added_at,
          g.game_id,
          g.title,
          g.price,
          g.stock_status,
          gn.genre_name,
          ROUND(COALESCE(AVG(r.rating), 0), 2) AS average_rating
       FROM wishlist w
       JOIN games g ON w.game_id = g.game_id
       JOIN genres gn ON g.genre_id = gn.genre_id
       LEFT JOIN reviews r ON r.game_id = g.game_id
       WHERE w.user_id = ?
       GROUP BY w.wishlist_id
       ORDER BY w.created_at DESC`,
      [user_id]
    );

    return res.status(200).json({
      success: true,
      count: items.length,
      wishlist: items,
    });
  } catch (err) {
    console.error("Get Wishlist Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

router.post("/", async (req, res) => {
  try {
    const { user_id } = req.user;
    const { game_id } = req.body;

    if (!game_id) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุ game_id",
      });
    }

    const [gameRows] = await pool.query(
      "SELECT game_id FROM games WHERE game_id = ? LIMIT 1",
      [game_id]
    );
    if (gameRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบเกมนี้ในระบบ",
      });
    }

    const [existing] = await pool.query(
      "SELECT wishlist_id FROM wishlist WHERE user_id = ? AND game_id = ? LIMIT 1",
      [user_id, game_id]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "เกมนี้อยู่ใน Wishlist ของคุณอยู่แล้ว",
      });
    }

    const [result] = await pool.query(
      "INSERT INTO wishlist (user_id, game_id) VALUES (?, ?)",
      [user_id, game_id]
    );

    return res.status(201).json({
      success: true,
      message: "เพิ่มเกมเข้า Wishlist สำเร็จ",
      wishlist_id: result.insertId,
    });
  } catch (err) {
    console.error("Add Wishlist Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

router.delete("/:gameId", async (req, res) => {
  try {
    const { user_id } = req.user;
    const { gameId } = req.params;

    const [result] = await pool.query(
      "DELETE FROM wishlist WHERE user_id = ? AND game_id = ?",
      [user_id, gameId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบเกมนี้ใน Wishlist ของคุณ",
      });
    }

    return res.status(200).json({
      success: true,
      message: "ลบเกมออกจาก Wishlist สำเร็จ",
    });
  } catch (err) {
    console.error("Remove Wishlist Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

export default router;