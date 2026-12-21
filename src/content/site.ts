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
  lead: "I build software **end to end**: the AI, the web app, the cloud setup and the security. So far I've made open-source dev tools, a pharma manufacturing ERP and blunder.guru, a chess review site that's **live now**. In 2026 I co-founded Swarvani AI.",
  game: 'Play the kite game: five questions about me, in about a minute.',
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
    text: "Free chess game review. It scores every move from brilliant to blunder and tells you why. Stockfish runs right in your browser. It works with chess.com, lichess and PGN files, and there's a browser extension too." },
  { id: 'pharma-erp', kite: 'f-orange', title: 'Pharma ERP', tag: 'Client project', closed: true,
    text: "A manufacturing ERP for a pharma company, built to GMP rules. Everything is e-signed and leaves an audit trail. You can track stock lot by lot, from goods receipt through quality checks, production and release to dispatch, and trace it if there's a recall." },
  { id: 'd-design', kite: 'd-design', title: 'd-design', tag: 'Open source', href: 'https://github.com/KirtanUgreja/d-design',
    text: 'Give it a short brief and it designs a slide deck for you, as one HTML file that works offline. It checks every slide in a real browser. 250+ commits, with tests and CI.' },
  { id: 'chess-ar', kite: 'f-white', title: 'Chess AR', tag: 'Android app', closed: true,
    text: "Point your phone at a real chessboard. It reads the board, follows the game and shows Stockfish's best move right on the board in AR. In tournament mode you can watch the game live in a browser on the same Wi-Fi." },
  { id: 'sms-gpt', kite: 'f-yellow', title: 'SMS-GPT', tag: 'AI over SMS', closed: true,
    text: 'Ask an AI anything over normal SMS, with no internet on your phone. An Android phone sits in the middle: it gets your SMS, asks an LLM and texts the answer back.' },
  { id: 'meeting-notes', kite: 'f-sky', title: 'Meeting Notes', tag: 'AI app', closed: true,
    text: "A bot that joins your Google Meet calls, transcribes them live and writes up the notes once the meeting is over. Say its name during the call and it'll answer a question or make slides." },
  { id: 'teamagent', kite: 'f-purple', title: 'teamagent', tag: 'Web app', closed: true,
    text: "One Claude Code that your whole team shares in the browser. There's a chat, Claude threads anyone can reply to, and a code editor with live cursors. It all runs on the host's machine. I built it on top of pair-vibe by Eliran Geffen." },
  { id: 'jev-mail', kite: 'jev-mail', title: 'Jev Mail', tag: 'Chrome extension, open source', href: 'https://github.com/KirtanUgreja/jev-mail',
    text: 'An AI organizer for Gmail. It labels, sorts and clears out junk in bulk, and you can undo it. No server, just your own API key.' },
  { id: 'claude-notify', kite: 'claude-notify', title: 'claude-notify', tag: 'Command-line tool, open source', href: 'https://github.com/KirtanUgreja/claude-notify',
    text: 'Plays a sound and shows a desktop notification when Claude Code is waiting for you. Works on macOS, Linux and Windows.' },
  { id: 'shipsafe', kite: 'shipsafe', title: 'ShipSafe', tag: 'Agent skills, open source', href: 'https://github.com/KirtanUgreja/shipsafe',
    text: 'Security and code quality guardrails for AI coding agents. Works with Claude Code, Cursor, Codex, Copilot, Gemini CLI and opencode.' },
  { id: 'commitchain', kite: 'commitchain', title: 'CommitChain', tag: 'Web3 app', href: 'https://github.com/KirtanUgreja/CommitChain',
    text: 'Put some ETH on a personal goal. Your friends verify on-chain whether you did it. If you did, you get your stake back. If not, you lose it.' },
  { id: 'codeforge-ide', kite: 'f-black', title: 'CodeForge IDE', tag: 'Cloud IDE', href: 'https://github.com/KirtanUgreja/CodeForge-IDE',
    text: 'A code editor that runs in your browser. Workspaces are backed by GitHub, each language gets its own Docker container, and you can code together in real time. It has an AI assistant too.' },
  { id: 'claude-bootstrap', kite: 'claude-bootstrap', title: 'claude-bootstrap', tag: 'Command-line tool', href: 'https://github.com/KirtanUgreja/claude-bootstrap',
    text: 'Run one command and your project folder is set up for Claude Code.' },
];

// the home page shows the top of the list; the rest are on /work
export const selected = projects.slice(0, 3).map((p) => p.id);

// What I'm open to, said the same way on every page. **…** marks the words to highlight.
export const openTo = "I'm open to **custom software projects**. I can also **build your idea**, or **join your startup as technical co-founder**.";

export const work = {
  title: "Things I've launched,",
  titleEm: 'from a rooftop in Gujarat.',
  lead: "Jobs first, then projects, with the live and more unusual ones on top. A lot of the code is on GitHub. If something's private, email me and I'll tell you more about it.",
  experience: 'Experience',
  projects: 'Projects',
  home: 'Selected work',
  more: 'See all my work',
  closed: "The code's private.",
  ask: 'Email me about it',
};

// the Work page shows these first; Swarvani links to its own page
export const experience = [
  { when: 'Jun 2026 to now', title: 'Swarvani AI', role: 'Co-founder, product and technology', href: '/startup', text: 'I build the whole product: the AI, the web app, the cloud side and the security.' },
  { when: 'Oct 2025 to Jan 2026', title: "CognizanceX'26 website", role: 'Frontend lead, CHARUSAT University', text: "I led the frontend of the official website for CHARUSAT's tech fest, with 30+ events on it." },
  { when: 'May to Jun 2025', title: 'Sentiimenta AI', role: 'Automation architect and developer, internship', text: 'I built AI automations for D2C brands using n8n, custom APIs and LLMs.' },
];

// newest first
export const education = [
  { when: '2024 to 2027', degree: 'B.Tech in Computer Engineering', school: 'CHARUSAT University, Gujarat', text: 'Mostly focused on AI, automation and web. I graduate in 2027.' },
  { when: '2021 to 2024', degree: 'Diploma in Computer Science and Engineering', school: 'Parul University (PIETDS), Gujarat', text: '' },
];

// The startup page (/startup). From the deck and swarvani.com, without numbers or the raise.
export const startup = {
  name: 'Swarvani AI',
  kite: 'swarvani',
  sub: 'The startup I co-founded in Gujarat, India in June 2026',
  line: 'A client meeting should end with something to click.',   // from the deck; the page's punch line
  punch: 'A client meeting should end with',
  punchEm: 'something to click.',
  what: 'Swarvani listens to a client meeting and builds a clickable prototype of the app while the client is still talking. Once the meeting is over, it writes the scope.',
  problem: 'Right now, a client explains their idea and someone takes notes. Then someone writes a scope and a designer makes mockups. The client only gets to see something days later, and details get lost on the way.',
  steps: [
    { title: 'It listens', text: 'It transcribes the meeting as people talk, in Hindi, Gujarati, English or a mix, and pulls out the requirements.' },
    { title: 'It builds', text: "AI agents build the web app page by page during the meeting, with sample data that fits the client's business." },
    { title: 'It writes the scope', text: 'After the meeting, the agency gets a written scope and a private link they can send.' },
  ],
  who: "Software agencies and companies that build custom software. Every new client project starts with a meeting like this. We're starting in India, where people often mix English with Hindi or Gujarati in the same meeting.",
  status: [
    { k: 'Started', v: 'June 2026' },
    { k: 'Public beta', v: 'August to October 2026' },
    { k: 'Now', v: 'Invite only. Agencies can book a demo on swarvani.com' },
    { k: 'Next', v: 'Pilots with software agencies' },
    { k: 'Full-time', v: "I'm going full-time on Swarvani after I graduate in 2027" },
  ],
  team: [
    { name: 'Kirtan Ugreja', role: 'Co-founder, product and technology', text: 'Builds the whole product: the AI, the web app, the cloud side and the security. Also decides the roadmap and the technical side.', href: 'https://www.linkedin.com/in/kirtan-ugreja/' },
    { name: 'Dhrumil Patel', role: 'Co-founder, business and growth', text: 'Runs go-to-market: market research, reaching out to customers, pricing and partnerships.', href: '' },
  ],
  deckText: "Want to see our pitch deck? Ask me and I'll send it over.",
  deckLabel: 'Request the pitch deck',
  deckSubject: 'Swarvani pitch deck',
  href: 'https://www.swarvani.com',
  hrefLabel: 'swarvani.com',
};

export const contact = {
  title: 'Contact',
  punch: 'Cut the string.',
  punchEm: 'Catch my email.',
  lead: 'Email is the fastest way to reach me.',
  open: openTo,
  idle: "Cut the kite's string and my email gets copied. The Copy email button does the same.",
  idleNarrow: "Swipe across the kite's string and my email gets copied. The Copy email button does the same.",
};

export const footer = {
  line: 'Need **custom software**, **an idea built** or **a technical co-founder for your startup**? Email me.',
  credit: 'Kites made in Blender, flying with three.js.',
  year: 2026,
  swarvaniHref: 'https://www.swarvani.com',
};

// the kite game: one question an investor might ask on each kite; cutting it shows the answer
export const game = {
  title: 'Five kites,',
  titleEm: 'five questions.',
  text: 'Every kite has a question about me. Cut its string to get the answer.',
  facts: [
    { id: 'working', kite: 'swarvani', q: 'What are you working on?', title: 'Swarvani AI, my startup.', text: 'It builds a clickable prototype of an app while the client is still explaining it. I build the product.', href: '/startup', linkLabel: 'About Swarvani' },
    { id: 'shipped', kite: 'd-design', q: 'What have you shipped?', title: 'Open-source tools, apps and a live website.', text: 'The biggest open-source one is d-design, an AI deck maker with 250+ commits. blunder.guru, a free chess review site, is live right now.', href: '/work', linkLabel: 'See my work' },
    { id: 'pace', kite: 'f-yellow', q: 'How fast do you work?', title: '2,427 GitHub contributions in a year.', text: 'From December 2025 to December 2026.', href: 'https://github.com/KirtanUgreja', linkLabel: 'GitHub' },
    { id: 'who', kite: 'f-sky', q: 'Who are you?', title: 'A Computer Engineering student in Gujarat.', text: "I did my diploma at Parul University (2021 to 2024). Now I'm doing a B.Tech at CHARUSAT University and I graduate in 2027. Before Swarvani I built AI automations at Sentiimenta AI." },
    { id: 'reach', kite: 'f-purple', q: 'How do I reach you?', title: 'ugrejakirtan0@gmail.com', text: "Or find me on LinkedIn. I'm open to **custom software projects**. I can also **build your idea**, or **join your startup as technical co-founder**.", href: '/contact', linkLabel: 'Contact' },
  ] satisfies Fact[],
};
