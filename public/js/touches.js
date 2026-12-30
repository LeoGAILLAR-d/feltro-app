import { langue } from './langue.js';

const CLASSES = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11 };
const AZERTY = { KeyA: 'Q', KeyW: 'Z' };

export class Touches {
  constructor() {
    this.lettres = Object.entries(CLASSES).sort((a, b) => a[1] - b[1]).map(([c]) => (langue === 'fr' && AZERTY[c]) || c.slice(3));
    this.pret = navigator.keyboard?.getLayoutMap?.().then((m) => {
      this.lettres = Object.entries(CLASSES).sort((a, b) => a[1] - b[1]).map(([c]) => (m.get(c) || c.slice(3)).toUpperCase());
    }).catch(() => {}) ?? Promise.resolve();
  }
  classe(code) { return CLASSES[code]; }
}
