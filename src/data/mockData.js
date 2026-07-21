//src/data/mockData.js
export const GAMES = [
  {
    id: 1,
    title: "Cyberpunk 2077",
    genre: "Action RPG",
    price: 1599,
    rating: 4.8,
    emoji: "🤖",
    description:
      "An open-world action-adventure RPG set in the megalopolis of Night City, where you play as a cyberpunk mercenary caught up in a heist gone wrong.",
    sales: 9200,
    isNew: false,
  },
  {
    id: 2,
    title: "Elden Ring",
    genre: "RPG",
    price: 1799,
    rating: 4.9,
    emoji: "⚔️",
    description:
      "Rise, Tarnished, and be guided by grace to brandish the power of the Elden Ring and become an Elden Lord in the Lands Between.",
    sales: 12400,
    isNew: false,
  },
  {
    id: 3,
    title: "Hollow Knight",
    genre: "Indie",
    price: 299,
    rating: 4.7,
    emoji: "🐛",
    description:
      "A challenging 2D adventure through a vast ruined kingdom of insects and heroes. Explore twisting caverns, battle tainted creatures.",
    sales: 7800,
    isNew: false,
  },
  {
    id: 4,
    title: "Civilization VI",
    genre: "Strategy",
    price: 899,
    rating: 4.6,
    emoji: "🌍",
    description:
      "Build an empire to stand the test of time! Explore a new land, research technology, conquer your enemies, and go head-to-head with other world leaders.",
    sales: 8100,
    isNew: false,
  },
  {
    id: 5,
    title: "Disco Elysium",
    genre: "RPG",
    price: 699,
    rating: 4.9,
    emoji: "🕵️",
    description:
      "A groundbreaking open-world RPG where nothing is off limits. Interrogate unforgettable characters, crack murder cases, or lose yourself.",
    sales: 5600,
    isNew: true,
  },
  {
    id: 6,
    title: "Hades",
    genre: "Indie",
    price: 549,
    rating: 4.8,
    emoji: "🔱",
    description:
      "Defy the god of the dead as you hack and slash your way out of the Underworld in this rogue-like dungeon crawler from Supergiant Games.",
    sales: 10200,
    isNew: false,
  },
  {
    id: 7,
    title: "Age of Empires IV",
    genre: "Strategy",
    price: 1099,
    rating: 4.5,
    emoji: "🏰",
    description:
      "Age of Empires is back! Choose your civilization and lead them to glory in this critically acclaimed, award-winning RTS title.",
    sales: 6300,
    isNew: false,
  },
  {
    id: 8,
    title: "Steins;Gate",
    genre: "Visual Novel",
    price: 449,
    rating: 4.9,
    emoji: "⏰",
    description:
      "Take part in a thrilling sci-fi adventure that deals with time travel. A gripping visual novel that redefined the genre.",
    sales: 4200,
    isNew: true,
  },
  {
    id: 12,
    title: "Rogue Strike",
    genre: "Action",
    price: 499,
    rating: 4.4,
    emoji: "🔥",
    description:
      "High-octane third-person action with fluid combos and intense set-piece battles.",
    sales: 5200,
    isNew: false,
  },
  {
    id: 13,
    title: "Velocity Rush",
    genre: "Action",
    price: 349,
    rating: 4.1,
    emoji: "⚡",
    description:
      "Fast-paced arena combat and short-match thrills designed for quick play sessions.",
    sales: 3000,
    isNew: true,
  },
  {
    id: 9,
    title: "Phantom Asylum",
    genre: "Horror",
    price: 349,
    rating: 4.3,
    emoji: "👻",
    description:
      "Explore a derelict asylum where the walls whisper. Psychological scares, environmental puzzles, and an unsettling atmosphere.",
    sales: 2400,
    isNew: true,
  },
  {
    id: 10,
    title: "Midnight Descent",
    genre: "Horror",
    price: 499,
    rating: 4.5,
    emoji: "🩸",
    description:
      "A survival-horror experience in an abandoned mountain town. Stealth, resource management, and tense encounters with unknown horrors.",
    sales: 1800,
    isNew: false,
  },
  {
    id: 11,
    title: "Echoes of the Deep",
    genre: "Horror",
    price: 299,
    rating: 4.2,
    emoji: "😱",
    description:
      "A short, atmospheric indie horror about descending into a flooded bunker and confronting memories made manifest.",
    sales: 900,
    isNew: false,
  },
];

export const GENRES = ["Action", "RPG", "Strategy", "Indie", "Visual Novel", "Horror"];

export const QUIZ_QUESTIONS = [
  {
    q: "เวลามีเวลาว่าง คุณชอบทำอะไร?",
    options: [
      "A. เล่นกิจกรรมที่ตื่นเต้นและใช้ปฏิกิริยาไว",
      "B. จินตนาการว่าตัวเองเป็นตัวละครในโลกแฟนตาซี",
      "C. วางแผนหรือแก้ปัญหาที่ซับซ้อน",
      "D. ดูหนังหรืออ่านเรื่องราวที่น่าสนใจ",
    ],
    // genre indices: 0=Action,1=RPG,2=Strategy,3=Indie,4=Visual Novel,5=Horror
    map: [[0], [1], [2], [4,3]],
  },
  {
    q: "สิ่งที่ทำให้เกมสนุกสำหรับคุณคืออะไร?",
    options: [
      "A. การต่อสู้ที่มันส์และรวดเร็ว",
      "B. การพัฒนาตัวละครและเก็บเลเวล",
      "C. การคิดกลยุทธ์เพื่อเอาชนะ",
      "D. เนื้อเรื่องและอารมณ์ที่เกมถ่ายทอด",
    ],
    map: [[0], [1], [2], [4]],
  },
  {
    q: "ถ้าคุณต้องเจอกับศัตรูที่แข็งแกร่งมาก คุณจะ...",
    options: [
      "A. ลุยทันทีและอาศัยฝีมือ",
      "B. กลับไปเก็บเลเวลก่อน",
      "C. หาจุดอ่อนและวางแผนรับมือ",
      "D. พยายามหาทางอื่นที่ไม่ต้องสู้",
    ],
    map: [[0], [1], [2], [4]],
  },
  {
    q: "คุณชอบโลกในเกมแบบไหน?",
    options: [
      "A. สนามรบหรือสถานที่แอ็กชันเข้มข้น",
      "B. โลกแฟนตาซีขนาดใหญ่ให้สำรวจ",
      "C. เมืองหรืออาณาจักรที่ต้องบริหารจัดการ",
      "D. สถานที่ที่มีเรื่องราวลึกลับน่าค้นหา",
    ],
    map: [[0], [1], [2], [5,4]],
  },
  {
    q: "คุณรู้สึกอย่างไรกับการอ่านบทสนทนาเยอะ ๆ ในเกม?",
    options: [
      "A. ข้ามได้ก็ข้าม",
      "B. อ่านเฉพาะส่วนสำคัญ",
      "C. อ่านเพื่อหาข้อมูลที่มีประโยชน์",
      "D. อ่านทุกบรรทัดเพราะสนใจเนื้อเรื่อง",
    ],
    map: [[0], [1], [2], [4]],
  },
  {
    q: "หากต้องเลือกอาวุธหนึ่งอย่าง",
    options: [
      "A. ดาบหรือปืนที่ใช้งานได้ทันที",
      "B. อาวุธเวทมนตร์ที่อัปเกรดได้",
      "C. เครื่องมือหรือยูนิตที่ต้องวางแผนใช้",
      "D. ไม่สนอาวุธ ขอเนื้อเรื่องดี ๆ",
    ],
    map: [[0], [1], [2], [4]],
  },
  {
    q: "เกมที่คุณเล่นได้นานที่สุดมักเป็นแบบไหน?",
    options: [
      "A. เล่นเป็นรอบสั้น ๆ แต่ตื่นเต้นตลอด",
      "B. เล่นยาวหลายสิบชั่วโมงเพื่อพัฒนาตัวละคร",
      "C. เล่นซ้ำเพื่อทดลองกลยุทธ์ใหม่",
      "D. เล่นเพื่อดูตอนจบหรือทางเลือกต่าง ๆ",
    ],
    map: [[0,3], [1], [2], [4]],
  },
  {
    q: "ถ้าต้องเลือกบทบาทในทีม",
    options: [
      "A. นักสู้แนวหน้า",
      "B. ฮีโร่หลักของเรื่อง",
      "C. ผู้บัญชาการหรือวางแผน",
      "D. ผู้สังเกตการณ์และตัดสินใจเรื่องสำคัญ",
    ],
    map: [[0], [1], [2], [4]],
  },
  {
    q: "คุณชอบความรู้สึกแบบไหนมากที่สุด?",
    options: [
      "A. อะดรีนาลีนพุ่งสูง",
      "B. ความสำเร็จจากการเติบโตของตัวละคร",
      "C. ความภูมิใจจากแผนที่สมบูรณ์แบบ",
      "D. ความอินกับเรื่องราวและตัวละคร",
    ],
    map: [[0], [1], [2], [4]],
  },
  {
    q: "หากมีเกมใหม่ออกมา คุณมักสนใจจากอะไร?",
    options: [
      "A. เกมเพลย์ที่รวดเร็วและมันส์",
      "B. ระบบอาชีพหรือการสร้างตัวละคร",
      "C. ระบบบริหารหรือวางกลยุทธ์",
      "D. เนื้อเรื่องและบรรยากาศ",
    ],
    map: [[0], [1], [2], [4]],
  },
  {
    q: "ถ้าต้องเข้าไปในบ้านร้างตอนกลางคืน คุณจะ...",
    options: [
      "A. เดินเข้าไปสำรวจทันที",
      "B. เตรียมอุปกรณ์ให้พร้อมก่อน",
      "C. วางแผนเส้นทางหนีไว้ก่อน",
      "D. รู้สึกทั้งกลัวและตื่นเต้นกับบรรยากาศ",
    ],
    map: [[0], [1], [2], [5]],
  },
  {
    q: "คุณอยากให้เกมจบแบบไหน?",
    options: [
      "A. ชนะบอสสุดท้ายอย่างยิ่งใหญ่",
      "B. ตัวละครของคุณกลายเป็นตำนาน",
      "C. แผนที่วางไว้สำเร็จทั้งหมด",
      "D. มีตอนจบที่ตราตรึงและคาดไม่ถึง",
    ],
    map: [[0], [1], [2], [4]],
  },
];

export const QUIZ_RESULTS = [
  {
    // Action
    type: "สายแอ็กชัน",
    desc: "คุณชอบความเร็ว ความตื่นเต้น และการตอบสนองทันที",
    games: [12, 13, 1],
  },
  {
    // RPG
    type: "สายอาร์พีจี",
    desc: "คุณหลงใหลการพัฒนาตัวละครและการเล่าเรื่องเชิงลึก",
    games: [2, 5, 8],
  },
  {
    // Strategy
    type: "นักวางกลยุทธ์",
    desc: "คุณชอบคิด วางแผน และควบคุมระบบอย่างละเอียด",
    games: [4, 7],
  },
  {
    // Indie
    type: "สายอินดี้",
    desc: "คุณชอบประสบการณ์แปลกใหม่ ไอเดียสร้างสรรค์ และการสำรวจ",
    games: [3, 6],
  },
  {
    // Visual Novel / Story
    type: "คนรักเนื้อเรื่อง",
    desc: "คุณอินกับตัวละคร เนื้อหา และตอนจบที่ตราตรึง",
    games: [8, 5],
  },
  {
    // Horror
    type: "สายสยองขวัญ",
    desc: "คุณชอบบรรยากาศลึกลับ ความตึงเครียด และความสยองขวัญ",
    games: [9, 10, 11],
  },
];

export const MOCK_REVIEWS = [
  {
    id: 1,
    user: "GamerPro",
    rating: 5,
    text: "Absolutely mind-blowing. One of the best games I've ever played. Worth every baht!",
    date: "2024-03-15",
  },
  {
    id: 2,
    user: "SteamLord",
    rating: 4,
    text: "Great game with some performance hiccups but overall an amazing experience.",
    date: "2024-02-28",
  },
  {
    id: 3,
    user: "NightRider",
    rating: 5,
    text: "The story is incredible. Lost 200 hours in this world without regrets.",
    date: "2024-01-10",
  },
];
