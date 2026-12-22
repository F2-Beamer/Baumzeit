// Kleine Zeichenhilfen für die prozeduralen SVGs (Zufall, Farben, Pfade).

export function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mischt zwei Farben (#rrggbb); t = 0 ergibt a, t = 1 ergibt b. */
export function mix(a, b, t) {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  let out = '#';
  for (const shift of [16, 8, 0]) {
    const from = (x >> shift) & 255;
    const to = (y >> shift) & 255;
    out += Math.round(from + (to - from) * t).toString(16).padStart(2, '0');
  }
  return out;
}

// Kurzschreibweise mit einer Nachkommastelle: 0.5 → .5, -0.5 → -.5
const num = (v) => {
  const tenths = Math.round(v * 10);
  const abs = Math.abs(tenths);
  const whole = Math.floor(abs / 10);
  const rest = abs % 10;
  return (tenths < 0 ? '-' : '') + (whole || !rest ? whole : '') + (rest ? '.' + rest : '');
};

/** Sammelt viele Teilformen in einem einzigen, kompakten Pfad (relative Koordinaten). */
export class Pen {
  constructor() { this.d = ''; this.last = ''; this.x = 0; this.y = 0; }

  rel(cmd, points) {
    // Trennzeichen entfallen vor einem Minus, gleiche Befehle werden zusammengefasst.
    let out = this.last === cmd ? '' : cmd;
    for (const [x, y] of points) {
      for (const n of [num(x - this.x), num(y - this.y)]) {
        out += (out === cmd || n[0] === '-' ? '' : ' ') + n;
      }
    }
    this.last = cmd;
    this.d += out;
    // Gerundete Position mitführen, damit sich Rundungsfehler nicht summieren.
    const [ex, ey] = points[points.length - 1];
    this.x += Math.round((ex - this.x) * 10) / 10;
    this.y += Math.round((ey - this.y) * 10) / 10;
    return this;
  }

  move(x, y) {
    this.x = Math.round(x * 10) / 10;
    this.y = Math.round(y * 10) / 10;
    this.last = '';
    this.d += 'M' + num(x) + ' ' + num(y);
    return this;
  }

  line(x, y) { return this.rel('l', [[x, y]]); }
  quad(cx, cy, x, y) { return this.rel('q', [[cx, cy], [x, y]]); }
  close() { this.last = ''; this.d += 'z'; return this; }

  fill(color, attrs = '') {
    return this.d ? `<path d="${this.d}" fill="${color}"${attrs}/>` : '';
  }

  stroke(color, width, attrs = '') {
    return this.d
      ? `<path d="${this.d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${attrs}/>`
      : '';
  }
}

/** Kleiner runder Punkt. */
export function dot(pen, x, y, r) {
  pen.move(x - r, y).quad(x - r, y - r, x, y - r).quad(x + r, y - r, x + r, y)
    .quad(x + r, y + r, x, y + r).quad(x - r, y + r, x - r, y).close();
}

/** Spitz zulaufendes Blatt bzw. Halm von (x, y) in Richtung angle. */
export function blade(pen, x, y, angle, length, width, bend = 0) {
  const tx = x + Math.cos(angle) * length;
  const ty = y + Math.sin(angle) * length;
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);
  const mx = (x + tx) / 2 + nx * bend;
  const my = (y + ty) / 2 + ny * bend;
  pen.move(x, y)
    .quad(mx + nx * width, my + ny * width, tx, ty)
    .quad(mx - nx * width, my - ny * width, x, y)
    .close();
}
