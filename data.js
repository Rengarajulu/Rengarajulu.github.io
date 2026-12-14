// ============================================================
//  All resume content lives here. Edit this file to update the
//  game text; the levels are laid out automatically from it.
//  Text in bullets: [ ] arrays is shown as bullet points.
// ============================================================
window.RESUME = {
  name: "Rengarajulu",
  title: "Designer & Digital Engineer",
  tagline: "Dream beyond limits. Create beyond expectations.",

  about: {
    title: "Hi, I'm Rengarajulu! 👋",
    bullets: [
      "Engineer by profession ⚙️",
      "Designer by passion 🎨",
      "Innovator by mindset 💡",
      "I turn bold ideas into real products by blending tech, business & design",
      "Forever curious: I learn by doing",
      "Mission: build things that leave a lasting impact 🚀"
    ]
  },
  hometown: {
    title: "📍 Home Base",
    bullets: ["Tiruchirappalli (Trichy)", "Tamil Nadu, India", "Home of the iconic Rock Fort"]
  },
  languages: {
    title: "🗣️ I speak 3 languages",
    bullets: ["Tamil", "English", "Telugu"]
  },

  // Floating props on the start screen. icon names are drawn by the game:
  // skateboard, football, strawhat, starballs, dumbbells, joystick, music, painting, camera
  hobbies: [
    { icon: "skateboard", label: "Skateboard" },
    { icon: "football", label: "Football" },
    { icon: "strawhat", label: "Luffy Hat" },
    { icon: "starballs", label: "Dragon Balls" },
    { icon: "dumbbells", label: "Dumbbells" },
    { icon: "joystick", label: "Joystick" },
    { icon: "music", label: "Music" },
    { icon: "painting", label: "Painting" },
    { icon: "camera", label: "Photography" }
  ],

  education: {
    title: "🎓 B.E. Mechanical Engineering",
    school: "Mookambigai College of Engineering",
    bullets: ["Mookambigai College of Engineering, Trichy", "Class of 2015 – 2019", "Trained to design, build & fix real machines"],
    awards: [
      { title: "🏅 Student of the Year", bullets: ["Top student of the Mechanical Engineering department"] },
      {
        title: "🏆 Best Project Award",
        bullets: ["Chadder Table: one piece, three uses", "Chair ➜ Ladder ➜ Table", "Designed & fabricated by me, from sketch to finished build"],
        img: "chadder-table"
      }
    ]
  },

  // level: 1-5 stars. Leave level out to show it as a superpower.
  skills: [
    {
      group: "My Superpowers",
      items: [
        { name: "Curiosity" }, { name: "Creativity" }, { name: "Ownership" },
        { name: "Adaptability" }, { name: "Connecting the Dots" }
      ]
    },
    {
      group: "Good At",
      items: [
        { name: "Product Design", level: 4 }, { name: "Filming & Editing", level: 4 },
        { name: "AI Tools", level: 4 }, { name: "SAP", level: 3 }, { name: "MIS & Analysis", level: 4 }
      ]
    },
    {
      group: "Experience",
      items: [
        { name: "Stakeholder Mgmt", level: 4 }, { name: "Project Mgmt", level: 4 },
        { name: "Vendor Mgmt", level: 4 }, { name: "Research & Analysis", level: 4 },
        { name: "Media & Marketing", level: 4 }, { name: "Business Sense", level: 4 }
      ]
    }
  ],

  work: [
    {
      company: "Titan Company Limited",
      logo: "assets/titan-logo.jpg",
      title: "💼 Titan Company Limited",
      bullets: ["Deputy Manager / Digital Functional Consultant", "Dec 2022 – Present", "Hosur, Tamil Nadu"],
      points: [
        {
          title: "🔄 Digital Transformation",
          bullets: ["Driving SAP, low-code/no-code & AI solutions", "Across ISCM operations in 7 manufacturing plants", "Smarter processes, faster operations, aligned business"]
        },
        {
          title: "🤝 Team & Stakeholders",
          bullets: ["Leading internal & external tech and functional consultants", "Working with 20+ departments", "Delivering business-critical digital solutions"]
        },
        {
          title: "🤖 Innovation & AI",
          bullets: ["Leading multiple AI initiatives", "🏆 Dream Team Award 2026", "🥈 CII Gold Recognition (1st Runner-Up) for \"Titan Taught AI How to Tell Time\""]
        }
      ],
      tech: ["SAP", "AI", "ML", "LLMs", "Low Code", "Design Tools"]
    }
  ],

  projects: [
    {
      name: "⌚ Titan Taught AI How to Tell Time",
      bullets: ["AI + vision tech automates the watch \"running test\"", "Live in 7 watch plants across India", "📉 Lead time cut by 60%", "🎯 Accuracy: ±3 min ➜ 1 min", "👥 Manpower: 30 ➜ 10", "My role: Lead & Functional Coordinator"]
    },
    {
      name: "🔍 Watch Matcher",
      bullets: ["Snap any hot-selling watch (Titan or competitor)", "AI finds the 5 most similar designs", "Shows sales value & component cost", "Kills design duplicates early", "📈 More visibility, less lead time & inventory", "My role: Coordinator & Functional Consultant"]
    },
    {
      name: "🗺️ Digital App Inventory & Integration Map",
      bullets: ["Mapped every live & sunset app and integration", "Across the Titan Watches ISCM value chain", "🥇 A first in 20 years", "My role: Lead & Data Mapping"]
    },
    {
      name: "🧭 New Watch Product Process Map",
      bullets: ["End-to-end AS-IS map: design ➜ delivery", "7+ key & 10+ sub-departments", "35+ sub-processes untangled", "🥇 A first for Titan", "My role: Coordinator, Data Collection & Mapping"]
    },
    {
      name: "🛍️ Visual Merchandising Portal",
      bullets: ["Mapped the Visual Merchandising team's process", "Turned it into a portal linked to SAP & more", "🥇 A first for Titan", "My role: Coordinator, Business Mapping & Portal Consultant"]
    },
    {
      name: "📦 Smart Watch Assembly Setup",
      bullets: ["Built end-to-end smart watch assembly & packaging", "At a Chennai-based vendor plant", "📈 Faster go-to-market, more production & revenue", "My role: IT Lead & Coordinator"]
    }
  ],

  galleries: [
    {
      title: "⌚ Watch & Clock Designs",
      bullets: ["Sketched & designed by me", "Tap any frame to zoom in"],
      images: [
        { id: "chronos-watch", title: "Chronos Watch" },
        { id: "mixtape-watch", title: "Mixtape Watch" },
        { id: "bruce-lee-clock", title: "Bruce Lee Clock" },
        { id: "flying-pendulum-clock", title: "Flying Pendulum Clock" },
        { id: "propeller-plane-clock", title: "Propeller Plane Clock" }
      ]
    },
    {
      title: "💎 Jewelry, Sunglass & Handbags",
      bullets: ["More of my designs", "Hope you enjoy them!"],
      images: [
        { id: "nectar-jewelry", title: "Nectar Jewelry" },
        { id: "jewel-shades-sunglass", title: "Jewel Shades Sunglass" },
        { id: "trifold-sunglass", title: "Trifold Sunglass" },
        { id: "rivet-handbag", title: "Rivet Handbag" },
        { id: "totegami-handbag", title: "Totegami Handbag" }
      ]
    },
    {
      title: "🪑 Chadder Table",
      bullets: ["Best Project Award winner", "Chair + Ladder + Table in one", "Designed & fabricated by me"],
      images: [{ id: "chadder-table", title: "Chadder Table" }]
    }
  ],

  // icon: cup, medal, star, globe, shoe, sticks, play
  achievements: [
    { icon: "cup", title: "🏆 Dream Team Award · 2026", bullets: ["Titan Company Limited", "For \"Titan Taught AI How to Tell Time\"", "AI/ML + vision automating the watch running test"] },
    { icon: "medal", title: "🥈 CII Gold, 1st Runner-Up · 2025", bullets: ["Digitalization & AI for Quality Improvements", "For \"Titan Taught AI How to Tell Time\""] },
    { icon: "star", title: "⭐ Top 10 Finalist · 2024", bullets: ["CII Young Manufacturing Manager", "For a sustainable packaging design"] },
    { icon: "cup", title: "🎤 Portfoliothon · 2025", bullets: ["Online event I organised for college students", "50+ participants · 5 judges · 3 winners"] },
    { icon: "globe", title: "🌍 Guinness World Record Participant · 2025", bullets: ["Top 100 semi-finalist, Agentic AI Day by Google & Hack2Skill", "Built \"Bengaluru's Pulse\": an agentic AI app that turns city data overload into a live map of the city"] },
    { icon: "shoe", title: "🏃 35 km Marathon Finisher ×2", bullets: ["Titan Run: Go Green. Live Green.", "2023: 5 h 45 min", "2024: 5 h 15 min (30 min faster!)"] },
    { icon: "sticks", title: "🧨 Guinness World Record Attempt · 2019", bullets: ["World's Largest Popsicle Stick Bomb", "1 lakh sticks · 4 people · 12 days · 120+ hours", "The chain broke, but what a ride!"] },
    { icon: "play", title: "▶️ Rise of Renga · YouTube", bullets: ["5,000+ subscribers", "70+ videos", "0.75 million views and counting"] }
  ],

  contactPanel: { title: "📬 Let's connect!", bullets: ["Reach the flag to send me a message", "Or find me on YouTube, LinkedIn & GitHub"] },

  contact: {
    // Get a free key at https://web3forms.com (enter the email that should receive messages)
    web3formsKey: "460c1abe-1807-4ded-92d4-bda963f89d8b",
    youtube: "https://www.youtube.com/@RiseofRenga",
    linkedin: "https://in.linkedin.com/in/rengarajulu-govindaraj-b3425b263",
    github: "https://github.com/Rengarajulu"
  }
};
