# 🎮 GameVerse - Digital Game Marketplace

## 📌 Overview

GameVerse คือเว็บไซต์จำลองระบบร้านขายเกมดิจิทัล (Digital Game Marketplace)  
ที่ผู้ใช้งานสามารถค้นหา ซื้อเกม ชำระเงิน รับ Game Key และจัดการคลังเกมของตนเองผ่านระบบออนไลน์

ระบบถูกออกแบบให้มีรูปแบบคล้ายแพลตฟอร์มจำหน่ายเกมจริง เช่น Steam โดยครอบคลุมกระบวนการตั้งแต่การเลือกซื้อเกม การตรวจสอบการชำระเงิน การรับ Game Key ไปจนถึงระบบแนะนำเกมและฟีเจอร์เสริมสำหรับผู้ใช้งาน

---

# 🐳 Docker Services

รันโปรเจกต์ด้วย Docker Compose

```bash
docker compose up -d
```

หลังจากรันระบบ สามารถเข้าถึง Service ได้ดังนี้
| Service    | Container            | Port | Access                                         |
| ---------- | -------------------- | ---- | ---------------------------------------------- |
| MySQL      | gameverse_mysql      | 3306 | localhost:3306                                 |
| phpMyAdmin | gameverse_phpmyadmin | 8181 | [http://localhost:8181](http://localhost:8181) |

phpMyAdmin ใช้สำหรับจัดการฐานข้อมูล MySQL ของระบบ
---
# 👥 User Roles

## 🟡 Guest (ผู้เยี่ยมชม)
###  สามารถ
- ดูรายการเกม
- ดูรายละเอียดเกม
- ค้นหาเกม
- ทำ Game Recommendation Quiz
- สมัครสมาชิก
- เข้าสู่ระบบ
---
## 🟢 Member (สมาชิก)
###  Account
- Register / Login / Logout
- เปลี่ยนรหัสผ่าน
- จัดการบัญชีผู้ใช้
---
### Store
- ดูรายการเกม
- ค้นหาและกรองเกม
- เพิ่มเกมลง Cart
- Checkout
- ชำระเงินผ่าน QR Code
---
### Payment & Order
- Upload Slip
- ดูสถานะคำสั่งซื้อ
- ดู Order History
- ตัวอย่างสถานะ Order
- Waiting Payment
- Waiting Verification
- Paid
- Rejected
- Completed
---
### Library
- ดูเกมที่ซื้อแล้ว
- ดู Game Key
- ค้นหาเกมในคลัง
- Community
- เพิ่ม Wishlist
- รีวิวเกมที่ซื้อแล้ว
- ให้คะแนนเกม 1-5 ดาว
- Coupon Wallet
- สุ่มคูปองส่วนลด
- เก็บคูปองไว้ใน Wallet
- ใช้คูปองตอน Checkout
---
## 🔴 Admin (ผู้ดูแลระบบ)
### Dashboard
- ดูจำนวนผู้ใช้
- ดูจำนวนเกม
- ดูจำนวน Order
- ดูรายได้
- ดูRecent Orders
---
### Game Management
- เพิ่มเกม
- แก้ไขเกม
- ลบเกม
---
### Order Management
- ตรวจสอบ Order
- ดูสถานะคำสั่งซื้อ
---
### Payment Verification
- ตรวจสอบ Slip
- Approve Payment
- Reject Payment
---
### User Management
- ดูสมาชิก
- จัดการข้อมูล User
---
### Review Management
- ดู Review ทั้งหมด
- ลบ Review
---
### Notification
- แจ้งเตือนสมาชิกใหม่
- แจ้งเตือน Order ใหม่
- แจ้งเตือน Slip รอตรวจสอบ
---
### Game Key Management (Bonus)
- ตรวจสอบ Game Key
- ดู Key ที่ถูกใช้แล้วและยังไม่ได้ใช้
  #### -Game Key จะถูก Generate อัตโนมัติหลังจาก Admin อนุมัติการชำระเงิน
---
## 🚀 Core Features
### 🔐 1. Authentication System
- Register
- Login
- Logout
- JWT Authentication
- Role-based Access Control
- ตรวจสอบ Email ซ้ำ
- Password Encryption
---
### 🎮 2. Game Catalog
ระบบแสดงข้อมูลเกม เช่น
- ชื่อเกม
- รูปเกม
- ราคา
- หมวดหมู่
- รายละเอียดเกม
- คะแนนรีวิว
รองรับประเภทเกม
-Action
-RPG
-Strategy
-Indie
-Visual Novel
-Horror
---
### 🔎 3. Search & Filter System
ผู้ใช้สามารถ
- ค้นหาชื่อเกม ประเภทเกม อื่นๆ
- Filter ตามประเภทเกม
- ดูรายละเอียดเกม
---
### 🛒 4. Shopping Cart & Order System
รองรับ
- เพิ่มเกมลง Cart
- ลบเกมออกจาก Cart
- คำนวณราคาสินค้าอัตโนมัติ
- สร้าง Order
- ดูประวัติคำสั่งซื้อ
---
### 💳 5. Payment System
ระบบรองรับ
- QR Code Payment
- Upload Slip
- ตรวจสอบสถานะ Payment
- Admin Approve / Reject
---
### 🎟️ 6. Automatic Game Key System
หลังจาก Payment ได้รับการอนุมัติ
ระบบจะ
- Generate Game Key อัตโนมัติ
- ผูก Key เข้ากับ User
- เพิ่มเกมเข้า Game Library
---
### 📚 7. Game Library
ผู้ใช้สามารถ
- ดูเกมที่ซื้อแล้ว
- ดู Game Key
- ค้นหาเกมในคลัง
---
### ❤️ 8. Wishlist System
รองรับ
- เพิ่มเกมที่สนใจ
- ลบเกมออกจาก Wishlist
---
### ⭐ 9. Review System
ผู้ใช้สามารถ
- รีวิวเกมที่ซื้อแล้ว
- ให้คะแนน 1-5 ดาว
- แสดงความคิดเห็น
ระบบแสดง
- คะแนนเฉลี่ย
- จำนวน Review
---
### 🎟️ 10. Coupon Wallet System
ระบบคูปองส่วนลด
ความสามารถ
- สุ่มคูปอง
- จำกัดการสุ่มตามเงื่อนไข
- เก็บคูปองใน Wallet
- ใช้ลดราคา Checkout
ตัวอย่างส่วนลด
- 5%
- 10%
- 20%
- 30%
---
### 🎯 11. Game Recommendation Quiz
ระบบแบบทดสอบเพื่อแนะนำเกม
ตัวอย่าง
ผู้เล่นชอบ:
- Strategy
- Action
- RPG
- Story
ระบบจะแนะนำเกมที่เหมาะสม
---
## 🧱 System Architecture
```mermaid
graph LR

subgraph Client
G[Guest]
M[Member]
A[Admin]
end


subgraph Frontend
UI[React Frontend]
end


subgraph Backend["Node.js + Express API"]

AUTH[JWT Authentication]

GAME[Game Service]
USER[User Service]
CART[Cart Service]
ORDER[Order Service]
PAYMENT[Payment Service]
LIBRARY[Library Service]
REVIEW[Review Service]
WISH[Wishlist Service]
COUPON[Coupon Service]
QUIZ[Recommendation Service]
DASH[Admin Dashboard]
NOTIFY[Notification Service]

end


subgraph Database
MYSQL[(MySQL)]
end


subgraph External
QR[QR Payment]
SLIP[Slip Storage]
KEY[Game Key Generator]
end


G --> UI
M --> UI
A --> UI

UI --> AUTH

AUTH --> GAME
AUTH --> USER
AUTH --> CART
AUTH --> ORDER
AUTH --> PAYMENT
AUTH --> LIBRARY
AUTH --> REVIEW
AUTH --> WISH
AUTH --> COUPON
AUTH --> QUIZ
AUTH --> DASH
AUTH --> NOTIFY


GAME --> MYSQL
USER --> MYSQL
CART --> MYSQL
ORDER --> MYSQL
PAYMENT --> MYSQL
LIBRARY --> MYSQL
REVIEW --> MYSQL
WISH --> MYSQL
COUPON --> MYSQL
QUIZ --> MYSQL
DASH --> MYSQL
NOTIFY --> MYSQL


PAYMENT --> QR
PAYMENT --> SLIP

ORDER --> KEY
KEY --> LIBRARY
```