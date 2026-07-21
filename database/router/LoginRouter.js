console.log("NEW LOGIN ROUTER LOADED");
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../db.js";
import { verifyToken } from "../../AuthSystem/auth.js";
import { notifyAdmins } from "./notifyHelpers.js";

const router = express.Router();

// ============================
// LOGIN
// ============================

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password required",
      });
    }

    const [rows] = await pool.execute(
      "SELECT * FROM users WHERE email=?",
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    const token = jwt.sign(
      {
        user_id: user.user_id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES || "1d",
      }
    );

    res.json({
      token,
      user: {
        id: user.user_id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch(err){

    console.error("LOGIN ERROR FULL:",err);

    res.status(500).json({
        message:err.message
    });

}
});

// ============================
// PROFILE UPDATE
// ============================

router.put("/profile", verifyToken, async (req, res) => {
  try {
    const { username, currentPassword, newPassword } = req.body;
    const userId = req.user?.user_id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!username && !newPassword) {
      return res.status(400).json({ message: "No data to update" });
    }

    const [rows] = await pool.execute(
      "SELECT * FROM users WHERE user_id = ?",
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = rows[0];
    let hashedPassword = user.password;

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password is required" });
      }

      const passwordMatch = await bcrypt.compare(currentPassword, user.password);
      if (!passwordMatch) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }

      hashedPassword = await bcrypt.hash(newPassword, 10);
    }

    await pool.execute(
      `UPDATE users SET username = ?, password = ? WHERE user_id = ?`,
      [username || user.username, hashedPassword, userId]
    );

    res.json({
      message: "Profile updated successfully",
      user: {
        id: userId,
        username: username || user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("PROFILE UPDATE ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

// ============================
// REGISTER
// ============================

router.post("/register", async (req, res) => {
  console.log("REGISTER DATA:", req.body);

  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        message: "Missing fields",
      });
    }

    const [exists] = await pool.execute(
      "SELECT user_id FROM users WHERE email=?",
      [email]
    );

    if (exists.length) {
      return res.status(409).json({
        message: "Email already exists",
      });
    }

    const hash = await bcrypt.hash(password, 10);

    const [result] = await pool.execute(
      `
      INSERT INTO users
      (username,email,password)
      VALUES(?,?,?)
      `,
      [username, email, hash]
    );

    const newUserId = result.insertId;

    await pool.execute(
      `INSERT INTO notifications (user_id, title, message)
       VALUES (?, ?, ?)`,
      [
        newUserId,
        "ยินดีต้อนรับสู่ GameVerse",
        `สวัสดี ${username} ขอบคุณที่เข้ามาเป็นส่วนหนึ่งของ GameVerse คุณสามารถดู Wishlist, รีวิวเกม และติดตามสถานะการแจ้งเตือนได้ทันที`,
      ]
    );

    // แจ้งเตือน Admin ทุกคนว่ามีสมาชิกใหม่สมัคร
    await notifyAdmins({
      title: "มีผู้ใช้ใหม่สมัครสมาชิก",
      message: `${username} (${email}) เพิ่งสมัครสมาชิกใหม่`,
    });

    res.status(201).json({
      message: "Register success",
      user: {
        id: newUserId,
        username,
        email,
      },
    });
  } catch(err){

 console.error(err);

 res.status(500).json({
   message:err.message
 });

}
});

export default router;