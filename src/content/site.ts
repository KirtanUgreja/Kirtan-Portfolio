// Everything the site says, in one place. Sources:
// - Swarvani: the pitch deck (Dec 2026) and swarvani.com (21 Dec 2026), without numbers or the raise
//   (Kirtan's call: none on the public site).
// - Projects: GitHub, checked 21 Dec 2026 (month = first commit or release; authorship from the commit
//   history; licences from GitHub). Private ones say so and offer details by email.
// - Experience: the previous portfolio and the deck. Education: the previous portfolio, and Kirtan
//   (21 Dec 2026) for the diploma, 2021 to 2024.
// - GitHub contributions: GitHub's calendar, 21 Dec 2025 to 20 Dec 2026.
// Kirtan's calls (20 to 21 Dec 2026): Swarvani gets its own page and is not the home page's subject; name
// Dhrumil Patel as co-founder (no LinkedIn link yet); offer the pitch deck; say he goes full-time after
// graduating in 2027; never say how many projects; one punch line per page, with "Things I've launched,
// from a rooftop in Gujarat." on /work only; say he's open to ideas, co-founder roles and custom software.
import type { Fact } from '@/components/KiteGame';

export const person = {
  name: 'Kirtan Ugreja',
  role: 'AI engineer and co-founder of Swarvani AI',
  place: 'Gujarat, India',
  timezone: 'IST, UTC+5:30',
  email: 'ugrejakirtan0@gmail.com',
  github: 'https://github.com/KirtanUgreja',
  githubLabel: 'github.com/KirtanUgreja',
  linkedin: 'https://www.linkedin.com/in/kirtan-ugreja/',
  linkedinLabel: 'linkedin.com/in/kirtan-ugreja',
  resume: 'https://docs.google.com/document/d/1SkV4g3tMFXUgcVIN1pOgmoPpx2WZZq8vRhs8EzktfUk/export?format=pdf',
  kite: 'f-red',   // my kite: the near one on the home page, and the one you fly in the game
};

export const nav = [
  { href: '/work', label: 'Work' },
  { href: '/startup', label: 'Startup' },
  { href: '/play', label: 'Play' },
  { href: '/contact', label: 'Contact' },
];

// Home, first screen: the name, a punch line, and one paragraph about me (not about Swarvani).
export const intro = {
  sub: 'AI engineer in Gujarat, India',
  punch: 'Many projects shipped.',
  punchEm: 'One of them became a startup.',
  lead: "I build software **end to end**, from the AI and the web app to the cloud setup and security. I've built open-source developer tools, a pharma manufacturing ERP and blunder.guru, a chess-review site that's **live now**. In 2026 I co-founded Swarvani AI.",
  game: 'The kite game answers five questions about me in about a minute.',
};

export type Project = {
  id: string; kite: string; title: string; tag: string; text: string;
  href?: string;     // where the title links: the code on GitHub, or the live site
  live?: boolean;    // href is a website you can use now
  closed?: boolean;  // the code is private: say so, and offer details by email
};

// Best first, not by date (Kirtan, 21 Dec 2026): live and working, then the most unusual, then smaller tools.
// Checked 21 Dec 2026: blunder.guru answers at its address; the ERP is deployed for its client and its CI
// passes; d-design has 252 commits, tests and passing CI; Chess AR has tests; SMS-GPT has 4 releases;
// teamagent's latest CI run failed.
export const projects: Project[] = [
  { id: 'blunder-guru', kite: 'f-lime', title: 'blunder.guru', tag: 'Live website', href: 'https://blunder.guru', live: true, closed: true,
    text: 'Free chess game review: every move graded from brilliant to blunder, with the reason why. Stockfish runs in your browser. It works with chess.com, lichess and PGN files, and has a browser extension.' },
  { id: 'pharma-erp', kite: 'f-orange', title: 'Pharma ERP', tag: 'Client project', closed: true,
    text: 'A manufacturing ERP for a pharmaceutical maker, built to GMP rules. Every action is e-signed and audit-trailed, and stock is followed lot by lot from goods receipt through quality testing, production and release to dispatch, with recall traces.' },
  { id: 'd-design', kite: 'd-design', title: 'd-design', tag: 'Open source', href: 'https://github.com/KirtanUgreja/d-design',
    text: 'Type a brief and get a designer-made slide deck as one offline HTML file. Every slide is checked in a real browser. More than 250 commits, with tests and CI.' },
  { id: 'chess-ar', kite: 'f-white', title: 'Chess AR', tag: 'Android app', closed: true,
    text: "Point your phone at a real chessboard. It reads the position, follows the game move by move and shows Stockfish's best move on the board in AR. Tournament mode shows the game live in a browser on the same Wi-Fi." },
  { id: 'sms-gpt', kite: 'f-yellow', title: 'SMS-GPT', tag: 'AI over SMS', closed: true,
    text: 'Ask an AI by plain text message, with no internet on your phone. An Android phone works as the gateway: it receives the SMS, gets an answer from an LLM and texts it back.' },
  { id: 'meeting-notes', kite: 'f-sky', title: 'Meeting Notes', tag: 'AI app', closed: true,
    text: 'A bot joins your Google Meet calls, transcribes them live and writes the notes when the meeting ends. Call it by name during the meeting and it answers questions or makes slides.' },
  { id: 'teamagent', kite: 'f-purple', title: 'teamagent', tag: 'Web app', closed: true,
    text: "Your team and one Claude Code in the browser: a chat, Claude threads anyone can reply to, and a shared code editor with live cursors, all on the host's machine. I built it on top of pair-vibe by Eliran Geffen." },
  { id: 'jev-mail', kite: 'jev-mail', title: 'Jev Mail', tag: 'Chrome extension, open source', href: 'https://github.com/KirtanUgreja/jev-mail',
    text: 'An AI Gmail organizer that labels, sorts and bulk-cleans junk, with undo. It runs on your own API key, with no server.' },
  { id: 'claude-notify', kite: 'claude-notify', title: 'claude-notify', tag: 'Command-line tool, open source', href: 'https://github.com/KirtanUgreja/claude-notify',
    text: 'A sound and a desktop notification when Claude Code is waiting for you. For macOS, Linux and Windows.' },
  { id: 'shipsafe', kite: 'shipsafe', title: 'ShipSafe', tag: 'Agent skills, open source', href: 'https://github.com/KirtanUgreja/shipsafe',
    text: 'Security and code-quality guardrails for AI coding agents: Claude Code, Cursor, Codex, Copilot, Gemini CLI and opencode.' },
  { id: 'commitchain', kite: 'commitchain', title: 'CommitChain', tag: 'Web3 app', href: 'https://github.com/KirtanUgreja/CommitChain',
    text: 'Stake ETH on a personal goal. Friends verify it on-chain, and you win your stake back or lose it.' },
  { id: 'codeforge-ide', kite: 'f-black', title: 'CodeForge IDE', tag: 'Cloud IDE', href: 'https://github.com/KirtanUgreja/CodeForge-IDE',
    text: 'A code editor in the browser: workspaces backed by GitHub, a Docker container for each language, real-time collaboration and an AI assistant.' },
  { id: 'claude-bootstrap', kite: 'claude-bootstrap', title: 'claude-bootstrap', tag: 'Command-line tool', href: 'https://github.com/KirtanUgreja/claude-bootstrap',
    text: 'One command that sets up any project folder for Claude Code.' },
];

// the home page shows the top of the list; the rest are on /work
export const selected = projects.slice(0, 3).map((p) => p.id);

// What I'm open to, said the same way on every page. **…** marks the words to highlight.
export const openTo = 'Open to **custom software projects**, to **building your idea**, and to **joining your startup as technical co-founder**.';

export const work = {
  title: "Things I've launched,",
  titleEm: 'from a rooftop in Gujarat.',
  lead: "My jobs first, then my projects, with the live and most unusual ones at the top. Most of the code is on GitHub. For the private ones, email me and I'll tell you more.",
  experience: 'Experience',
  projects: 'Projects',
  home: 'Selected work',
  more: 'See all my work',
  closed: 'The code is private.',
  ask: 'Email me for details',
};

// the Work page shows these first; Swarvani links to its own page
export const experience = [
  { when: 'Jun 2026 to now', title: 'Swarvani AI', role: 'Co-founder, product and technology', href: '/startup', text: 'I build the whole product: the AI, the web app, the cloud infrastructure and security.' },
  { when: 'Oct 2025 to Jan 2026', title: "CognizanceX'26 website", role: 'Frontend lead, CHARUSAT University', text: "Led the frontend of the official website for CHARUSAT's tech fest, which listed more than 30 events." },
  { when: 'May to Jun 2025', title: 'Sentiimenta AI', role: 'Automation architect and developer, internship', text: 'Built AI automation workflows for D2C brands with n8n, custom APIs and LLMs.' },
];

// newest first
export const education = [
  { when: '2024 to 2027', degree: 'B.Tech in Computer Engineering', school: 'CHARUSAT University, Gujarat', text: 'Focus on AI, automation and web technologies. I graduate in 2027.' },
  { when: '2021 to 2024', degree: 'Diploma in Computer Science and Engineering', school: 'Parul University (PIETDS), Gujarat', text: '' },
];

// The startup page (/startup). From the deck and swarvani.com, without numbers or the raise.
export const startup = {
  name: 'Swarvani AI',
  kite: 'swarvani',
  sub: 'The startup I co-founded in June 2026, in Gujarat, India',
  line: 'A client meeting should end with something to click.',   // from the deck; the page's punch line
  punch: 'A client meeting should end with',
  punchEm: 'something to click.',
  what: 'Swarvani listens to a client meeting and builds a clickable prototype of the app while the client is still talking. When the meeting ends, it writes the scope.',
  problem: 'Today a client explains an idea, someone types up notes, someone drafts a scope and a designer makes mockups. The client sees something days later, and details get lost on the way.',
  steps: [
    { title: 'It listens', text: 'It transcribes the meeting as people speak, in Hindi, Gujarati, English or a mix, and picks out the requirements.' },
    { title: 'It builds', text: "AI agents build the web app page by page while the meeting goes on, with sample data that suits the client's business." },
    { title: 'It writes the scope', text: 'When the meeting ends, the agency gets a written scope and a private link to send.' },
  ],
  who: 'Software agencies and firms that build custom software. Every new client project starts with these meetings. We start in India, where client meetings often mix English with Hindi or Gujarati.',
  status: [
    { k: 'Started', v: 'June 2026' },
    { k: 'Public beta', v: 'August to October 2026' },
    { k: 'Now', v: 'Invite only: agencies book a demo on swarvani.com' },
    { k: 'Next', v: 'Pilots with software agencies' },
    { k: 'Full-time', v: 'I work on Swarvani full-time after I graduate in 2027' },
  ],
  team: [
    { name: 'Kirtan Ugreja', role: 'Co-founder, product and technology', text: 'Builds the whole product: the AI, the web app, cloud infrastructure and security. Drives the roadmap and technical decisions.', href: 'https://www.linkedin.com/in/kirtan-ugreja/' },
    { name: 'Dhrumil Patel', role: 'Co-founder, business and growth', text: 'Drives go-to-market: market research, customer outreach, pricing and partnerships.', href: '' },
  ],
  deckText: "If you'd like our pitch deck, ask and I'll send it.",
  deckLabel: 'Request the pitch deck',
  deckSubject: 'Swarvani pitch deck',
  href: 'https://www.swarvani.com',
  hrefLabel: 'swarvani.com',
};

export const contact = {
  title: 'Contact',
  punch: 'Cut the string.',
  punchEm: 'Catch my email.',
  lead: 'Email is the quickest way to reach me.',
  open: openTo,
  idle: "Cutting the kite's string copies my address, and so does the Copy email button.",
  idleNarrow: "Swipe across the kite's string to copy my address, or use the Copy email button.",
};

export const footer = {
  line: 'Email me about **custom software projects**, **an idea you want built** or **a technical co-founder for your startup**.',
  credit: 'The kites were modelled in Blender and fly with three.js.',
  year: 2026,
  swarvaniHref: 'https://www.swarvani.com',
};

// the kite game: one question an investor might ask on each kite; cutting it shows the answer
export const game = {
  title: 'Five kites,',
  titleEm: 'five questions.',
  text: 'Each kite carries a question about me. Cut its string to read my answer.',
  facts: [
    { id: 'working', kite: 'swarvani', q: 'What are you working on?', title: 'Swarvani AI, my startup.', text: 'It builds a clickable prototype of an app while the client is still describing it. I build the product.', href: '/startup', linkLabel: 'About Swarvani' },
    { id: 'shipped', kite: 'd-design', q: 'What have you shipped?', title: 'Open-source tools, apps and a live website.', text: 'The biggest open-source one is d-design, an AI deck maker with more than 250 commits. blunder.guru, a free chess-review site, is live now.', href: '/work', linkLabel: 'See my work' },
    { id: 'pace', kite: 'f-yellow', q: 'How fast do you work?', title: '2,427 GitHub contributions in a year.', text: 'From December 2025 to December 2026.', href: 'https://github.com/KirtanUgreja', linkLabel: 'GitHub' },
    { id: 'who', kite: 'f-sky', q: 'Who are you?', title: 'A Computer Engineering student in Gujarat.', text: 'A diploma from Parul University (2021 to 2024), now a B.Tech at CHARUSAT University, graduating in 2027. Before Swarvani I built AI automations at Sentiimenta AI.' },
    { id: 'reach', kite: 'f-purple', q: 'How do I reach you?', title: 'ugrejakirtan0@gmail.com', text: "Or on LinkedIn. I'm open to **custom software projects**, to **building your idea**, and to **joining your startup as technical co-founder**.", href: '/contact', linkLabel: 'Contact' },
  ] satisfies Fact[],
};
