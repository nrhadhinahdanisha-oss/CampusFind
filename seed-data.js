/* Campus metadata + realistic sample lost & found items with inline SVG product illustrations */
(function () {
  const CATEGORIES = [
    { id: "electronics", label: "Electronics", icon: "laptop" },
    { id: "bags", label: "Bags & Backpacks", icon: "backpack" },
    { id: "keys", label: "Keys & IDs", icon: "key" },
    { id: "bottles", label: "Bottles & Gear", icon: "cup" },
    { id: "clothing", label: "Clothing", icon: "shirt" },
    { id: "books", label: "Books & Notes", icon: "book" },
    { id: "sports", label: "Sports & Fitness", icon: "dumbbell" },
    { id: "other", label: "Other", icon: "box" }
  ];

  const LOCATIONS = [
    "Main Library",
    "Student Union",
    "Science Hall",
    "Engineering Building",
    "Dining Commons",
    "Gymnasium",
    "Central Quad",
    "Residence Halls",
    "Arts & Media Center",
    "Parking Garage",
    "Shuttle Stop"
  ];

  function toSvgDataUrl(bg1, bg2, accent, shapeMarkup, caption) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${bg1}"/>
            <stop offset="100%" stop-color="${bg2}"/>
          </linearGradient>
          <filter id="sh" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="#0f172a" flood-opacity="0.18"/>
          </filter>
        </defs>
        <rect width="800" height="600" fill="url(#bg)"/>
        <circle cx="670" cy="110" r="140" fill="${accent}" fill-opacity="0.12"/>
        <circle cx="130" cy="510" r="180" fill="#ffffff" fill-opacity="0.35"/>
        <ellipse cx="400" cy="465" rx="180" ry="26" fill="#0f172a" fill-opacity="0.10"/>
        <g filter="url(#sh)">
          ${shapeMarkup}
        </g>
        <rect x="28" y="528" width="240" height="40" rx="20" fill="#0f172a" fill-opacity="0.08"/>
        <text x="148" y="553" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="16" font-weight="600" fill="#1e293b" opacity="0.72">${caption}</text>
      </svg>
    `.trim();
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function daysAgoISO(days) {
    const d = new Date(Date.now() - days * 86400000);
    return d.toISOString();
  }

  function daysAgoDateStr(days) {
    const d = new Date(Date.now() - days * 86400000);
    return d.toISOString().slice(0, 10);
  }

  const ILLUSTRATIONS = {
    headphones: toSvgDataUrl(
      "#e2e8f0", "#cbd5e1", "#334155",
      `<path d="M260 320v-45c0-77 63-140 140-140s140 63 140 140v45" fill="none" stroke="#1e293b" stroke-width="34" stroke-linecap="round"/>
       <path d="M260 320v-45c0-77 63-140 140-140s140 63 140 140v45" fill="none" stroke="#475569" stroke-width="10" stroke-linecap="round" opacity="0.5"/>
       <rect x="218" y="295" width="76" height="145" rx="34" fill="#1e293b"/>
       <rect x="234" y="315" width="44" height="105" rx="20" fill="#334155"/>
       <rect x="506" y="295" width="76" height="145" rx="34" fill="#1e293b"/>
       <rect x="522" y="315" width="44" height="105" rx="20" fill="#334155"/>
       <circle cx="242" cy="365" r="7" fill="#d4af37"/>
       <circle cx="558" cy="365" r="7" fill="#d4af37"/>`,
      "Sample Illustration"
    ),
    headphonesCase: toSvgDataUrl(
      "#dbeafe", "#bfdbfe", "#2563eb",
      `<rect x="230" y="165" width="340" height="270" rx="52" fill="#334155"/>
       <rect x="248" y="183" width="304" height="234" rx="40" fill="#1e293b"/>
       <path d="M295 300c0-55 47-98 105-98s105 43 105 98" fill="none" stroke="#475569" stroke-width="24" stroke-linecap="round"/>
       <rect x="268" y="290" width="54" height="92" rx="22" fill="#475569"/>
       <rect x="478" y="290" width="54" height="92" rx="22" fill="#475569"/>
       <line x1="230" y1="300" x2="570" y2="300" stroke="#0f172a" stroke-width="4" opacity="0.4"/>
       <circle cx="535" cy="215" r="14" fill="#f59e0b"/>`,
      "Sample Illustration"
    ),
    bottle: toSvgDataUrl(
      "#dbeafe", "#e0f2fe", "#0284c7",
      `<rect x="330" y="175" width="140" height="265" rx="34" fill="#1d4ed8"/>
       <rect x="330" y="175" width="52" height="265" rx="26" fill="#3b82f6" opacity="0.5"/>
       <rect x="355" y="135" width="90" height="50" rx="14" fill="#0f172a"/>
       <path d="M362 135c0-28 76-28 76 0" fill="none" stroke="#0f172a" stroke-width="14" stroke-linecap="round"/>
       <circle cx="412" cy="312" r="32" fill="#fef3c7"/>
       <path d="M394 316l14-20 14 20 8-11 10 17h-54z" fill="#0284c7"/>
       <rect x="354" y="370" width="54" height="24" rx="6" fill="#10b981"/>`,
      "Sample Illustration"
    ),
    keys: toSvgDataUrl(
      "#fef3c7", "#fde68a", "#d97706",
      `<circle cx="400" cy="215" r="56" fill="none" stroke="#94a3b8" stroke-width="18"/>
       <path d="M376 264l-58 148c-5 12 4 24 17 24h16l10-22-14-12 8-18-14-10 22-56" fill="#64748b"/>
       <rect x="415" y="258" width="44" height="162" rx="10" transform="rotate(-18 415 258)" fill="#d97706"/>
       <rect x="322" y="148" width="92" height="56" rx="12" transform="rotate(-22 322 148)" fill="#059669"/>
       <text x="366" y="176" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="#ffffff" transform="rotate(-22 366 176)">CAMPUS</text>`,
      "Sample Illustration"
    ),
    backpack: toSvgDataUrl(
      "#dcfce7", "#d1fae5", "#059669",
      `<path d="M350 155c0-36 100-36 100 0" fill="none" stroke="#065f46" stroke-width="18" stroke-linecap="round"/>
       <rect x="275" y="155" width="250" height="290" rx="58" fill="#047857"/>
       <rect x="295" y="175" width="210" height="250" rx="44" fill="#059669"/>
       <rect x="315" y="305" width="170" height="105" rx="26" fill="#065f46"/>
       <line x1="335" y1="330" x2="465" y2="330" stroke="#a7f3d0" stroke-width="6" stroke-linecap="round"/>
       <rect x="380" y="218" width="40" height="32" rx="6" fill="#d97706"/>`,
      "Sample Illustration"
    ),
    studentId: toSvgDataUrl(
      "#e0e7ff", "#dbeafe", "#4f46e5",
      `<rect x="215" y="195" width="370" height="230" rx="24" fill="#ffffff"/>
       <rect x="215" y="195" width="370" height="58" rx="24" fill="#1e40af"/>
       <rect x="215" y="230" width="370" height="23" fill="#1e40af"/>
       <text x="400" y="232" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" font-weight="800" fill="#ffffff" letter-spacing="2">UNIVERSITY ID CARD</text>
       <rect x="248" y="280" width="102" height="114" rx="14" fill="#e2e8f0"/>
       <circle cx="299" cy="318" r="22" fill="#94a3b8"/>
       <path d="M266 378c6-26 60-26 66 0" fill="#94a3b8"/>
       <rect x="376" y="294" width="160" height="18" rx="6" fill="#1e293b"/>
       <rect x="376" y="328" width="118" height="12" rx="5" fill="#64748b"/>
       <rect x="376" y="354" width="142" height="12" rx="5" fill="#cbd5e1"/>
       <rect x="376" y="380" width="90" height="12" rx="5" fill="#2563eb" opacity="0.5"/>`,
      "Sample Illustration"
    ),
    hoodie: toSvgDataUrl(
      "#ffe4e6", "#fecdd3", "#e11d48",
      `<path d="M315 170c22-45 148-45 170 0l88 52-40 120-48-20v125H315V322l-48 20-40-120z" fill="#881337"/>
       <path d="M342 175c18-24 98-24 116 0-12 36-32 52-58 52s-46-16-58-52z" fill="#4c0519"/>
       <path d="M352 340h96v68h-96z" rx="16" fill="#9f1239"/>
       <line x1="386" y1="215" x2="386" y2="278" stroke="#fde68a" stroke-width="5" stroke-linecap="round"/>
       <line x1="414" y1="215" x2="414" y2="270" stroke="#fde68a" stroke-width="5" stroke-linecap="round"/>`,
      "Sample Illustration"
    ),
    textbook: toSvgDataUrl(
      "#ede9fe", "#ddd6fe", "#7c3aed",
      `<rect x="260" y="135" width="280" height="335" rx="22" fill="#5b21b6"/>
       <rect x="292" y="135" width="248" height="335" rx="16" fill="#7c3aed"/>
       <rect x="328" y="182" width="176" height="90" rx="10" fill="#ede9fe"/>
       <text x="416" y="220" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="800" fill="#4c1d95">ORGANIC</text>
       <text x="416" y="248" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" font-weight="700" fill="#6d28d9">CHEMISTRY</text>
       <rect x="328" y="305" width="120" height="10" rx="5" fill="#ddd6fe" opacity="0.8"/>
       <rect x="328" y="328" width="90" height="10" rx="5" fill="#ddd6fe" opacity="0.6"/>
       <path d="M448 395h56v24l-28-14-28 14z" fill="#fbbf24"/>`,
      "Sample Illustration"
    ),
    glasses: toSvgDataUrl(
      "#f1f5f9", "#e2e8f0", "#475569",
      `<rect x="195" y="240" width="180" height="120" rx="44" fill="#ffffff" fill-opacity="0.45" stroke="#0f172a" stroke-width="18"/>
       <rect x="425" y="240" width="180" height="120" rx="44" fill="#ffffff" fill-opacity="0.45" stroke="#0f172a" stroke-width="18"/>
       <path d="M375 282c12-18 38-18 50 0" fill="none" stroke="#0f172a" stroke-width="16" stroke-linecap="round"/>
       <line x1="230" y1="268" x2="275" y2="268" stroke="#ffffff" stroke-width="8" stroke-linecap="round" opacity="0.8"/>
       <line x1="460" y1="268" x2="505" y2="268" stroke="#ffffff" stroke-width="8" stroke-linecap="round" opacity="0.8"/>`,
      "Sample Illustration"
    ),
    calc: toSvgDataUrl(
      "#ecfeff", "#cffafe", "#0891b2",
      `<rect x="285" y="130" width="230" height="350" rx="30" fill="#1e293b"/>
       <rect x="315" y="165" width="170" height="86" rx="12" fill="#a5f3fc"/>
       <path d="M335 230 Q375 180 415 215 T470 185" fill="none" stroke="#0e7490" stroke-width="5"/>
       <g fill="#475569">
         <rect x="318" y="280" width="34" height="24" rx="6"/>
         <rect x="362" y="280" width="34" height="24" rx="6"/>
         <rect x="406" y="280" width="34" height="24" rx="6"/>
         <rect x="450" y="280" width="34" height="24" rx="6" fill="#0891b2"/>
         <rect x="318" y="318" width="34" height="24" rx="6"/>
         <rect x="362" y="318" width="34" height="24" rx="6"/>
         <rect x="406" y="318" width="34" height="24" rx="6"/>
         <rect x="450" y="318" width="34" height="24" rx="6"/>
         <rect x="318" y="356" width="34" height="24" rx="6"/>
         <rect x="362" y="356" width="34" height="24" rx="6"/>
         <rect x="406" y="356" width="34" height="24" rx="6"/>
         <rect x="450" y="356" width="34" height="62" rx="6" fill="#2563eb"/>
         <rect x="318" y="394" width="78" height="24" rx="6"/>
         <rect x="406" y="394" width="34" height="24" rx="6"/>
       </g>`,
      "Sample Illustration"
    )
  };

  function getInitialItems() {
    return [
      {
        id: "seed-101",
        type: "lost",
        status: "open",
        title: "Matte Black Sony WH-1000XM4 Headphones",
        category: "electronics",
        color: "Black",
        location: "Main Library",
        spot: "3rd floor quiet reading desks near east window",
        eventDate: daysAgoDateStr(0),
        eventTime: "16:30",
        description: "Left my over-ear wireless headphones in their dark gray fabric travel case after studying for midterms. USB-C cable is inside the side pouch.",
        marks: "Tiny gold scratch on the left hinge; small sticker dot inside case.",
        reward: "$25 reward / coffee on me",
        handoff: "",
        contactName: "Maya Lin",
        contactInfo: "maya.lin@campus.edu",
        photos: [ILLUSTRATIONS.headphones],
        createdAt: daysAgoISO(0.25)
      },
      {
        id: "seed-102",
        type: "found",
        status: "open",
        title: "Black Wireless Headphones in Zip Case",
        category: "electronics",
        color: "Black",
        location: "Main Library",
        spot: "3rd floor study table by the printer",
        eventDate: daysAgoDateStr(0),
        eventTime: "17:45",
        description: "Found a pair of black noise-cancelling headphones inside a charcoal zippered case near the printers. Turned them in to the circulation desk so they stay safe.",
        marks: "Owner can confirm brand/model and any item inside the pocket.",
        reward: "",
        handoff: "Main Library Front Desk",
        contactName: "Devon Brooks",
        contactInfo: "d.brooks@campus.edu",
        photos: [ILLUSTRATIONS.headphonesCase],
        createdAt: daysAgoISO(0.15)
      },
      {
        id: "seed-103",
        type: "lost",
        status: "open",
        title: "Navy Blue Hydro Flask 32oz",
        category: "bottles",
        color: "Navy Blue",
        location: "Gymnasium",
        spot: "Basketball court bleachers (west side)",
        eventDate: daysAgoDateStr(1),
        eventTime: "19:15",
        description: "Insulated stainless steel water bottle with a black straw lid. Covered in a yellow mountain sticker and a green campus sustainability decal.",
        marks: "Small dent near the bottom rim.",
        reward: "",
        handoff: "",
        contactName: "Lucas Fernandez",
        contactInfo: "lfernandez@campus.edu",
        photos: [ILLUSTRATIONS.bottle],
        createdAt: daysAgoISO(1.1)
      },
      {
        id: "seed-104",
        type: "found",
        status: "open",
        title: "Keyring with Brass Key & Green Campus Lanyard",
        category: "keys",
        color: "Silver / Green",
        location: "Central Quad",
        spot: "Bench outside the fountain",
        eventDate: daysAgoDateStr(1),
        eventTime: "12:20",
        description: "Found two house/dorm keys on a metal ring attached to a bright green campus lanyard. No name tag attached.",
        marks: "Describe the keychain charm or key stamp to claim.",
        reward: "",
        handoff: "Campus Security Office",
        contactName: "Priya Nair",
        contactInfo: "pnair@campus.edu",
        photos: [ILLUSTRATIONS.keys],
        createdAt: daysAgoISO(1.2)
      },
      {
        id: "seed-105",
        type: "found",
        status: "open",
        title: "University Student ID Card (J. Morales)",
        category: "keys",
        color: "Blue / White",
        location: "Dining Commons",
        spot: "Near the espresso kiosk",
        eventDate: daysAgoDateStr(2),
        eventTime: "09:10",
        description: "Picked up a student ID card lying beside the napkin dispenser. Please come claim it with photo verification or email me to arrange pickup.",
        marks: "Name on card starts with J. M.",
        reward: "",
        handoff: "Student Union Lost & Found Desk",
        contactName: "Hannah Kim",
        contactInfo: "hannah.kim@campus.edu",
        photos: [ILLUSTRATIONS.studentId],
        createdAt: daysAgoISO(2)
      },
      {
        id: "seed-106",
        type: "lost",
        status: "open",
        title: "Forest Green Canvas Backpack",
        category: "bags",
        color: "Forest Green",
        location: "Engineering Building",
        spot: "Room 204 lecture hall, back row",
        eventDate: daysAgoDateStr(2),
        eventTime: "14:00",
        description: "Medium canvas backpack with brown leather buckle straps. Contains a spiral notebook, pencil pouch, and a phone charger.",
        marks: "Initials 'R.T.' written inside the top flap.",
        reward: "$15 reward",
        handoff: "",
        contactName: "Ryan Torres",
        contactInfo: "rtorres@campus.edu",
        photos: [ILLUSTRATIONS.backpack],
        createdAt: daysAgoISO(2.4)
      },
      {
        id: "seed-107",
        type: "found",
        status: "open",
        title: "TI-84 Plus CE Graphing Calculator",
        category: "electronics",
        color: "Dark Gray / Teal",
        location: "Science Hall",
        spot: "Lab 112 podium",
        eventDate: daysAgoDateStr(3),
        eventTime: "15:40",
        description: "Found left behind after the afternoon physics lab. Still has a full charge and a slide-on protective cover.",
        marks: "Has a label taped on the back cover.",
        reward: "",
        handoff: "Building Front Office",
        contactName: "Samira Okafor",
        contactInfo: "s.okafor@campus.edu",
        photos: [ILLUSTRATIONS.calc],
        createdAt: daysAgoISO(3)
      },
      {
        id: "seed-108",
        type: "lost",
        status: "open",
        title: "Organic Chemistry Textbook (8th Edition)",
        category: "books",
        color: "Purple",
        location: "Student Union",
        spot: "2nd floor lounge sofas",
        eventDate: daysAgoDateStr(4),
        eventTime: "11:30",
        description: "Hardcover purple Organic Chemistry textbook with yellow sticky tabs marking Chapters 4–9 and a few handwritten notes tucked inside.",
        marks: "My coffee sleeve bookmark is near page 210.",
        reward: "",
        handoff: "",
        contactName: "Chloe Bennett",
        contactInfo: "c.bennett@campus.edu",
        photos: [ILLUSTRATIONS.textbook],
        createdAt: daysAgoISO(4.2)
      },
      {
        id: "seed-109",
        type: "found",
        status: "returned",
        title: "Burgundy Zip-Up Fleece Hoodie (Size M)",
        category: "clothing",
        color: "Burgundy",
        location: "Arts & Media Center",
        spot: "Screening room B, seat 14",
        eventDate: daysAgoDateStr(5),
        eventTime: "20:05",
        description: "Warm maroon hoodie left draped over a theater seat after the student film showcase. Returned safely to the owner!",
        marks: "Cream drawstrings and small embroidery on sleeve.",
        reward: "",
        handoff: "Keeping it safe with me",
        contactName: "Noah Reed",
        contactInfo: "nreed@campus.edu",
        photos: [ILLUSTRATIONS.hoodie],
        createdAt: daysAgoISO(5.1)
      },
      {
        id: "seed-110",
        type: "lost",
        status: "returned",
        title: "Black Acetate Reading Glasses",
        category: "other",
        color: "Black",
        location: "Shuttle Stop",
        spot: "North Gate Route B shelter",
        eventDate: daysAgoDateStr(6),
        eventTime: "08:45",
        description: "Square-frame black prescription glasses in a slim cloth sleeve. Found by a fellow commuter and reunited the next morning!",
        marks: "Minor scuff on right temple arm.",
        reward: "",
        handoff: "",
        contactName: "Elena Park",
        contactInfo: "epark@campus.edu",
        photos: [ILLUSTRATIONS.glasses],
        createdAt: daysAgoISO(6)
      }
    ];
  }

  window.CampusSeedData = {
    CATEGORIES,
    LOCATIONS,
    getInitialItems
  };
})();
