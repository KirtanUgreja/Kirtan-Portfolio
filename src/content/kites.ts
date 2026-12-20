// Which kites fly on which page. On wide screens they fill the empty margins beside the column (left and
// right canvases, fixed behind the page); on phones only `inline` shows, one kite above the text.
// at: [from the left, from the top] of the margin; size: sail height as a share of the screen height.
import type { KiteSpec } from '@/kite/stage';

export type Sky = { left: KiteSpec[]; right: KiteSpec[] };

const NONE: Sky = { left: [], right: [] };

// after a cut on the contact page, these go up in turn
const SPARE = ['f-yellow', 'f-sky', 'f-purple', 'f-lime', 'f-orange', 'f-white', 'f-red'];

export const SKY: Record<string, Sky> = {
  // home: my kite near, three more far off
  '/': {
    right: [
      { id: 'mine', design: 'f-red', at: [0.46, 0.3], size: 0.27, turn: -20 },
      { id: 'r-far', design: 'f-sky', at: [0.8, 0.1], size: 0.085, far: 0.85, turn: 12 },
    ],
    left: [
      { id: 'l-mid', design: 'f-yellow', at: [0.5, 0.2], size: 0.15, far: 0.45, turn: 16 },
      { id: 'l-far', design: 'f-purple', at: [0.24, 0.5], size: 0.085, far: 0.85, turn: -12 },
    ],
  },
  // work: the projects' own kites
  '/work': {
    right: [
      { id: 'd-design', design: 'd-design', at: [0.5, 0.28], size: 0.22, turn: -18 },
      { id: 'jev-mail', design: 'jev-mail', at: [0.8, 0.08], size: 0.09, far: 0.8, turn: 10 },
    ],
    left: [
      { id: 'shipsafe', design: 'shipsafe', at: [0.52, 0.22], size: 0.15, far: 0.4, turn: 16 },
      { id: 'commitchain', design: 'commitchain', at: [0.26, 0.52], size: 0.09, far: 0.8, turn: -10 },
    ],
  },
  // startup: one startup, one kite
  '/startup': {
    right: [{ id: 'swarvani', design: 'swarvani', at: [0.46, 0.3], size: 0.27, turn: -20 }],
    left: [],
  },
  // contact: cut its string and my email is copied
  '/contact': {
    right: [{ id: 'mail', design: 'f-red', at: [0.46, 0.3], size: 0.27, turn: -20, cut: true, next: SPARE }],
    left: [{ id: 'l-far', design: 'f-sky', at: [0.4, 0.2], size: 0.085, far: 0.85, turn: 12 }],
  },
};

export const skyFor = (path: string): Sky => SKY[path] ?? NONE;

// one kite above the text on phones and narrow windows
export const INLINE: Record<'home' | 'startup' | 'contact', KiteSpec> = {
  home: { id: 'mine', design: 'f-red', at: [0.5, 0.42], size: 0.6, turn: -20 },
  startup: { id: 'swarvani', design: 'swarvani', at: [0.5, 0.42], size: 0.6, turn: -20 },
  contact: { id: 'mail', design: 'f-red', at: [0.5, 0.36], size: 0.5, turn: -20, cut: true, next: SPARE },
};
