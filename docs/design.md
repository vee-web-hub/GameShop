# 🎨 System Design Document
# 🎮 Project: GameVerse - Digital Game Marketplace

---

# 🧩 1. System Overview

GameVerse เป็นระบบร้านค้าเกมดิจิทัล (Digital Game Marketplace)  
ที่ให้ผู้ใช้งานสามารถค้นหา ซื้อเกม ชำระเงิน และรับ Game Key ผ่านระบบออนไลน์

ระบบพัฒนาในรูปแบบ Full Stack Application ประกอบด้วย

- Frontend สำหรับแสดงผลและรับข้อมูลจากผู้ใช้งาน
- Backend API สำหรับจัดการ Business Logic
- Database สำหรับจัดเก็บข้อมูลระบบ

ระบบรองรับผู้ใช้งาน 3 ระดับ ได้แก่

- Guest
- Member
- Admin

---

# 🏗️ 2. System Architecture

```mermaid
graph LR

subgraph C["Client Layer"]
    G[Guest]
    M[Member]
    A[Admin]
end

subgraph F["Frontend Layer"]
    UI[React Frontend]
end

subgraph B["Backend API"]
    AUTH[Authentication JWT]

    subgraph CORE["Core Services"]
        USER[User Service]
        GAME[Game Service]
        CART[Cart Service]
        ORDER[Order Service]
        PAYMENT[Payment Service]
        LIBRARY[Library Service]
        REVIEW[Review Service]
        WISHLIST[Wishlist Service]
        COUPON[Coupon Wallet Service]
        QUIZ[Recommendation Service]
        DASHBOARD[Admin Dashboard Service]
        NOTIFY[Notification Service]
    end
end

subgraph D["Database"]
    MYSQL[(MySQL)]
end

subgraph E["External Services"]
    QR[QR Payment]
    STORAGE[Slip Storage]
    KEY[Game Key Generator]
end


G --> UI
M --> UI
A --> UI

UI --> AUTH

AUTH --> USER
AUTH --> GAME
AUTH --> CART
AUTH --> ORDER
AUTH --> PAYMENT
AUTH --> LIBRARY
AUTH --> REVIEW
AUTH --> WISHLIST
AUTH --> COUPON
AUTH --> QUIZ
AUTH --> DASHBOARD
AUTH --> NOTIFY


USER --> MYSQL
GAME --> MYSQL
CART --> MYSQL
ORDER --> MYSQL
PAYMENT --> MYSQL
LIBRARY --> MYSQL
REVIEW --> MYSQL
WISHLIST --> MYSQL
COUPON --> MYSQL
QUIZ --> MYSQL
DASHBOARD --> MYSQL
NOTIFY --> MYSQL


PAYMENT --> QR
PAYMENT --> STORAGE

ORDER --> KEY
KEY --> LIBRARY
```
## 👥 3. **Use Case Diagram**

```mermaid
flowchart LR

%% ===== Actors =====
Guest([👤 Guest])
Member([🟢 Member])
Admin([🔴 Admin])

Guest --> UC1
Guest --> UC2
Guest --> UC3
Guest --> UC4

Member --> UC5
Member --> UC6
Member --> UC7
Member --> UC10
Member --> UC11
Member --> UC13
Member --> UC14
Member --> UC15
Member --> UC16
Member --> UC17

Admin --> UC18
Admin --> UC19
Admin --> UC20
Admin --> UC21
Admin --> UC22
Admin --> UC23

%% ===== Guest =====
subgraph GF["Guest Functions"]
    UC1([View Game Catalog])
    UC2([View Game Details])
    UC3([Register])
    UC4([Login])
end

%% ===== Member =====
subgraph MF["Member Functions"]
    UC5([Search / Filter Games])
    UC6([Manage Cart])
    UC7([Checkout])
    UC8([Upload Payment Slip])
    UC9([Apply Coupon])
    UC10([Order History])
    UC11([Game Library])
    UC12([View Game Key])
    UC13([Wishlist])
    UC14([Review & Rating])
    UC15([Lucky Coupon])
    UC16([Game Recommendation Quiz])
    UC17([Logout])
end

%% ===== Admin =====
subgraph AF["Admin Functions"]
    UC18([Manage Games])
    UC19([Manage Users])
    UC20([Verify Payment])
    UC21([Approve / Reject Order])
    UC22([Manage Game Keys])
    UC23([Dashboard])
end

%% ===== Relationships =====
UC7 -. include .-> UC8
UC7 -. include .-> UC9
UC11 -. include .-> UC12
UC21 -. include .-> UC20

%% ===== Member inherits Guest =====
Member -. inherits .-> Guest
```
# 🗄️ 4. Database Design (Conceptual)

ฐานข้อมูลของระบบ GameVerse ใช้ MySQL ในการจัดเก็บข้อมูลหลักของผู้ใช้งาน เกม คำสั่งซื้อ การชำระเงิน และระบบเสริมต่าง ๆ โดยมี Entity หลักดังนี้

| Table | Description | Important Fields |
|---|---|---|
| Users | เก็บข้อมูลสมาชิกและผู้ดูแลระบบ | user_id, username, email, password, role |
| Genres | เก็บประเภทของเกม | genre_id, genre_name |
| Games | เก็บข้อมูลเกมภายในร้าน | game_id, genre_id, title, description, price, stock_status |
| Cart_Items | เก็บเกมที่ผู้ใช้เพิ่มลงตะกร้า | cart_item_id, user_id, game_id, quantity |
| Orders | เก็บข้อมูลคำสั่งซื้อ | order_id, user_id, coupon_id, total_price, final_price, status |
| Order_Items | เก็บรายละเอียดเกมภายใน Order | order_item_id, order_id, game_id, price, quantity |
| Payments | เก็บข้อมูลการชำระเงินและสลิป | payment_id, order_id, slip_image, status, verified_by |
| Game_Keys | เก็บ Game Key สำหรับเกม | key_id, game_id, key_code, status, assigned_to |
| Libraries | เก็บเกมที่ผู้ใช้ซื้อแล้ว | library_id, user_id, game_id, key_id |
| Wishlist | เก็บรายการเกมที่ผู้ใช้สนใจ | wishlist_id, user_id, game_id |
| Reviews | เก็บคะแนนและความคิดเห็นของผู้ใช้ | review_id, user_id, game_id, rating, comment |
| Coupons | เก็บข้อมูลประเภทส่วนลด | coupon_id, discount_percent, status |
| User_Coupons | เก็บคูปองของผู้ใช้แต่ละคน | user_coupon_id, user_id, coupon_id, coupon_code, is_used |
| Notifications | เก็บการแจ้งเตือนระบบ | notification_id, user_id, title, message, is_read |

---

## Database Relationship

ความสัมพันธ์หลักของฐานข้อมูลมีดังนี้

- User 1 คน สามารถมี Cart Items ได้หลายรายการ
- User 1 คน สามารถสร้าง Order ได้หลายรายการ
- Order 1 รายการ สามารถมี Order Items ได้หลายรายการ
- Game 1 เกม สามารถอยู่ในหลาย Order Items
- Game 1 เกม สามารถมี Game Key ได้หลาย Key
- User 1 คน สามารถมี Game Library หลายเกม
- User 1 คน สามารถสร้าง Review และ Wishlist ได้หลายรายการ
- Order 1 รายการ มี Payment สำหรับตรวจสอบการชำระเงิน
- Coupon สามารถถูกนำไปใช้กับ Order และเก็บใน User Coupon Wallet

---

## 🔄 5. **System Flow (Workflow)**
```mermaid
flowchart TD

A(Start)

A --> B(View Game Catalog)

B --> C{Login?}

C -- No --> D(Register/Login)

D --> E(Authentication)

C -- Yes --> E


E --> F(Search Game)

F --> G(View Detail)

G --> H(Add Cart)

H --> I(Checkout)

I --> J(Apply Coupon)

J --> K(Create Order)

K --> L(QR Payment)

L --> M(Upload Slip)

M --> N(Admin Verify Payment)

N --> O{Approved?}


O -- No --> P(Reject Order)

O -- Yes --> Q(Generate Game Key Automatically)


Q --> R(Add Game To Library)

R --> S(User View Library)

S --> T(Review Game)

T --> End

P --> End
```
## 🎯 6. **Feature Design**

### 🔐 Authentication System
- Register
- Login
- Logout
- JWT Authentication
- Role Based Access Control
- Change Password
### 🎮 Game System
- Game Catalog
- Game Detail
- Search
- Filter
- Rating Display
- Game Management

### 🛒 Cart & Checkout
- Calculate Total Price
- View Order History
- Track Order Status

### 💳 Payment System
- QR Code Payment
- Upload Slip
- Admin Verification
- Approve / Reject Payment

### 🎟️ ระบบกระเป๋าคูปอง (Coupon Wallet)
- สุ่มคูปอง
- เก็บคูปองของผู้ใช้
- ใช้ส่วนลดระหว่างขั้นตอนชำระเงิน

### 📚ระบบคลังเกม (Library System)
- เก็บเกมที่ผู้ใช้ซื้อไว้
- แสดงคีย์เกม
- ค้นหาเกมที่เป็นเจ้าของ

### ⭐ ระบบรีวิว (Review System)
- รีวิวเกมที่ผู้ใช้ซื้อ
- ให้คะแนน 1-5 ดาว
- แสดงคะแนนเฉลี่ยของเกม
### 🎲 ระบบแนะนำเกม (Recommendation System)
- แบบทดสอบบุคลิกภาพสำหรับเลือกเกม
- แนะนำเกมตามความชอบของผู้ใช้

### 🔑 ระบบคีย์เกม (Game Key System)
- สร้างคีย์เกมอัตโนมัติหลังจากอนุมัติการชำระเงิน
- มอบหมายคีย์ให้กับคลังเกมของผู้ใช้
- ผู้ดูแลระบบ (Admin) สามารถตรวจสอบคีย์เกมได้

## 👥 7. **System Roles**


| Role      | Permissions                                           |
| --------- | ----------------------------------------------------- |
| 🟡 Guest  | View games, Search games, Register/Login, Quiz                        |
| 🟢 Member | Buy games, Cart, Payment, Coupon, Wishlist, Review, Library, Order History|
| 🔴 Admin  | Dashboard, Manage Games, Manage Users, Verify Payment, Manage Orders, Manage Reviews, Notifications |

---

# 🖼️ 8. System Design Reference Images

ส่วนนี้รวบรวมภาพประกอบสำหรับอธิบายการออกแบบระบบ GameVerse เพื่อช่วยให้เห็นภาพโครงสร้าง ระบบการทำงาน และประสบการณ์ของผู้ใช้งานได้ชัดเจนยิ่งขึ้น

## 📌 Class Diagram

แสดงโครงสร้าง Class และความสัมพันธ์ของ Entity หลักภายในระบบ เช่น User, Game, Order, Payment, Library และ Game Key

![Class Diagram](./images/classdiagram.png)

---

## 👤 User Persona

แสดงลักษณะผู้ใช้งานหลักของระบบ GameVerse ได้แก่ Guest, Member และ Admin รวมถึงเป้าหมายและความต้องการของผู้ใช้งานแต่ละประเภท

![User Persona](./images/Persona.png)

---

## 🎨 Prototype Design

แสดงตัวอย่างการออกแบบหน้าจอระบบ (UI Prototype) เช่น หน้าร้านค้าเกม หน้าคลังเกม หน้า Checkout และหน้า Admin Dashboard

![Prototype](./images/Prototype.png)

---

## 🔄 Sequence Diagram

แสดงลำดับการทำงานระหว่างผู้ใช้งาน ระบบ Backend และ Database ในกระบวนการสำคัญ เช่น Login, Purchase, Payment Verification และการ Generate Game Key

![Sequence Diagram](./images/sequendiagram.png)

---

## 📱 Wireframe

แสดงโครงร่างหน้าจอเบื้องต้นของระบบ เพื่ออธิบาย Layout และ Flow การใช้งานก่อนพัฒนา UI จริง

![Wireframe](./images/wirefram.png)

---
