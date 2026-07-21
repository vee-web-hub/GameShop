# 📘 System Analysis Document
# 🎮 Project: GameVerse - Digital Game Marketplace

---

## 👨‍💻 1. Project Members

| Student ID | Name | Responsibility |
|------------|------|----------------|
| 67160576 | กวินวีร์ อมรเธียรพงษ์ | Guest / Member (Frontend) |
| 67160634 | สราวุฒิ อินทร์กัน | Payment, Order, Quality Assurance (QA) |
| 67174621 | ปภังกร เรียงเงิน | Backend Developer (API & Core System) |
| 67175575 | นฤพัฒน์ เพชรสุวรรณ์ | Admin, Database Management |

---

# 📌 2. Project Background & Rationale

GameVerse เป็นเว็บไซต์จำลองร้านขายเกมดิจิทัล (Digital Game Marketplace) ที่พัฒนาขึ้นเพื่อศึกษาการออกแบบและพัฒนาระบบ E-Commerce โดยผู้ใช้สามารถค้นหาเกม ซื้อเกม ชำระเงินผ่าน QR Code และรับ Game Key ผ่านระบบออนไลน์

นอกจากนี้ระบบยังรองรับการจัดการ Wishlist, รีวิวเกม, คลังเกม (Game Library), ระบบคูปอง และแบบทดสอบแนะนำเกม เพื่อจำลองประสบการณ์การใช้งานของแพลตฟอร์มจำหน่ายเกมดิจิทัล เช่น Steam

---

# 🎯 3. Project Objectives

1. พัฒนาระบบร้านขายเกมดิจิทัลแบบครบวงจร
2. ให้ผู้ใช้สามารถค้นหา ซื้อ และรับ Game Key ผ่านระบบออนไลน์
3. พัฒนาระบบจัดการคำสั่งซื้อและตรวจสอบการชำระเงิน
4. พัฒนาระบบจัดการข้อมูลเกม ผู้ใช้ รีวิว และคำสั่งซื้อ
5. ศึกษาการพัฒนาระบบด้วย React, Node.js, Express และ MySQL

---

# 🧩 4. System Scope

## 👥 Actors

- Guest
- Member
- Admin

---

## ⚙️ Guest

- ดูรายการเกม
- ดูรายละเอียดเกม
- ค้นหาและกรองเกม
- ทำ Game Recommendation Quiz
- สมัครสมาชิก
- เข้าสู่ระบบ

---

## 🟢 Member

### Account
- Register
- Login / Logout
- เปลี่ยนรหัสผ่าน

### Store
- ค้นหาเกม
- เพิ่มเกมลงตะกร้า
- ซื้อเกม
- ใช้คูปองส่วนลด

### Library
- ดูเกมที่ซื้อ
- ดู Game Key
- ค้นหาเกมใน Library

### Community
- Wishlist
- รีวิวเกมที่ซื้อแล้ว
- ทำ Game Recommendation Quiz

### Wallet
- สุ่มคูปองวันละ 1 ครั้ง
- จัดเก็บคูปอง
- ใช้คูปองใน Checkout

### Orders
- ดูประวัติคำสั่งซื้อ
- ตรวจสอบสถานะคำสั่งซื้อ

---

## 🔴 Admin

- Dashboard
- จัดการข้อมูลเกม (CRUD)
- ตรวจสอบการชำระเงิน
- อนุมัติหรือปฏิเสธคำสั่งซื้อ
- จัดการผู้ใช้งาน
- จัดการรีวิว
- ดูการแจ้งเตือนของระบบ
- จัดการ Game Keys (ฟังก์ชันเสริม)

---

# 🚀 5. Main System Functions

1. Authentication System
2. Game Catalog
3. Search & Filter
4. Shopping Cart
5. Checkout
6. QR Code Payment
7. Upload Payment Slip
8. Order History
9. Game Library
10. Wishlist
11. Review System
12. Coupon Wallet
13. Game Recommendation Quiz
14. Admin Dashboard
15. Games Management
16. Payment Verification
17. User Management
18. Review Management
19. Notification System
20. Automatic Game Key Generation

---

# 🔄 6. System Development Life Cycle (SDLC)

## 1. Planning

ศึกษาความต้องการของระบบ วิเคราะห์ผู้ใช้งาน และกำหนดฟังก์ชันหลัก เช่น การซื้อเกม การชำระเงิน และการจัดการระบบหลังบ้าน

---

## 2. Analysis

วิเคราะห์ขอบเขตของระบบและออกแบบ Use Case Diagram, Activity Diagram, Sequence Diagram รวมถึงออกแบบฐานข้อมูลสำหรับผู้ใช้ เกม คำสั่งซื้อ และการชำระเงิน

---

## 3. Design

ออกแบบ UI/UX ด้วย React และออกแบบฐานข้อมูลด้วย MySQL รวมถึงออกแบบ REST API สำหรับเชื่อมต่อ Frontend กับ Backend

---

## 4. Development

พัฒนา Frontend ด้วย React

พัฒนา Backend ด้วย Node.js และ Express

เชื่อมต่อฐานข้อมูล MySQL

พัฒนาฟีเจอร์หลัก ได้แก่

- Authentication
- Shopping Cart
- Checkout
- Payment
- Wishlist
- Review
- Coupon
- Game Library
- Order History
- Admin Dashboard
- Notification
- Game Recommendation Quiz

---

## 5. Testing

ทดสอบการทำงานของระบบ ได้แก่

- Register
- Login
- Search
- Cart
- Checkout
- Upload Slip
- Coupon
- Wishlist
- Review
- Library
- Dashboard
- Payment Verification

ใช้วิธี

- Functional Testing
- User Acceptance Testing (UAT)

เครื่องมือ

- Postman
- Manual Testing

---

## 6. Deployment

ติดตั้งระบบด้วย Docker Compose

ประกอบด้วย

- React
- Node.js
- MySQL
- phpMyAdmin

---

## 7. Maintenance

ปรับปรุงประสิทธิภาพ แก้ไขข้อผิดพลาด และเพิ่มฟีเจอร์ใหม่ตามความต้องการของผู้ใช้งาน

---

# 🧰 7. Tools & Technologies

## Frontend

- HTML
- CSS
- JavaScript
- React

---

## Backend

- Node.js
- Express.js
- JWT
- bcrypt
- Multer

---

## Database

- MySQL

---

## Deployment

- Docker
- Docker Compose
- phpMyAdmin

---

# 🧪 8. System Testing Approach

## Testing Types

- Functional Testing
- User Acceptance Testing (UAT)

---

## Testing Tools

- Postman
- Manual Testing

---

## Modules Tested

- Authentication
- Search
- Cart
- Checkout
- Payment
- Wishlist
- Review
- Library
- Dashboard
- Order
- Admin

---

# 📈 9. Expected Outcomes

1. ผู้ใช้สามารถค้นหาและซื้อเกมผ่านระบบออนไลน์ได้
2. ผู้ใช้สามารถรับ Game Key และจัดการ Game Library ได้
3. ผู้ใช้สามารถใช้งาน Wishlist รีวิวเกม และ Coupon ได้
4. ผู้ดูแลสามารถจัดการเกม ผู้ใช้ รีวิว และคำสั่งซื้อได้
5. ระบบสามารถสร้าง Game Key อัตโนมัติหลังอนุมัติการชำระเงิน
6. ระบบรองรับ Dashboard สำหรับติดตามข้อมูลของร้านค้า

---

# 📅 10. Work Plan (4 Weeks)

| Week | Activities | Description |
|------|------------|-------------|
| 1 | System Analysis & Design | วิเคราะห์ความต้องการ ออกแบบ Use Case, Activity Diagram, Sequence Diagram และฐานข้อมูล |
| 2 | Frontend Development | พัฒนา React UI เช่น Home, Catalog, Game Detail, Cart, Checkout, Wishlist และ Dashboard |
| 3 | Backend & Database | พัฒนา REST API เชื่อมต่อ MySQL และพัฒนาระบบ Authentication, Order, Payment, Review, Coupon, Wishlist และ Library |
| 4 | Testing & Deployment | ทดสอบระบบ แก้ไขข้อผิดพลาด ติดตั้งผ่าน Docker Compose และจัดเตรียมเอกสารสำหรับนำเสนอ |

---

# 🎮 11. Conclusion

GameVerse เป็นระบบจำหน่ายเกมดิจิทัลที่พัฒนาขึ้นเพื่อศึกษากระบวนการพัฒนาซอฟต์แวร์แบบครบวงจร ตั้งแต่การวิเคราะห์ ออกแบบ พัฒนา ทดสอบ และติดตั้งระบบ โดยใช้ React, Node.js, Express และ MySQL

ระบบรองรับทั้งผู้ใช้งานทั่วไปและผู้ดูแล พร้อมฟังก์ชันสำคัญ เช่น การซื้อเกม การชำระเงินผ่าน QR Code การตรวจสอบคำสั่งซื้อ การสร้าง Game Key อัตโนมัติ การจัดการคลังเกม รีวิว Wishlist Coupon และ Dashboard สำหรับการบริหารจัดการร้านค้า ทำให้ระบบมีความใกล้เคียงกับแพลตฟอร์มจำหน่ายเกมดิจิทัลจริง