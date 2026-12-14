// ============================================================
//  All resume content lives here. Edit this file to update the
//  game text; the levels are laid out automatically from it.
// ============================================================
window.RESUME = {
  name: "Rengarajulu",
  title: "Digital Engineer",
  tagline: "Dream beyond limits. Create beyond expectations.",
  location: "Tiruchirappalli, Tamil Nadu, India",

  bio:
    "I'm an engineer by profession, a designer by passion, and an innovator by mindset. " +
    "I enjoy turning creative ideas into meaningful products and solutions by blending technology, business, and design thinking. " +
    "I'm naturally curious, love exploring new possibilities, and believe in learning by doing. " +
    "My goal is to create things that make a difference and leave a lasting impact.",

  languages: ["Tamil", "English", "Telugu"],

  // icon names are drawn by the game: books, skateboard, football, strawhat,
  // swords, starballs, dumbbells, joystick, music, watch, drawing, camera
  hobbies: [
    { icon: "books", label: "Books" },
    { icon: "skateboard", label: "Skateboard" },
    { icon: "football", label: "Football" },
    { icon: "strawhat", label: "Straw Hat" },
    { icon: "swords", label: "Three Swords" },
    { icon: "starballs", label: "Star Balls" },
    { icon: "dumbbells", label: "Fitness" },
    { icon: "joystick", label: "Gaming" },
    { icon: "music", label: "Music" },
    { icon: "watch", label: "Watches" },
    { icon: "drawing", label: "Drawing" },
    { icon: "camera", label: "Photo & Video" }
  ],

  education: {
    degree: "B.E. Mechanical Engineering",
    school: "Mookambigai College of Engineering, Trichy",
    years: "2015 – 2019",
    awards: [
      { title: "Student of the Year", text: "Mechanical Engineering department." },
      {
        title: "Best Project Award",
        text: "Chadder Table: a 3-in-1 transformable furniture (Chair, Ladder & Table), designed and fabricated by me.",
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
        { name: "Media & Marketing", level: 4 }, { name: "Business Understanding", level: 4 }
      ]
    }
  ],

  work: [
    {
      company: "Titan Company Limited",
      logo: "assets/titan-logo.jpg",
      role: "Deputy Manager / Digital Functional Consultant",
      dates: "Dec 2022 – Present",
      location: "Hosur, Tamil Nadu",
      points: [
        {
          title: "Digital Transformation Journey",
          text: "Building and supporting SAP, low-code/no-code, AI and technology solutions to drive process improvements, operational efficiency and business alignment of ISCM operations across 7 manufacturing plants."
        },
        {
          title: "Team & Stakeholder Management",
          text: "Managing internal and external technical and functional consultants, collaborating with 20+ departments to deliver and support business-critical digital solutions."
        },
        {
          title: "Innovation & AI",
          text: "Led multiple AI initiatives. One won the Dream Team Award 2026, and \"Titan Taught AI How to Tell Time\" earned CII Gold Recognition (1st Runner-Up)."
        }
      ],
      tech: ["SAP", "AI", "ML", "LLMs", "Low Code", "Design Tools"]
    }
  ],

  projects: [
    {
      name: "Titan Taught AI How to Tell Time",
      desc: "Automated the final 'running test' inspection of watch assembly using AI/ML and vision technology. Deployed in 7 watch plants across India.",
      impact: "Lead time down 60%. Accuracy improved from ±3 min to 1 min. Manpower reduced from 30 to 10.",
      role: "Lead & Functional Coordinator"
    },
    {
      name: "Watch Matcher",
      desc: "An AI app that finds 5 similar watches from a photo of any hot-selling watch (Titan or competitor), showing sales value and component cost, and removing design duplicates early in design thinking.",
      impact: "Visibility, lead time reduction, inventory reduction.",
      role: "Coordinator & Functional Consultant"
    },
    {
      name: "Digital Application Inventory & Integration Landscape",
      desc: "Consolidated and mapped all live and sunset digital applications and integrations across the Titan Watches ISCM value chain.",
      impact: "First time in 20 years: visibility, digitalization and traceability.",
      role: "Lead & Data Mapping"
    },
    {
      name: "Business Process Mapping for New Watch Products",
      desc: "AS-IS mapping from design to delivery of a new product, covering 7+ key and 10+ sub-departments and 35+ sub-processes.",
      impact: "First time in Titan: visibility, digitalization and traceability.",
      role: "Coordinator, Data Collection & Mapping"
    },
    {
      name: "Visual Merchandising Process Mapping & Portal",
      desc: "AS-IS mapping of the Visual Merchandising team, digitalized into a portal integrated with SAP and other relevant software.",
      impact: "First time in Titan: visibility, digitalization and traceability.",
      role: "Coordinator, Business Mapping & Portal Functional Consultant"
    },
    {
      name: "Smart Watch Assembly & Packaging Setup",
      desc: "Established the end-to-end assembly and packaging process for Titan brand smart watches at a Chennai-based vendor plant.",
      impact: "Go-to-market, production and revenue increased.",
      role: "IT Lead & Coordinator"
    }
  ],

  galleries: [
    {
      title: "Watch & Clock Designs",
      desc: "Some of my designs. Hope you like them, enjoy!",
      images: [
        { id: "chronos-watch", title: "Chronos Watch" },
        { id: "mixtape-watch", title: "Mixtape Watch" },
        { id: "bruce-lee-clock", title: "Bruce Lee Clock" },
        { id: "flying-pendulum-clock", title: "Flying Pendulum Clock" },
        { id: "propeller-plane-clock", title: "Propeller Plane Clock" }
      ]
    },
    {
      title: "Jewelry, Sunglass & Handbag Designs",
      desc: "Some of my designs. Hope you like them, enjoy!",
      images: [
        { id: "nectar-jewelry", title: "Nectar Jewelry" },
        { id: "jewel-shades-sunglass", title: "Jewel Shades Sunglass" },
        { id: "trifold-sunglass", title: "Trifold Sunglass" },
        { id: "rivet-handbag", title: "Rivet Handbag" },
        { id: "totegami-handbag", title: "Totegami Handbag" }
      ]
    },
    {
      title: "Chadder Table",
      desc: "Best Project Award in college. 3-in-1 transformable furniture (Chair, Ladder & Table), designed and fabricated by me.",
      images: [{ id: "chadder-table", title: "Chadder Table" }]
    }
  ],

  // icon: cup, medal, star, globe, shoe, bomb, play
  achievements: [
    { icon: "cup", title: "Dream Team Award", issuer: "Titan Company Limited", year: "2026",
      note: "For \"Titan Taught AI How to Tell Time\": automating the watch running test with AI/ML and vision technology." },
    { icon: "medal", title: "1st Runner-Up, Gold Recognition", issuer: "CII: Digitalization & AI for Quality Improvements", year: "2025",
      note: "For \"Titan Taught AI How to Tell Time\"." },
    { icon: "star", title: "Top 10 Finalist", issuer: "CII: Young Manufacturing Manager", year: "2024",
      note: "For a sustainable packaging design." },
    { icon: "cup", title: "Portfoliothon 2025", issuer: "Online event I conducted for college students", year: "2025",
      note: "50+ participants, 5 judges, 3 winners." },
    { icon: "globe", title: "Guinness World Record Participant & Top 100 Semi-Finalist", issuer: "Agentic AI Day by Google & Hack2Skill", year: "2025",
      note: "Built Bengaluru's Pulse: an agentic AI app that turns the city's data overload into a living, real-time map of the city's pulse." },
    { icon: "shoe", title: "35 km Marathon Finisher (x2)", issuer: "Titan Run: Go Green. Live Green.", year: "2023 & 2024",
      note: "2024 in 5 h 15 min. 2023 in 5 h 45 min." },
    { icon: "bomb", title: "Guinness World Record Attempt", issuer: "World's Largest Popsicle Stick Bomb", year: "2019",
      note: "A chain reaction from one trigger stick: 1 lakh sticks, 4 people, 12 days, 120+ hours. We failed, and learned a lot!" },
    { icon: "play", title: "Rise of Renga: YouTube Channel", issuer: "Creator", year: "Ongoing",
      note: "5,000+ subscribers, 70+ videos, 0.75 million views and counting." }
  ],

  contact: {
    // Get a free key at https://web3forms.com (enter the email that should receive messages)
    web3formsKey: "460c1abe-1807-4ded-92d4-bda963f89d8b",
    youtube: "https://www.youtube.com/@RiseofRenga",
    linkedin: "https://in.linkedin.com/in/rengarajulu-govindaraj-b3425b263",
    github: "https://github.com/Rengarajulu"
  }
};
