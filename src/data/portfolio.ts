export type ViewKey = 'work' | 'about' | 'contact';

export interface ProjectFrame {
  src: string;
  alt: string;
}

export interface ProjectStat {
  value: string;
  label: string;
}

export interface ProjectEntry {
  slug: string;
  index: string;
  displayTitle: string;
  fullTitle: string;
  dateCode: string;
  category: string;
  poster: string;
  posterAlt: string;
  aura: string;
  curtainColor: string;
  theme: 'light' | 'dark';
  inkTone: 'light' | 'dark';
  year: string;
  role: string;
  client: string;
  summary: string;
  brief: string[];
  stack: string[];
  stats: ProjectStat[];
  frames: ProjectFrame[];
  github: string;
  live?: string;
  liveNote?: string;
  statusBy: string;
}

export const SITE_META = {
  name: 'MARCEL',
  fullName: 'Marcelino M. Turangan',
  location: 'IKN, ID',
  timezone: 'Asia/Makassar',
  tzLabel: 'WITA',
  email: 'marcelturangan2@gmail.com',
  github: 'https://github.com/Marcel-mux',
  threads: 'https://www.threads.net/@marcelt_0',
  cvUrl: '/assets/CV_Marcelino_M_Turangan.pdf',
  portrait: '/assets/frames/profile.webp',
  bio: 'INDEPENDENT BUILDER & LINUX SYSADMIN BASED IN IKN, EAST KALIMANTAN. FOCUSED ON SELF-HOSTED AI INFRASTRUCTURE, AUTONOMOUS MULTI-AGENT BOTS, AND FAST EDITORIAL WEB INTERFACES.',
  services: [
    'AUTONOMOUS AI & BOTS',
    'WEB & PWA ENGINEERING',
    'LINUX & CLOUD OPS',
    'SYSTEM ARCHITECTURE',
  ],
  systems: [
    'MUXORACLE ARM64',
    'HERMES AGENT',
    '9ROUTER GATEWAY',
    'TAILSCALE MESH',
  ],
};

export const PROJECTS: ProjectEntry[] = [
  {
    slug: 'hermes-cockpit',
    index: '01',
    displayTitle: 'HERMES',
    fullTitle: 'Hermes Cockpit',
    dateCode: '26.11',
    category: 'MOBILE PWA',
    poster: '/assets/posters/01-hermes.webp',
    posterAlt: 'Angled dark glass showcase of Hermes Cockpit displaying live muxoracle telemetry and streaming reasoning steps',
    aura: 'rgba(34, 52, 74, 0.56)',
    curtainColor: '#0c121a',
    theme: 'dark',
    inkTone: 'light',
    year: '2026',
    role: 'Full-stack PWA, Node.js Brotli proxy',
    client: 'Open Source · Marcel-mux',
    summary:
      'Installable mobile app for steering autonomous AI agent sessions from your phone, with live WebSocket streaming, collapsible reasoning steps, and private Tailscale routing.',
    brief: [
      'Managing autonomous AI agent sessions over raw phone SSH was fragile. Hermes Cockpit wraps the full workflow into a fast standalone PWA routed through a zero-dependency Node.js proxy on 127.0.0.1:8088.',
      'Built on Expo Web + TypeScript with Brotli asset compression, live token streaming, multi-profile session switching, and reproducible finalize-web deploy pipelines.',
    ],
    stack: ['Expo Web', 'TypeScript', 'Node.js Proxy', 'WebSockets', 'Tailscale', 'Docker'],
    stats: [
      { value: 'PWA', label: 'Mobile Install' },
      { value: '0', label: 'Proxy Deps' },
      { value: '24/7', label: 'OCI ARM64' },
    ],
    frames: [
      { src: '/assets/frames/hermes-cockpit-chat-dark.webp', alt: 'Hermes Cockpit dark chat streaming view' },
      { src: '/assets/frames/hermes-cockpit-settings-dark.webp', alt: 'Hermes Cockpit host telemetry and settings' },
    ],
    github: 'https://github.com/Marcel-mux/hermes-cockpit',
    statusBy: 'PRODUCTION · hermes-mobile.service',
  },
  {
    slug: 'nusco-coffee',
    index: '02',
    displayTitle: 'NUSCO',
    fullTitle: 'Nusco Coffee',
    dateCode: '26.12',
    category: 'WEB STOREFRONT',
    poster: '/assets/posters/02-nusco.webp',
    posterAlt: 'Twilight architectural photograph of the brick-and-concrete Nusco Coffee bar at DPR 2 IKN with warm rattan lamps and wooden NUSCO sign',
    aura: 'rgba(84, 48, 22, 0.60)',
    curtainColor: '#2c180b',
    theme: 'dark',
    inkTone: 'light',
    year: '2026',
    role: 'Next.js 16, Motion & Canvas, UX',
    client: 'Nusco Coffee · Project DPR 2 IKN',
    summary:
      'Dark-roast flagship storefront for Nusco Coffee at Kawasan Legislatif IKN, featuring interactive Hot/Ice menu filtering, a persistent order tray, and real-time WITA opening status.',
    brief: [
      'Designed to serve daily guests at Project DPR 2 IKN with clear drink discovery, instant clipboard order export, and accurate Asia/Makassar operating hours.',
      'Built with Next.js 16, React 19, Framer Motion, Lenis smooth scroll, and custom ambient canvas lighting.',
    ],
    stack: ['Next.js 16', 'React 19', 'Framer Motion', 'Lenis', 'HTML5 Canvas', 'Tailwind v4'],
    stats: [
      { value: 'LIVE', label: 'nusco.my.id' },
      { value: 'WITA', label: 'Live Hours' },
      { value: '09–19', label: 'Daily Pour' },
    ],
    frames: [
      { src: '/assets/frames/nusco-hero.webp', alt: 'Nusco Coffee storefront hero' },
      { src: '/assets/frames/nusco-menu.webp', alt: 'Nusco Coffee signature menu view' },
    ],
    github: 'https://github.com/Marcel-mux/nusco-coffee',
    live: 'https://nusco.my.id',
    statusBy: 'LIVE SITE · nusco.my.id',
  },
  {
    slug: 'linux-infra',
    index: '03',
    displayTitle: 'FLEET',
    fullTitle: 'Tailscale Cloud Fleet',
    dateCode: '26.10',
    category: 'LINUX & CLOUD',
    poster: '/assets/posters/03-fleet.webp',
    posterAlt: 'Matte-black anodized 6-bay ARM64 rackmount chassis with six illuminated node bays linked by braided fiber-optic mesh cables',
    aura: 'rgba(42, 46, 54, 0.58)',
    curtainColor: '#14161a',
    theme: 'dark',
    inkTone: 'light',
    year: '2026',
    role: 'Linux sysadmin, mesh networking, hardening',
    client: 'muxoracle · ap-singapore-1',
    summary:
      'Always-on 6-node zero-trust Tailscale mesh uniting Oracle Cloud ARM64, Arch/CachyOS workstations, and Termux mobile with automated security audits and encrypted backups.',
    brief: [
      'Self-hosting 10 production daemons demands zero exposed admin ports, automated alerting, and reproducible backups.',
      'Anchored by Ubuntu 26.04 ARM64 (4 OCPU / 24 GB RAM / 200 GB NVMe), hardened with SSH drop-ins, UFW, Fail2ban, RAM alerts, and 18 scheduled cronjobs.',
    ],
    stack: ['Oracle ARM64', 'Ubuntu 26.04', 'Tailscale Mesh', 'systemd', 'Fail2ban', 'CachyOS'],
    stats: [
      { value: '06', label: 'Mesh Nodes' },
      { value: '10', label: 'Daemons' },
      { value: '18', label: 'Cronjobs' },
    ],
    frames: [
      { src: '/assets/frames/vps-infra-map.webp', alt: '6-node Tailscale cloud fleet topology map' },
      { src: '/assets/frames/endeavour-neofetch.webp', alt: 'Linux workstation neofetch environment' },
    ],
    github: 'https://github.com/Marcel-mux',
    statusBy: 'PRODUCTION · muxoracle OCI ARM64',
  },
  {
    slug: 'antigravity-gateway',
    index: '04',
    displayTitle: 'GATEWAY',
    fullTitle: 'Antigravity Gateway',
    dateCode: '26.11',
    category: 'AI & AGENTS',
    poster: '/assets/posters/04-gateway.webp',
    posterAlt: 'Angled smoked-glass terminal showing the live agy-gateway.service CLI control plane sliced by a pale diagonal beam',
    aura: 'rgba(48, 50, 56, 0.56)',
    curtainColor: '#16181c',
    theme: 'dark',
    inkTone: 'light',
    year: '2026',
    role: 'Python systems, Discord bridge, MCP memory',
    client: 'Open Source · Marcel-mux',
    summary:
      'Stateful Python bridge mapping Discord channels and threads to persistent Antigravity CLI sessions with SQLite FTS5 recall and live token-window visibility.',
    brief: [
      'Built to run long remote engineering turns cleanly from Discord with isolated channel workspaces, file staging, and cross-session memory search.',
      'Includes /status, /compact, /search, /usage, /model, /resume, and /new backed by systemd supervision.',
    ],
    stack: ['Python 3.11+', 'discord.py', 'systemd', 'SQLite FTS5', 'MCP Memory'],
    stats: [
      { value: '07', label: 'Commands' },
      { value: 'FTS5', label: 'Full-Text' },
      { value: 'MCP', label: 'Memory Sync' },
    ],
    frames: [
      { src: '/assets/frames/antigravity-gateway-arch.webp', alt: 'Antigravity Gateway architecture diagram' },
      { src: '/assets/frames/antigravity-gateway-cli.webp', alt: 'Remote Discord CLI session output' },
    ],
    github: 'https://github.com/Marcel-mux/agy-discord-gateway',
    statusBy: 'PRODUCTION · agy-gateway.service',
  },
  {
    slug: 'finpulse',
    index: '05',
    displayTitle: 'FINPULSE',
    fullTitle: 'FinPulse',
    dateCode: '25.09',
    category: 'WEB APP',
    poster: '/assets/posters/05-finpulse.webp',
    posterAlt: 'Layered dark emerald-slate FinPulse mobile screens highlighting net worth analytics, cashflow bars, and multi-account balances',
    aura: 'rgba(22, 58, 52, 0.56)',
    curtainColor: '#0b1e1b',
    theme: 'dark',
    inkTone: 'light',
    year: '2025',
    role: 'Full-stack Next.js, Prisma, AI WA Bot',
    client: 'Personal Finance Product',
    summary:
      'Multi-account financial dashboard tracking net worth, cashflow, and installment schedules with exportable reports and WhatsApp AI expense capture.',
    brief: [
      'Combines normalized Prisma + Turso libSQL ledgers and NextAuth authentication with interactive Recharts visualizations.',
      'Connects Fonnte webhooks to Gemini Flash so natural-language chat messages parse straight into categorized transactions.',
    ],
    stack: ['Next.js 14', 'TypeScript', 'Prisma + Turso', 'NextAuth.js', 'Recharts', 'Gemini AI'],
    stats: [
      { value: '03', label: 'Exports' },
      { value: 'WA', label: 'AI Logging' },
      { value: 'AUTH', label: 'Sign-In Gate' },
    ],
    frames: [
      { src: '/assets/frames/finpulse-charts.webp', alt: 'FinPulse Recharts cashflow and net worth analytics' },
      { src: '/assets/frames/finpulse.webp', alt: 'FinPulse multi-account overview screen' },
    ],
    github: 'https://github.com/Marcel-mux/FInPulse-Project',
    live: 'https://f-in-pulse-project.vercel.app',
    liveNote: 'Live deployment requires sign-in. Full screenshots stay open inside this archive.',
    statusBy: 'LIVE · f-in-pulse-project.vercel.app',
  },
  {
    slug: 'antigravity-guard',
    index: '06',
    displayTitle: 'GUARD',
    fullTitle: 'Antigravity Guard',
    dateCode: '26.10',
    category: 'AI INFRA',
    poster: '/assets/posters/06-guard.webp',
    posterAlt: 'Precision brushed-graphite watchdog dial with 22 radial route ticks, 7 provider arcs, 5-minute probe sweep, and amber 9Router core mark',
    aura: 'rgba(34, 44, 56, 0.58)',
    curtainColor: '#10161d',
    theme: 'dark',
    inkTone: 'light',
    year: '2026',
    role: 'Watchdog daemon, OAuth recovery, proxy',
    client: '9Router Production Ops',
    summary:
      'Five-minute SQLite and API watchdog that heals expired OAuth tokens silently across 22 active LLM routes before downstream chat bots drop.',
    brief: [
      'Multi-provider routing breaks quickly when OAuth tokens expire or WAF headers reject requests. Guard continuously probes 9Router (:20128) and rotates stuck connections automatically.',
      'Paired with a local Node.js bridge proxy (:8318) normalizing upstream headers and posting instant alerts to Discord and Telegram.',
    ],
    stack: ['Python 3', 'Node.js Proxy', 'OAuth Lifecycle', 'systemd', 'SQLite'],
    stats: [
      { value: '5m', label: 'Probe Loop' },
      { value: '22', label: 'LLM Routes' },
      { value: '07', label: 'Providers' },
    ],
    frames: [
      { src: '/assets/frames/system-architecture.webp', alt: '9Router and Guard full architecture' },
      { src: '/assets/frames/vps-infra-map.webp', alt: 'Service and proxy topology map' },
    ],
    github: 'https://github.com/Marcel-mux/antigravity-guard-9router',
    statusBy: 'PRODUCTION · antigravity-guard-9router',
  },
  {
    slug: 'wa-engine',
    index: '07',
    displayTitle: 'SWARM',
    fullTitle: 'WA & TG Multi-Agent',
    dateCode: '26.11',
    category: 'MULTI-AGENT',
    poster: '/assets/posters/07-swarm.webp',
    posterAlt: 'Light bone-paper composition pairing WhatsApp bot chat and Telegram forum agent topics connected by taut black routing threads',
    aura: 'rgba(182, 182, 176, 0.42)',
    curtainColor: '#ecece8',
    theme: 'light',
    inkTone: 'dark',
    year: '2026',
    role: 'Bot architecture, multi-persona routing',
    client: 'Self-Hosted Production',
    summary:
      'Multi-persona AI orchestration across WhatsApp groups and Telegram forum topics with strict turn-taking, image vision, web search, and automatic model fallback.',
    brief: [
      'Coordinates Baileys WebSocket bots alongside Hermes Gateway with debate, solve, and ask commands without infinite bot-to-bot reply loops.',
      'All multimodal tasks—voice transcription, vision inspection, and live search—route cleanly through the local 9Router fallback combos.',
    ],
    stack: ['Node.js', 'Baileys WS', 'Hermes Gateway', '9Router', 'systemd'],
    stats: [
      { value: '03', label: 'Platforms' },
      { value: '05', label: 'Fallbacks' },
      { value: '24/7', label: 'Systemd' },
    ],
    frames: [
      { src: '/assets/frames/whatsapp-cobra.webp', alt: 'WhatsApp multi-bot conversation preview' },
      { src: '/assets/frames/telegram-agents.webp', alt: 'Telegram forum agent topics preview' },
    ],
    github: 'https://github.com/Marcel-mux',
    statusBy: 'PRODUCTION · wa-ai-bot.service',
  },
  {
    slug: 'ssbikn',
    index: '08',
    displayTitle: 'SEDAAP',
    fullTitle: 'Soto Sedaap IKN',
    dateCode: '26.12',
    category: 'WEB STOREFRONT',
    poster: '/assets/posters/08-sedaap.webp',
    posterAlt: 'Dark chiaroscuro editorial photograph of steaming Soto Sedaap Boyolali in a gold-trimmed white porcelain bowl with lime, sambal, and charred sate paru skewers',
    aura: 'rgba(92, 26, 22, 0.60)',
    curtainColor: '#2a0d0b',
    theme: 'dark',
    inkTone: 'light',
    year: '2026',
    role: 'React 19, GSAP 2.5D motion, WA checkout',
    client: 'Soto Sedaap Boyolali · Sepaku',
    summary:
      'Tactile 2.5D culinary storefront in Sepaku allowing guests to browse dishes, tally Rupiah subtotals, and dispatch formatted WhatsApp orders in one tap.',
    brief: [
      'Combines GSAP ScrollTrigger parallax, pointer-reactive tilt cards, and live HTML5 broth-steam particles with instant quantity controls across every menu category.',
      'Features a floating OrderDock compiling Dine-In/Takeaway choices and notes straight into wa.me checkout links.',
    ],
    stack: ['React 19', 'TypeScript', 'GSAP + ScrollTrigger', 'Lenis', 'Tailwind v4', 'WhatsApp API'],
    stats: [
      { value: 'LIVE', label: 'ssbikn.my.id' },
      { value: '2.5D', label: 'Motion' },
      { value: 'WA', label: 'Order Dock' },
    ],
    frames: [
      { src: '/assets/frames/ssbikn-hero.webp', alt: 'Soto Sedaap IKN hero view' },
      { src: '/assets/frames/ssbikn-menu.webp', alt: 'Soto Sedaap IKN menu and order dock' },
    ],
    github: 'https://github.com/Marcel-mux/soto-sedaap-boyolali-ikn',
    live: 'https://ssbikn.my.id',
    statusBy: 'LIVE SITE · ssbikn.my.id',
  },
];

export interface SpatialSlot {
  id: string;
  projectIndex: number;
  x: number;
  y: number;
  z: number;
  width: number;
  aspect: number; // width / height — subtle editorial mix around 1:1 to protect UI mockups
}

/**
 * 15 full-sized floating plates distributed across XYZ space
 * (matching the INFINITI demo's 3D depth distribution while covering all 8 Marcel projects).
 */
export const SPATIAL_SLOTS: SpatialSlot[] = [
  { id: 's-00', projectIndex: 0, x: -320, y: -175, z: 360,  width: 242, aspect: 1.0 },  // HERMES foreground-left
  { id: 's-01', projectIndex: 1, x: 265,  y: -215, z: 500,  width: 238, aspect: 0.88 }, // NUSCO hero right-top
  { id: 's-02', projectIndex: 7, x: -165, y: 165,  z: 430,  width: 222, aspect: 1.0 },  // SEDAAP crimson pop
  { id: 's-03', projectIndex: 2, x: 350,  y: 145,  z: 270,  width: 226, aspect: 0.92 }, // FLEET close-right
  { id: 's-04', projectIndex: 6, x: 20,   y: -25,  z: 580,  width: 218, aspect: 0.86 }, // SWARM crisp center
  { id: 's-05', projectIndex: 3, x: -570, y: 85,   z: 740,  width: 240, aspect: 1.04 }, // GATEWAY mid-left
  { id: 's-06', projectIndex: 4, x: 550,  y: -60,  z: 880,  width: 232, aspect: 1.0 },  // FINPULSE mid-right
  { id: 's-07', projectIndex: 5, x: -435, y: -395, z: 1010, width: 214, aspect: 0.92 }, // GUARD deep upper-left
  { id: 's-08', projectIndex: 0, x: 455,  y: 375,  z: 1110, width: 236, aspect: 1.0 },  // HERMES echo
  { id: 's-09', projectIndex: 1, x: 40,   y: 410,  z: 790,  width: 228, aspect: 0.90 }, // NUSCO echo lower
  { id: 's-10', projectIndex: 7, x: -70,  y: -430, z: 1230, width: 220, aspect: 1.0 },  // SEDAAP deep top
  { id: 's-11', projectIndex: 3, x: -675, y: -210, z: 1340, width: 224, aspect: 0.95 }, // GATEWAY deep left
  { id: 's-12', projectIndex: 4, x: 690,  y: 185,  z: 1405, width: 230, aspect: 1.0 },  // FINPULSE deep right
  { id: 's-13', projectIndex: 2, x: -240, y: 310,  z: 1475, width: 215, aspect: 0.90 }, // FLEET far lower
  { id: 's-14', projectIndex: 5, x: 235,  y: -335, z: 185,  width: 205, aspect: 1.0 },  // GUARD near accent
];
