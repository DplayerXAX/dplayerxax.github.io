// Site content. Edit here; layout is in index.html / main.js.
// `media`: a local base path; the loader tries .mp4, .webp, .jpg, .png.
// `cover`: a full image URL (used for itch.io covers), tried before `media`.

const ITCH = (id) => `https://img.itch.zone/${id}/315x250%23c`;

export const PROJECTS = [
  {
    id: "espionage",
    title: "Espionage 5.0",
    year: "High school – now",
    kind: "3D turn-based multiplayer card game",
    roles: ["Designer", "Programmer", "Producer"],
    tools: ["Unity", "C#", "Networking"],
    cover: ITCH("aW1nLzIxMjk5MjM0LnBuZw==") + "/qwHfiQ.png",
    media: "assets/projects/espionage",
    summary:
      "A spy card game I first designed on paper in high school and kept iterating for years. Version 5.0 is a 3D, online multiplayer build released on itch.io.",
    links: [{ label: "itch.io", href: "https://daniel-huang.itch.io/espionage5-0" }],
  },
  {
    id: "conciliation",
    title: "Conciliation",
    year: "Scream Jam",
    kind: "Psychological horror · mixology",
    roles: ["Team lead (7)", "Lead programmer", "Designer"],
    tools: ["Unity", "Win32 API", "C#"],
    cover: ITCH("aW1nLzE4Mjk2NzA1LnBuZw==") + "/Dn%2BK6a.png",
    media: "assets/projects/conciliation",
    summary:
      "Mixology for lives. A horror game that reaches outside its own window: Windows system calls spawn, move and re-render the game window, alongside mouse-gesture input and file tracking.",
    links: [{ label: "itch.io", href: "https://daniel-huang.itch.io/mixology" }],
  },
  {
    id: "geo-world",
    title: "Geo World",
    year: "2026",
    kind: "Musical grid strategy",
    roles: ["Solo developer"],
    tools: ["Unity", "Wwise", "C#"],
    media: "assets/projects/geo-world",
    summary:
      "A unit pathfinds across the surfaces of blocks you place. Each block type drives an arpeggiator, so building a level is also composing a song.",
    links: [{ label: "itch.io", href: "https://daniel-huang.itch.io/geo-world" }],
  },
  {
    id: "physical-sim",
    title: "Physical Simulator",
    year: "2026",
    kind: "Rigid and soft body simulation",
    roles: ["Solo developer"],
    tools: ["C++", "Qt", "OpenGL"],
    media: "assets/projects/physical-sim",
    summary:
      "A desktop physics sandbox: rigid boxes, spheres and ramps alongside tetrahedral soft bodies, with a choice of integrators (Verlet and others), per-object friction and restitution, and edge and tet views for debugging.",
    links: [],
  },
  {
    id: "transmutation",
    title: "Transmutation",
    year: "Capstone · 2026",
    kind: "First-person creature ecology game",
    roles: ["Graphics programmer", "Shader author"],
    tools: ["Unity URP", "HLSL", "Wwise"],
    media: "assets/projects/transmutation",
    summary:
      "A team capstone about creatures, ecology and a reflection space. I wrote much of its shader work, including the dark-tunnel underground where water and living light reveal a cave drawn only in ink lines.",
    links: [],
  },
  {
    id: "ommetaphobia",
    title: "Ommetaphobia",
    year: "itch.io",
    kind: "Survival · face tracking",
    roles: ["Developer"],
    tools: ["Unity", "MediaPipe"],
    cover: ITCH("aW1nLzI0NDI4NzY1LnBuZw==") + "/a1sqBY.png",
    media: "assets/projects/ommetaphobia",
    summary: "Blink, and there's a new world. Webcam face and eye tracking drive the core mechanic.",
    links: [{ label: "itch.io", href: "https://daniel-huang.itch.io/ommetaphobia" }],
  },
  {
    id: "witch-pinball",
    title: "Witch Pinball",
    year: "itch.io",
    kind: "Action · pinball",
    roles: ["Developer"],
    tools: ["Physics"],
    cover: ITCH("aW1nLzE4MTAwNjQ3LnBuZw==") + "/xvNEZs.png",
    media: "assets/projects/witch-pinball",
    summary: "Defying Gravity: a browser-playable pinball game.",
    links: [{ label: "Play on itch.io", href: "https://daniel-huang.itch.io/witch-pinball-defying-gravity" }],
  },
  {
    id: "gmtk-jam",
    title: "GMTK Jam Entry",
    year: "GMTK Game Jam",
    kind: "3D horror concept",
    roles: ["Team lead (7)", "Gameplay programmer", "Designer"],
    tools: ["Unreal Engine", "Blueprint"],
    media: "assets/projects/gmtk-jam",
    summary:
      "A 3D horror concept built in 48 hours. Core mechanics, level design calls and task planning under jam constraints.",
    links: [],
  },
  {
    id: "via-3dgs",
    title: "3DGS Pipeline",
    year: "VIA · 2026",
    kind: "3D Gaussian Splatting reconstruction",
    roles: ["SWE intern, Edge AI"],
    tools: ["SLAM", "ROS", "PyTorch / CUDA"],
    media: "assets/projects/via-3dgs",
    summary:
      "End-to-end reconstruction from RoboSense Active Camera data: FAST-LIVO SLAM on 44–92 GB ROS bags, depth-format bridging, and Gaussian Splatting training.",
    links: [],
  },
];

// The rest of the itch.io page, with covers
export const MORE_GAMES = [
  { title: "Entropy", note: "Sci-fi horror", href: "https://dpavg.itch.io/entropy", img: ITCH("aW1nLzI2ODQ1OTgzLmpwZw==") + "/q3oGSJ.jpg" },
  { title: "My Geoverse", note: "Sonic geometry", href: "https://daniel-huang.itch.io/my-geoverse", img: ITCH("aW1nLzI3MDY0MDcyLnBuZw==") + "/K%2FEN13.png" },
  { title: "Spine Loop", note: "Rhythm", href: "https://daniel-huang.itch.io/spine-loop", img: ITCH("aW1nLzI1ODI3NzQ4LnBuZw==") + "/iRf3Oc.png" },
  { title: "De-Terminator", note: "Shooter", href: "https://daniel-huang.itch.io/de-terminator", img: ITCH("aW1nLzIzMDY3ODY5LnBuZw==") + "/SBoL9E.png" },
  { title: "LAST SHOT", note: "Puzzle", href: "https://daniel-huang.itch.io/last-shot", img: ITCH("aW1nLzI0MTcyMDExLnBuZw==") + "/Ysi3ob.png" },
  { title: "Meowror", note: "Puzzle", href: "https://daniel-huang.itch.io/meowror", img: ITCH("aW1nLzIzODYyNzQ3LnBuZw==") + "/H1b4eO.png" },
  { title: "Innerwild", note: "", href: "https://daniel-huang.itch.io/innerwild", img: ITCH("aW1nLzI1Njg1MzQ1LnBuZw==") + "/qHvCYf.png" },
  { title: "Gods of Manhattan", note: "RPG", href: "https://daniel-huang.itch.io/gods-of-the-cities", img: ITCH("aW1nLzIzMzAzNzQ4LnBuZw==") + "/NUHdu4.png" },
  { title: "EyeStone", note: "Card game", href: "https://daniel-huang.itch.io/eyestone", img: ITCH("aW1nLzE2MDA3MDA1LnBuZw==") + "/Mq4%2FwR.png" },
  { title: "SAVINA", note: "Puzzle", href: "https://daniel-huang.itch.io/savina", img: ITCH("aW1nLzE3ODM4MTA1LnBuZw==") + "/XVJeqE.png" },
  { title: "Mirror", note: "Puzzle", href: "https://daniel-huang.itch.io/mirror", img: ITCH("aW1nLzk4NzIwMjEucG5n") + "/HuK5Hm.png" },
  { title: "The Sight", note: "Card game mod", href: "https://daniel-huang.itch.io/card-game-mod", img: ITCH("aW1nLzE1MTQxMDQ0LnBuZw==") + "/b3jGQS.png" },
];
