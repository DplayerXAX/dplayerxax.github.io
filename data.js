// Site content. Edit here; layout is in index.html / main.js.
// Media: drop files into assets/projects/ using the `media` base name.
// The loader tries .mp4, .webp, .jpg, .png in that order; missing files show a labeled placeholder.

export const PROJECTS = [
  {
    id: "espionage",
    title: "Espionage 5.0",
    suit: "♠",
    year: "High school – now",
    kind: "3D turn-based multiplayer card game",
    roles: ["Designer", "Programmer", "Producer"],
    tools: ["Unity", "C#", "Networking"],
    media: "assets/projects/espionage",
    summary:
      "A spy card game I first designed on paper in high school and kept iterating for years. Version 5.0 is a 3D, online multiplayer build released on itch.io.",
    links: [{ label: "itch.io", href: "https://daniel-huang.itch.io/" }],
  },
  {
    id: "conciliation",
    title: "Conciliation",
    suit: "♥",
    year: "itch.io",
    kind: "Mixology simulation",
    roles: ["Designer", "Programmer"],
    tools: ["Unity", "C#"],
    media: "assets/projects/conciliation",
    summary: "Mixology for lives. [One-line description to fill in.]",
    links: [{ label: "itch.io", href: "https://daniel-huang.itch.io/" }],
  },
  {
    id: "geo-world",
    title: "Geo World",
    suit: "♦",
    year: "2026",
    kind: "Musical grid puzzle",
    roles: ["Solo developer"],
    tools: ["Unity", "Wwise", "C#"],
    media: "assets/projects/geo-world",
    summary:
      "A unit pathfinds across the surfaces of blocks you place. Each block type drives an arpeggiator, so building a level is also composing a song.",
    links: [],
  },
  {
    id: "window-jam",
    title: "Window Manipulation",
    suit: "♣",
    year: "Scream Jam",
    kind: "Psychological horror prototype",
    roles: ["Team lead (7)", "Lead programmer", "Designer"],
    tools: ["Unity", "Win32 API", "C#"],
    media: "assets/projects/window-jam",
    summary:
      "The horror happens to your desktop. Windows system calls spawn, move and re-render the game window itself, alongside mouse-gesture input and file tracking.",
    links: [],
  },
  {
    id: "gmtk-jam",
    title: "GMTK Jam Entry",
    suit: "♠",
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
    id: "witch-pinball",
    title: "Witch Pinball",
    suit: "♥",
    year: "itch.io",
    kind: "Action · pinball",
    roles: ["Developer"],
    tools: ["Physics"],
    media: "assets/projects/witch-pinball",
    summary: "Defying Gravity. A browser-playable pinball game. [One-line description to fill in.]",
    links: [{ label: "Play in browser", href: "https://daniel-huang.itch.io/" }],
  },
  {
    id: "drawing-music",
    title: "Drawing Music",
    suit: "♦",
    year: "2026",
    kind: "Drawing-based music game",
    roles: ["Developer", "Audio programmer"],
    tools: ["Unity", "Wwise", "Splines"],
    media: "assets/projects/drawing-music",
    summary:
      "Strokes become sound. Spline-based spawning, with stroke angle and speed mapped to timbre and reverb through Wwise RTPCs.",
    links: [],
  },
  {
    id: "transmutation",
    title: "Transmutation",
    suit: "♠",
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
    id: "via-3dgs",
    title: "3DGS Pipeline",
    suit: "♣",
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

export const MORE_GAMES = [
  { title: "SAVINA", note: "Puzzle", href: "https://daniel-huang.itch.io/" },
  { title: "EyeStone", note: "Card game", href: "https://daniel-huang.itch.io/" },
  { title: "Mirror", note: "Puzzle", href: "https://daniel-huang.itch.io/" },
  { title: "The Sight", note: "Card game mod", href: "https://daniel-huang.itch.io/" },
  { title: "Glowing Will", note: "Action game mod", href: "https://daniel-huang.itch.io/" },
];
