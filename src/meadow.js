// Gras und Wiesenblumen: am einzelnen Baum und auf der Waldwiese.

import { Pen, blade, mulberry32 } from './draw.js';

const TAU = Math.PI * 2;

// petals zeichnet die Blütenblätter in Radius r um (x, y).
const FLOWERS = [
  {
    name: 'margerite', color: '#fdfcf4', heart: '#edb93c', heartSize: 0.34, size: 1,
    petals(pen, x, y, r, turn) {
      for (let i = 0; i < 9; i += 1) blade(pen, x, y, turn + (i / 9) * TAU, r, r * 0.32);
    }
  },
  {
    name: 'mohn', color: '#d9503f', heart: '#3b2c33', heartSize: 0.27, size: 1.05,
    petals(pen, x, y, r, turn) {
      for (let i = 0; i < 4; i += 1) {
        const a = turn + (i / 4) * TAU;
        const at = (da, k) => [x + Math.cos(a + da) * r * k, y + Math.sin(a + da) * r * k];
        pen.move(x, y).quad(...at(-0.95, 1.15), ...at(-0.32, 1))
          .quad(...at(0, 0.86), ...at(0.32, 1)).quad(...at(0.95, 1.15), x, y).close();
      }
    }
  },
  {
    name: 'kornblume', color: '#5478cf', heart: '#38407f', heartSize: 0.32, size: 1,
    petals(pen, x, y, r, turn) {
      for (let i = 0; i < 8; i += 1) {
        const a = turn + (i / 8) * TAU;
        const at = (da, k) => [x + Math.cos(a + da) * r * k, y + Math.sin(a + da) * r * k];
        pen.move(x, y).line(...at(-0.3, 1)).line(...at(-0.08, 0.76)).line(...at(0.06, 1.08))
          .line(...at(0.16, 0.78)).line(...at(0.32, 0.96)).close();
      }
    }
  },
  {
    name: 'butterblume', color: '#f5cd3d', heart: '#c98f22', heartSize: 0.3, size: 0.78,
    petals(pen, x, y, r, turn) {
      for (let i = 0; i < 5; i += 1) blade(pen, x, y, turn + (i / 5) * TAU, r, r * 0.75);
    }
  }
];

function dot(pen, x, y, r) {
  pen.move(x - r, y).quad(x - r, y - r, x, y - r).quad(x + r, y - r, x + r, y)
    .quad(x + r, y + r, x, y + r).quad(x - r, y + r, x - r, y).close();
}

function tuft(pen, rnd, x, y, height, blades) {
  for (let i = 0; i < blades; i += 1) {
    const side = blades === 1 ? 0 : (i / (blades - 1)) * 2 - 1;
    const angle = -Math.PI / 2 + side * 0.55 + (rnd() - 0.5) * 0.25;
    const length = height * (0.65 + rnd() * 0.45) * (1 - Math.abs(side) * 0.2);
    blade(pen, x + side * height * 0.16, y, angle, length, height * 0.07, side * height * 0.1);
  }
}

/** Zeichnet Blüten gesammelt je Art: zwei Pfade pro vorkommender Art. */
function blossoms(list, rnd) {
  return FLOWERS.map((flower, kind) => {
    const petals = new Pen();
    const hearts = new Pen();
    list.filter((f) => f.kind === kind).forEach((f) => {
      const r = f.r * flower.size;
      flower.petals(petals, f.x, f.y, r, rnd() * TAU);
      dot(hearts, f.x, f.y, r * flower.heartSize);
    });
    return petals.fill(flower.color) + hearts.fill(flower.heart);
  }).join('');
}

/** Wiese am Fuß eines Baums (viewBox 0 0 100 140, Boden y = 132). */
export function meadowSVG(stage, rnd, winter) {
  if (stage <= 0) return '';
  const base = 132.5;
  const reach = 20 + stage * 6;

  if (winter) {
    const straw = new Pen();
    for (let i = 0; i < 2 + stage; i += 1) {
      const side = i % 2 ? 1 : -1;
      tuft(straw, rnd, 50 + side * (9 + rnd() * (reach - 9)), base, 6 + rnd() * 3, 3);
    }
    return '<g>' + straw.fill('#b3a67e') + '</g>';
  }

  const back = new Pen();
  const front = new Pen();
  const tufts = 5 + stage * 3;
  for (let i = 0; i < tufts; i += 1) {
    const t = (i + 0.2 + rnd() * 0.6) / tufts;
    const x = 50 + (t * 2 - 1) * reach;
    tuft(i % 2 ? front : back, rnd, x, base + (i % 2 ? 0.8 : 0), (i % 2 ? 6 : 8.5) + rnd() * 2.5, 3);
  }

  const count = [0, 0, 3, 5, 8][stage];
  const stems = new Pen();
  const list = [];
  const first = Math.floor(rnd() * 4);
  for (let i = 0; i < count; i += 1) {
    const side = i % 2 ? 1 : -1;
    const lane = (Math.floor(i / 2) + 0.25 + rnd() * 0.5) / Math.ceil(count / 2);
    const x = 50 + side * (10 + lane * (reach - 11));
    const y = base - 8 - rnd() * 6.5;
    const foot = x + (rnd() - 0.5) * 3;
    const angle = Math.atan2(y - base, x - foot);
    blade(stems, foot, base, angle, Math.hypot(x - foot, y - base), 0.55, 0.4);
    blade(stems, foot, base - 2, angle + side * 0.8, 4, 0.8);
    list.push({ x, y, r: 3 + rnd() * 0.6, kind: (first + i) % 4 });
  }

  return '<g>'
    + `<ellipse cx="50" cy="132.6" rx="${reach + 3}" ry="3.6" fill="#7fa65c" opacity=".32"/>`
    + back.fill('#5f8b4b') + stems.fill('#4f7a41')
    + (count ? '<g class="bz-bloom">' + blossoms(list, rnd) + '</g>' : '')
    + front.fill('#86ae5f') + '</g>';
}

const TILE_W = 190;
const TILE_H = 60;

/**
 * Grasbüschel und Blumen auf der Waldwiese im Ausschnitt (x, y, w, h); y ist der Horizont.
 * Jede Kachel hat ihren eigenen Zufall, damit die Wiese beim Herauszoomen gleich bleibt.
 */
export function groundCover({ x, y, w, h, winter, palette }) {
  const dark = new Pen();
  const light = new Pen();
  const stems = new Pen();
  const flowers = [];
  const cols = [Math.floor(x / TILE_W), Math.floor((x + w) / TILE_W)];
  const rows = [Math.floor(y / TILE_H), Math.floor((y + h) / TILE_H)];
  const tiles = (cols[1] - cols[0] + 1) * (rows[1] - rows[0] + 1);
  // In sehr großen Wäldern wird das Gras lichter, damit die Szene leicht bleibt.
  const thin = Math.min(1, 45 / tiles);
  const depthAt = (py) => Math.min(1, (py - y) / 160);
  const inside = (px, py) => px > x - 6 && px < x + w + 6 && py > y + 8 && py < y + h + 6;

  for (let row = rows[0]; row <= rows[1]; row += 1) {
    for (let col = cols[0]; col <= cols[1]; col += 1) {
      const rnd = mulberry32((col + 500) * 7919 + (row + 500) * 104729);
      const spot = () => [(col + rnd()) * TILE_W, (row + rnd()) * TILE_H];
      const tufts = Math.round((winter ? 2 : 14) * thin);
      for (let i = 0; i < tufts; i += 1) {
        const [px, py] = spot();
        const local = mulberry32(Math.floor(rnd() * 1e6));
        if (inside(px, py)) tuft(i % 3 ? dark : light, local, px, py, 4 + depthAt(py) * 6, 3);
      }
      if (winter || rnd() < 0.45) continue;
      // Blumen stehen in lockeren Gruppen statt gleichmäßig verteilt.
      const [gx, gy] = spot();
      const mainKind = Math.floor(rnd() * 4);
      for (let i = 0; i < 7; i += 1) {
        const px = gx + (rnd() - 0.5) * 80;
        const py = gy + (rnd() - 0.5) * 34;
        const kind = rnd() < 0.7 ? mainKind : Math.floor(rnd() * 4);
        if (!inside(px, py)) continue;
        const size = 0.55 + depthAt(py) * 0.6;
        blade(stems, px, py, -Math.PI / 2, 6 * size, 0.5);
        flowers.push({ x: px, y: py - 6 * size, r: 2.9 * size, kind });
      }
    }
  }

  return '<g class="bz-grass">' + dark.fill(palette.grass) + light.fill(palette.grassLight) + '</g>'
    + (winter
      ? ''
      : '<g class="bz-wildflowers">' + stems.fill(palette.grass) + blossoms(flowers, mulberry32(5081)) + '</g>');
}
