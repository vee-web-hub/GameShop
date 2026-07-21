// database/router/couponRouter.js
// =====================================================================
// ระบบ Lucky Coupon แบบมี Tier (N/R/SR/SSR/UR) + Pity + Super Spin
// ย้ายตรรกะการสุ่มทั้งหมดมาไว้ฝั่ง backend (ของเดิมอยู่ฝั่ง client ใน
// src/user/couponStore.js — เก็บไว้เป็นต้นแบบ ไม่ import ใช้แล้ว)
//
// กติกา:
//   - สุ่มได้วันละ 1 ครั้ง/ผู้ใช้ โดย "วัน" นับตามปฏิทินเวลาไทย (Asia/Bangkok)
//     รีเซ็ตทุกเที่ยงคืนของแต่ละคน (เช็คจาก user_coupon_stats.last_daily_roll
//     เทียบวันที่แบบ Bangkok Date เท่านั้น ไม่ใช่ rolling 24 ชม.)
//   - Tier ปกติ: N 70% / R 20% / SR 8% / SSR 1.9% / UR 0.1%
//   - Pity: ถ้าไม่ได้ SSR/UR ติดต่อกัน 7 วัน โอกาส SSR/UR จะเพิ่มขึ้น
//   - Super Spin: ทุกๆ 7 ครั้งที่สุ่ม (ไม่นับ N) จะได้ "Super Spin"
//     ที่การันตีว่าไม่มีทางออกเกลือ (ตัด N ออกจาก pool)
//   - คูปองมีอายุ 7 วัน, การ "ใช้งานจริง" (is_used=TRUE) เกิดที่
//     POST /checkout ใน orderRouter.js เหมือนเดิม
// =====================================================================

import express from "express";
import crypto from "crypto";
import pool from "../db.js";
import { verifyToken } from "../../AuthSystem/auth.js";

const router = express.Router();

const COUPON_EXPIRE_DAYS = 7;
const PITY_THRESHOLD_DAYS = 7;
const SUPER_SPIN_THRESHOLD = 7;

// เปอร์เซ็นต์ส่วนลดต่อ tier (ยึดตามต้นแบบ src/user/couponStore.js)
const TIER_INFO = {
  N: { percent: 0, name: "เกลือ" },
  R: { percent: 5, name: "Rare Coupon" },
  SR: { percent: 10, name: "Super Rare" },
  SSR: { percent: 20, name: "Legendary" },
  UR: { percent: 30, name: "Mythic" },
};

const WEIGHTS_NORMAL = { N: 70, R: 20, SR: 8, SSR: 1.9, UR: 0.1 };
const WEIGHTS_PITY = { N: 66, R: 20, SR: 8, SSR: 5, UR: 1 };
const WEIGHTS_SUPER = { N: 0, R: 55, SR: 35, SSR: 9, UR: 1 };

function weightedPick(weightsObj) {
  const entries = Object.entries(weightsObj);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  const r = Math.random() * total;
  let acc = 0;
  for (const [key, w] of entries) {
    acc += w;
    if (r <= acc) return key;
  }
  return entries[entries.length - 1][0];
}

function percentToTier(percent) {
  const entry = Object.entries(TIER_INFO).find(([, v]) => v.percent === percent);
  return entry ? { tier: entry[0], tierName: entry[1].name } : { tier: "R", tierName: "Rare Coupon" };
}

function generateCouponCode(tier, discount_percent) {
  const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `${tier}${discount_percent}-${randomPart}`;
}

// ---------------------------------------------------------------------
// Helper: แปลงวันที่ใดๆ ให้เป็น "รหัสวันตามปฏิทินเวลาไทย" รูปแบบ YYYY-MM-DD
// ใช้เทียบว่า 2 เวลาอยู่ "วันเดียวกัน" ตามเขตเวลา Asia/Bangkok หรือไม่
// (แก้บั๊กเดิมที่เช็คแบบ rolling 24 ชม. ซึ่งไม่ตรงกับข้อความ UI ที่บอกว่า
// "รีทุกเที่ยงคืน" — ตอนนี้ยึดวันตามปฏิทินไทยจริงๆ ทั้ง backend/frontend)
// ---------------------------------------------------------------------
function getBangkokDateKey(date) {
  const d = new Date(
    new Date(date).toLocaleString("en-US", {
      timeZone: "Asia/Bangkok",
    })
  );

  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${y}-${m}-${day}`;
}

// ---------------------------------------------------------------------
// Helper: ดึง (หรือสร้าง) แถวสถานะการสุ่มของ user แบบล็อคแถวไว้ในทรานแซกชัน
// ---------------------------------------------------------------------
async function getOrCreateStats(connection, user_id) {
  const [rows] = await connection.query(
    "SELECT * FROM user_coupon_stats WHERE user_id = ? FOR UPDATE",
    [user_id]
  );
  if (rows.length > 0) return rows[0];

  await connection.query(
    "INSERT INTO user_coupon_stats (user_id, spins_since_super, days_since_ssrur, last_daily_roll) VALUES (?, 0, 0, NULL)",
    [user_id]
  );
  return { user_id, spins_since_super: 0, days_since_ssrur: 0, last_daily_roll: null };
}

// ---------------------------------------------------------------------
// GET /coupon/meta - สถานะการสุ่มของผู้ใช้ (ใช้โชว์ตัวนับถอยหลัง / Super Spin)
// ---------------------------------------------------------------------
router.get("/meta", verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT spins_since_super, days_since_ssrur, last_daily_roll FROM user_coupon_stats WHERE user_id = ?",
      [req.user.user_id]
    );
    const meta = rows[0] || { spins_since_super: 0, days_since_ssrur: 0, last_daily_roll: null };
    return res.status(200).json({ success: true, meta });
  } catch (err) {
    console.error("Get Coupon Meta Error:", err);
    return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง" });
  }
});

// ---------------------------------------------------------------------
// POST /coupon/random - สุ่มรับคูปองส่วนลดประจำวัน (มี tier/pity/super spin)
// ---------------------------------------------------------------------
router.post("/random", verifyToken, async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const user_id = req.user.user_id;
    await connection.beginTransaction();

    const stats = await getOrCreateStats(connection, user_id);

    // ต้องคำนวณ useSuper/usePity จาก stats ก่อน ถึงจะเอาไปใช้เช็ค cooldown ได้
    // (ของเดิมอ้างถึง useSuper ก่อนที่จะประกาศตัวแปรด้วย const ทำให้เกิด
    // ReferenceError: Cannot access 'useSuper' before initialization ทุกครั้งที่กดสุ่ม)
    const useSuper = (stats.spins_since_super || 0) >= SUPER_SPIN_THRESHOLD;
    const usePity = (stats.days_since_ssrur || 0) >= PITY_THRESHOLD_DAYS;

    // Super Spin ไม่ติด cooldown เที่ยงคืน — ถ้าครบ 7 สปินสามารถกดได้ทันที
    // (ตามสถานการณ์ Day 8 22:00 ที่ยังไม่ถึงเที่ยงคืนแต่กด Super Spin ได้)
    if (!useSuper && stats.last_daily_roll) {
      const lastRollDay = getBangkokDateKey(stats.last_daily_roll);
      const todayDay = getBangkokDateKey(new Date());

      if (lastRollDay === todayDay) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "คุณสุ่มไปแล้ววันนี้ กรุณารอถึงเที่ยงคืนเพื่อสุ่มใหม่",
          meta: {
            last_daily_roll: stats.last_daily_roll,
          },
        });
      }
    }

    const weights = useSuper ? WEIGHTS_SUPER : usePity ? WEIGHTS_PITY : WEIGHTS_NORMAL;
    const tier = weightedPick(weights);
    const tierInfo = TIER_INFO[tier];

    let couponPayload = null;

    if (tier !== "N") {
      const discount_percent = tierInfo.percent;

      let [existingCoupons] = await connection.query(
        "SELECT coupon_id FROM coupons WHERE discount_percent = ? AND status = 'Active' LIMIT 1 FOR UPDATE",
        [discount_percent]
      );
      let coupon_id;
      if (existingCoupons.length > 0) {
        coupon_id = existingCoupons[0].coupon_id;
      } else {
        const [newCoupon] = await connection.query(
          "INSERT INTO coupons (discount_percent, status) VALUES (?, 'Active')",
          [discount_percent]
        );
        coupon_id = newCoupon.insertId;
      }

      let coupon_code;
      let insertResult;
      let attempts = 0;
      while (attempts < 5) {
        coupon_code = generateCouponCode(tier, discount_percent);
        try {
          [insertResult] = await connection.query(
            `INSERT INTO user_coupons (user_id, coupon_id, coupon_code, is_used, received_at, expire_at)
             VALUES (?, ?, ?, FALSE, NOW(), DATE_ADD(NOW(), INTERVAL ? DAY))`,
            [user_id, coupon_id, coupon_code, COUPON_EXPIRE_DAYS]
          );
          break;
        } catch (insertErr) {
          if (insertErr.code === "ER_DUP_ENTRY") {
            attempts += 1;
            continue;
          }
          throw insertErr;
        }
      }

      if (!insertResult) {
        await connection.rollback();
        return res.status(500).json({ success: false, message: "ไม่สามารถสร้างรหัสคูปองได้ กรุณาลองใหม่อีกครั้ง" });
      }

      couponPayload = {
        user_coupon_id: insertResult.insertId,
        coupon_code,
        discount_percent,
        expire_in_days: COUPON_EXPIRE_DAYS,
      };

      await connection.query(
        `INSERT INTO notifications (user_id, title, message) VALUES (?, 'ได้รับคูปองส่วนลด!', ?)`,
        [user_id, `คุณสุ่มได้ ${tierInfo.name} ส่วนลด ${discount_percent}% รหัส ${coupon_code} (หมดอายุใน ${COUPON_EXPIRE_DAYS} วัน)`]
      );
    }

    // อัปเดตสถานะการสุ่ม
    const newDaysSinceSSRUR = tier === "SSR" || tier === "UR" ? 0 : (stats.days_since_ssrur || 0) + 1;
    const newSpinsSinceSuper = useSuper ? 0 : (stats.spins_since_super || 0) + 1;

     const newLastDailyRoll = useSuper ? stats.last_daily_roll : new Date();

     await connection.query(
      `
      UPDATE user_coupon_stats
      SET 
       spins_since_super = ?,
       days_since_ssrur = ?,
       last_daily_roll = ?
      WHERE user_id = ?
      `,
      [
       newSpinsSinceSuper,
       newDaysSinceSSRUR,
       newLastDailyRoll,
       user_id
      ]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      isCoupon: tier !== "N",
      tier,
      tierName: tierInfo.name,
      usedSuper: useSuper,
      usedPity: usePity,
      spinsSinceSuper: newSpinsSinceSuper,
      daysSinceSSRUR: newDaysSinceSSRUR,
      lastDailyRoll: newLastDailyRoll,
      coupon: couponPayload,
      message: tier === "N" ? "😅 เกลือ — ไว้สุ่มใหม่พรุ่งนี้นะ" : `🎉 ได้ ${tierInfo.name} ส่วนลด ${tierInfo.percent}%`,
    });
  } catch (err) {
    await connection.rollback();
    console.error("Random Coupon Error:", err);
    return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง" });
  } finally {
    connection.release();
  }
});

// ---------------------------------------------------------------------
// GET /coupon - ดูรายการคูปองของตนเอง (แนบ tier/tierName ให้ UI ใช้ต่อ)
// ---------------------------------------------------------------------
router.get("/", verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { status } = req.query;

    let sql = `
      SELECT
          uc.user_coupon_id, uc.coupon_code, uc.is_used, uc.received_at, uc.expire_at,
          c.coupon_id, c.discount_percent, c.status AS coupon_status
      FROM user_coupons uc
      JOIN coupons c ON uc.coupon_id = c.coupon_id
      WHERE uc.user_id = ?
    `;
    const params = [user_id];

    if (status === "used") sql += " AND uc.is_used = TRUE ";
    else if (status === "active") sql += " AND uc.is_used = FALSE AND (uc.expire_at IS NULL OR uc.expire_at >= NOW()) ";
    else if (status === "expired") sql += " AND uc.is_used = FALSE AND uc.expire_at IS NOT NULL AND uc.expire_at < NOW() ";

    sql += " ORDER BY uc.received_at DESC ";

    const [coupons] = await pool.query(sql, params);
    const withTier = coupons.map((c) => ({ ...c, ...percentToTier(c.discount_percent) }));

    return res.status(200).json({ success: true, count: withTier.length, coupons: withTier });
  } catch (err) {
    console.error("Get Coupons Error:", err);
    return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง" });
  }
});

// ---------------------------------------------------------------------
// POST /coupon/use - ตรวจสอบว่าคูปองสามารถใช้งานได้หรือไม่ (ไม่เปลี่ยน)
// ---------------------------------------------------------------------
router.post("/use", verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { coupon_code } = req.body;

    if (!coupon_code) {
      return res.status(400).json({ success: false, message: "กรุณาระบุ coupon_code" });
    }

    const [rows] = await pool.query(
      `SELECT uc.user_coupon_id, uc.is_used, uc.expire_at,
              c.coupon_id, c.discount_percent, c.status
       FROM user_coupons uc
       JOIN coupons c ON uc.coupon_id = c.coupon_id
       WHERE uc.user_id = ? AND uc.coupon_code = ?
       LIMIT 1`,
      [user_id, coupon_code]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "ไม่พบคูปองนี้ในระบบของคุณ" });
    }

    const coupon = rows[0];
    if (coupon.is_used) return res.status(400).json({ success: false, message: "คูปองนี้ถูกใช้งานไปแล้ว" });
    if (coupon.status !== "Active") return res.status(400).json({ success: false, message: "คูปองนี้ไม่สามารถใช้งานได้" });
    if (coupon.expire_at && new Date(coupon.expire_at) < new Date()) {
      return res.status(400).json({ success: false, message: "คูปองนี้หมดอายุแล้ว" });
    }

    return res.status(200).json({
      success: true,
      message: "คูปองนี้สามารถใช้งานได้ กรุณานำรหัสคูปองไปกรอกตอน Checkout",
      coupon: { coupon_code, discount_percent: coupon.discount_percent, expire_at: coupon.expire_at },
    });
  } catch (err) {
    console.error("Use Coupon Error:", err);
    return res.status(500).json({ success: false, message: "เกิดข้อผิดพลาดในระบบ กรุณาลองใหม่อีกครั้ง" });
  }
});

export default router;