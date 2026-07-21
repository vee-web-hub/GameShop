// database/router/libraryRouter.js
// =====================================================================
// Router สำหรับจัดการคลังเกมของผู้ใช้ (Library)
// Endpoints:
//   GET /library              - ดูรายการเกมทั้งหมดในคลังของตนเอง
//   GET /library/:gameId      - ดูรายละเอียดเกมเดียวในคลัง พร้อม Game Key
//   GET /library/search?name= - ค้นหาเกมในคลังของตนเองจากชื่อเกม
//
// ทุก Query จะ JOIN ตาราง libraries, games, game_keys เพื่อแสดง
// รายละเอียดเกมพร้อม Game Key ที่ผู้ใช้ได้รับ
// ทุก Endpoint ต้อง Login (verifyToken) เนื่องจากคลังเกมผูกกับผู้ใช้แต่ละคน
// =====================================================================

import express from "express";
import pool from "../db.js";
import { verifyToken } from "../../AuthSystem/auth.js";

const router = express.Router();

const BASE_LIBRARY_SELECT = `
  SELECT
      l.library_id,
      l.game_id,
      g.title,
      g.description,
      g.developer,
      g.publisher,
      g.release_date,
      gn.genre_name,
      gk.key_id,
      gk.key_code,
      l.purchase_date
  FROM libraries l
  JOIN games g ON l.game_id = g.game_id
  JOIN genres gn ON g.genre_id = gn.genre_id
  JOIN game_keys gk ON l.key_id = gk.key_id
`;

// ---------------------------------------------------------------------
// GET /library - รายการเกมทั้งหมดในคลังของตนเอง
// ---------------------------------------------------------------------
router.get("/", verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;

    const sql =
      BASE_LIBRARY_SELECT + " WHERE l.user_id = ? ORDER BY l.purchase_date DESC ";
    const [library] = await pool.query(sql, [user_id]);

    return res.status(200).json({
      success: true,
      count: library.length,
      library,
    });
  } catch (err) {
    console.error("Get Library Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// GET /library/search?name= - ค้นหาเกมในคลังของตนเองจากชื่อเกม
// หมายเหตุ: ต้องประกาศ route นี้ก่อน /:gameId เพื่อไม่ให้ "search"
// ถูกตีความว่าเป็นค่า gameId
// ---------------------------------------------------------------------
router.get("/search", verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { name } = req.query;

    if (!name || name.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุคำค้นหาผ่าน query \"name\"",
      });
    }

    const sql =
      BASE_LIBRARY_SELECT +
      " WHERE l.user_id = ? AND g.title LIKE ? ORDER BY l.purchase_date DESC ";
    const [library] = await pool.query(sql, [user_id, `%${name.trim()}%`]);

    return res.status(200).json({
      success: true,
      count: library.length,
      library,
    });
  } catch (err) {
    console.error("Search Library Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

// ---------------------------------------------------------------------
// GET /library/:gameId - รายละเอียดเกมเดียวในคลัง พร้อม Game Key
// ---------------------------------------------------------------------
router.get("/:gameId", verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { gameId } = req.params;

    const sql = BASE_LIBRARY_SELECT + " WHERE l.user_id = ? AND l.game_id = ? ";
    const [library] = await pool.query(sql, [user_id, gameId]);

    if (library.length === 0) {
      return res.status(404).json({
        success: false,
        message: "ไม่พบเกมนี้ในคลังของคุณ",
      });
    }

    return res.status(200).json({
      success: true,
      game: library[0],
    });
  } catch (err) {
    console.error("Get Library Game Detail Error:", err);
    return res.status(500).json({
      success: false,
      message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง",
    });
  }
});

export default router;