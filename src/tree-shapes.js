// Wuchsformen der Baumarten. Koordinaten der Baupläne: x ab Stammmitte,
// y als Höhe über dem Boden, jeweils für den ausgewachsenen Baum (Stufe 4).

import { Pen, blade, dot, mix } from './draw.js';

const TAU = Math.PI * 2;
const BASE = 132;
const SNOW = '#f6fbfe';
const GROWTH = { 2: 0.6, 3: 0.82, 4: 1 };

// limbs:  [x0, y0, Kontrollpunkt x, y, x1, y1, Breite unten, Breite oben]
// clumps: [x, y, Radius x, Radius y, Ebene 0 hinten … 2 vorn, ab Stufe]
const PLANS = {
  eiche: {
    edge: { lobes: 9, bulge: 1.42, inner: 0.86 }, leaf: 3.4, leaves: 28, flare: 5,
    limbs: [
      [0, 0, -1, 18, 0, 36, 11, 8.5], [-1, 26, -9, 36, -27, 51, 6, 2.4], [1, 28, 12, 37, 28, 55, 6, 2.2],
      [0, 34, -4, 52, -10, 74, 6.5, 2], [1, 34, 8, 52, 12, 72, 5.5, 1.8], [-15, 42, -20, 42, -32, 44, 2.6, 1]
    ],
    clumps: [
      [-17, 65, 16, 13, 0, 2], [18, 67, 16, 13, 0, 2], [0, 80, 17, 12, 0, 2], [1, 57, 12, 8, 0, 2],
      [-31, 53, 12, 9, 1, 2], [32, 56, 12, 9, 1, 2], [-20, 78, 12, 9, 1, 3], [21, 79, 12, 9, 1, 3], [1, 90, 13, 8, 1, 2],
      [-14, 66, 12, 8.5, 2, 2], [13, 69, 12, 8.5, 2, 2], [-2, 80, 11, 7.5, 2, 3], [27, 65, 8, 6, 2, 4], [-27, 63, 8, 6, 2, 4]
    ]
  },
  ahorn: {
    edge: { lobes: 12, inner: 0.9, tip: 1.2 }, leaf: 3.6, leaves: 28, flare: 2.5,
    limbs: [
      [0, 0, 0.5, 20, 0, 62, 7.5, 3], [0, 26, -5, 36, -14, 44, 3.4, 1.4], [0, 24, 6, 34, 15, 43, 3.4, 1.4]
    ],
    clumps: [
      [-13, 42, 13, 11, 0, 2], [13, 42, 13, 11, 0, 2], [-12, 72, 14, 14, 0, 2], [12, 72, 14, 14, 0, 2], [0, 88, 12, 13, 0, 2],
      [-17, 55, 12, 11, 1, 2], [17, 56, 12, 11, 1, 2], [0, 46, 12, 9, 1, 2], [-8, 82, 11, 10, 1, 3], [9, 80, 11, 10, 1, 3], [0, 92, 11, 9, 1, 3],
      [-8, 63, 12, 10, 2, 2], [9, 61, 11, 9, 2, 2], [0, 77, 11, 9, 2, 2]
    ]
  },
  kirsche: {
    edge: { lobes: 11, bulge: 1.3, inner: 0.94 }, leaf: 2, leaves: 34, flare: 3,
    limbs: [
      [0, 0, -2, 12, 0, 24, 8, 6.5], [-1, 18, -9, 32, -29, 41, 5, 1.8], [1, 19, 11, 31, 30, 43, 5, 1.8],
      [-1, 22, -6, 40, -13, 55, 4.4, 1.5], [1, 22, 7, 40, 11, 57, 4.4, 1.5]
    ],
    clumps: [
      [-20, 52, 15, 9, 0, 2], [20, 53, 15, 9, 0, 2], [0, 60, 18, 11, 0, 2],
      [-33, 43, 11, 7.5, 1, 2], [34, 45, 11, 7.5, 1, 2], [-14, 63, 13, 8, 1, 2], [15, 64, 13, 8, 1, 2], [0, 71, 12, 7, 1, 3],
      [-21, 52, 11, 6.5, 2, 3], [22, 54, 11, 6.5, 2, 3], [0, 58, 12, 7, 2, 2], [-4, 47, 8, 4.5, 2, 4]
    ]
  },
  ulme: {
    edge: { lobes: 12, bulge: 1.32, inner: 0.9 }, leaf: 3, leaves: 24, flare: 3.5,
    limbs: [
      [0, 0, 0.5, 14, 0, 30, 8.5, 7], [-1.5, 26, -5, 52, -23, 76, 5, 1.6], [1.5, 26, 6, 52, 24, 77, 5, 1.6],
      [-0.5, 28, -3, 60, -8, 86, 4.2, 1.4], [0.5, 28, 4, 60, 9, 88, 4.2, 1.4], [-9, 52, -18, 60, -31, 64, 2, 0.8], [9, 52, 19, 61, 32, 65, 2, 0.8]
    ],
    clumps: [
      [-20, 78, 15, 10, 0, 2], [20, 79, 15, 10, 0, 2], [0, 88, 17, 11, 0, 2],
      [-32, 69, 9.5, 8, 1, 2], [33, 70, 9.5, 8, 1, 2], [-14, 91, 13, 9, 1, 2], [15, 92, 13, 9, 1, 2], [0, 99, 12, 7, 1, 3],
      [-21, 80, 11, 7.5, 2, 3], [22, 81, 11, 7.5, 2, 3], [0, 85, 12, 7.5, 2, 2]
    ],
    strands: { from: [[-38, 66], [-32, 62], [-24, 71], [38, 67], [32, 63], [25, 72]], length: 13, gap: 3, leaf: 3 }
  },
  birke: {
    edge: { lobes: 9, bulge: 1.34, inner: 0.84 }, leaf: 2.6, leaves: 32, flare: 1.2, airy: true,
    limbs: [
      [0, 0, -1.5, 45, 0.5, 98, 5, 1.2]
    ],
    twigs: [
      [0, 34, -8, 48, -14, 55], [0, 40, 8, 53, 15, 58], [0, 54, -7, 66, -12, 73], [0, 60, 7, 72, 12, 77], [0, 74, -4, 84, -7, 90]
    ],
    clumps: [
      [-11, 62, 8, 7, 0, 2], [11, 66, 8, 7, 0, 2], [0, 80, 9, 9, 0, 2],
      [-15, 54, 7, 6, 1, 2], [16, 57, 7, 6, 1, 2], [-11, 76, 8, 7, 1, 2], [11, 80, 7.5, 7, 1, 2], [0, 98, 6.5, 8, 1, 2],
      [-5, 67, 6.5, 5, 2, 3], [6, 72, 6, 5, 2, 3], [-3, 88, 7, 6, 2, 2]
    ],
    strands: { from: [[-20, 52], [-15, 49], [-9, 57], [-17, 72], [20, 55], [15, 52], [9, 61], [17, 76], [-4, 62], [5, 66]], length: 20, gap: 3.1, leaf: 2.7 }
  }
};

// Halbe Blattumrisse [Länge, Breite], gespiegelt zum ganzen Blatt.
const LEAVES = {
  eiche: { round: true, half: [[0, 0.05], [0.16, 0.2], [0.27, 0.1], [0.4, 0.33], [0.52, 0.15], [0.67, 0.36], [0.79, 0.17], [0.93, 0.2]] },
  birke: { half: [[0, 0.04], [0.16, 0.34], [0.34, 0.3], [0.44, 0.31], [0.62, 0.17], [0.82, 0.07]] },
  ahorn: { half: [[0, 0.03], [0.05, 0.3], [0.2, 0.25], [0.32, 0.56], [0.44, 0.3], [0.62, 0.48], [0.62, 0.18], [0.8, 0.17]] },
  kirsche: { round: true, half: [[0, 0.04], [0.2, 0.2], [0.45, 0.27], [0.7, 0.19], [0.88, 0.07]] },
  ulme: { half: [[0, 0.06], [0.14, 0.24], [0.28, 0.27], [0.32, 0.34], [0.5, 0.3], [0.54, 0.34], [0.72, 0.2], [0.76, 0.22], [0.9, 0.07]] }
};

function leafShape(pen, kind, x, y, angle, size) {
  const { half, round } = LEAVES[kind];
  const cos = Math.cos(angle) * size;
  const sin = Math.sin(angle) * size;
  const outline = half.concat([[1, 0]], half.slice().reverse().map(([a, b]) => [a, -b]));
  const pts = outline.map(([a, b]) => [x + a * cos - b * sin, y + a * sin + b * cos]);
  pen.move(...pts[0]);
  if (round) {
    for (let i = 1; i < pts.length - 1; i += 1) {
      const last = i === pts.length - 2;
      const end = last ? pts[i + 1] : [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
      pen.quad(...pts[i], ...end);
    }
  } else {
    pts.slice(1).forEach((p) => pen.line(...p));
  }
  pen.close();
}

/** Laubbüschel mit gewelltem (bulge) oder gezacktem (tip) Rand. */
function clump(pen, x, y, rx, ry, edge, rnd) {
  const n = Math.max(6, Math.round(edge.lobes * Math.min(1, 0.55 + rx / 26)));
  const start = rnd() * TAU;
  const notch = [];
  for (let i = 0; i < n; i += 1) {
    const a = start + ((i + (rnd() - 0.5) * 0.45) / n) * TAU;
    notch.push([a, edge.inner + rnd() * 0.14]);
  }
  const at = (a, r) => [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r];
  pen.move(...at(...notch[0]));
  for (let i = 0; i < n; i += 1) {
    const next = i + 1 < n ? notch[i + 1] : [notch[0][0] + TAU, notch[0][1]];
    const mid = (notch[i][0] + next[0]) / 2;
    if (edge.tip) pen.line(...at(mid, edge.tip + (rnd() - 0.5) * 0.16)).line(...at(...next));
    else pen.quad(...at(mid, edge.bulge + (rnd() - 0.5) * 0.18), ...at(...next));
  }
  pen.close();
}

/** Verjüngter Ast entlang einer Kurve; from/to wählen einen Streifen der Breite (0…1). */
function limb(pen, [x0, y0, cx, cy, x1, y1, w0, w1], from = 0, to = 1) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  const wm = (w0 + w1) / 2;
  const p = (x, y, w, t) => [x - nx * w * (t - 0.5), y - ny * w * (t - 0.5)];
  pen.move(...p(x0, y0, w0, from))
    .quad(...p(cx, cy, wm, from), ...p(x1, y1, w1, from))
    .line(...p(x1, y1, w1, to))
    .quad(...p(cx, cy, wm, to), ...p(x0, y0, w0, to))
    .close();
}

function barkMarks(species, trunkAt, width, height, rnd) {
  const pen = new Pen();
  const count = { eiche: 9, ulme: 8, ahorn: 5, kirsche: 6, birke: 13 }[species];
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.3 + rnd() * 0.5) / count;
    const [x, y] = trunkAt(t * height);
    if (species === 'birke') {
      const side = rnd() < 0.5 ? -1 : 1;
      const w = width * (1 - t * 0.7);
      blade(pen, x + side * w * 0.5, y, side > 0 ? Math.PI : 0, w * (0.4 + rnd() * 0.4), 0.5 + rnd() * 0.45);
    } else if (species === 'kirsche') {
      const w = width * (0.35 + rnd() * 0.3);
      blade(pen, x - w * 0.6, y, 0.08, w, 0.4);
    } else {
      const off = (rnd() - 0.5) * width * 0.6;
      blade(pen, x + off, y, -Math.PI / 2 + (rnd() - 0.5) * 0.35, 4 + rnd() * 3, 0.45);
    }
  }
  return pen;
}

/** Kahle Krone: vom Ast zu jedem früheren Laubbüschel ein Zweig, der sich fein verästelt. */
function bareCrown(species, plan, limbs, clumps, g, rnd, snow, X, Y) {
  const boughs = new Pen();
  const twigs = new Pen();
  const drifts = new Pen();
  const along = (l, t) => {
    const u = 1 - t;
    return [u * u * l[0] + 2 * u * t * l[2] + t * t * l[4], u * u * l[1] + 2 * u * t * l[3] + t * t * l[5]];
  };
  const wood = limbs.concat((plan.twigs || []).map((t) => (
    [X(t[0], t[1]), Y(t[1]), X(t[2], t[3]), Y(t[3]), X(t[4], t[5]), Y(t[5]), 1, 0.5]
  )));
  const anchors = wood.flatMap((l) => [0.55, 0.75, 0.96].map((t) => along(l, t)));

  // Schnee liegt nur auf Ästen, die flach genug sind.
  limbs.slice(1).forEach((l) => {
    const [ax, ay] = along(l, 0.25);
    if (Math.abs(l[4] - ax) < Math.abs(l[5] - ay) * 0.35) return;
    const lift = (l[6] + l[7]) * 0.2;
    drifts.move(ax, ay - lift).quad(l[2] * 0.6 + l[4] * 0.4, l[3] * 0.6 + l[5] * 0.4 - lift, l[4], l[5] - l[7] * 0.4);
  });

  clumps.forEach((c) => {
    let from = anchors[0];
    let best = Infinity;
    anchors.forEach((a) => {
      const distance = Math.hypot(a[0] - c.x, a[1] - c.y) + (a[1] < c.y ? 30 : 0);
      if (distance < best) { best = distance; from = a; }
    });
    const bend = (rnd() - 0.5) * 4;
    boughs.move(...from).quad((from[0] + c.x) / 2 + bend, (from[1] + c.y) / 2 + 1.5, c.x, c.y);
    if (Math.abs(c.x - from[0]) > 5) {
      drifts.move((from[0] + c.x) / 2 + bend * 0.5, (from[1] + c.y) / 2 + 0.2).line(c.x, c.y - 0.7);
    }
    const heading = Math.atan2((c.y - from[1]) - 6 * g, c.x - from[0]);
    for (let i = 0; i < 5; i += 1) {
      const angle = heading + (i - 2) * 0.5 + (rnd() - 0.5) * 0.3;
      const length = ((c.rx + c.ry) / 2) * (0.75 + rnd() * 0.4);
      const ex = c.x + Math.cos(angle) * length;
      const ey = c.y + Math.sin(angle) * length;
      twigs.move(c.x, c.y).quad((c.x + ex) / 2, (c.y + ey) / 2 + 1, ex, ey);
      for (const t of [0.45, 0.72]) {
        const side = angle + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.3);
        const bx = c.x + (ex - c.x) * t;
        const by = c.y + (ey - c.y) * t + 0.5;
        twigs.move(bx, by).line(bx + Math.cos(side) * length * 0.42, by + Math.sin(side) * length * 0.42);
      }
    }
  });

  if (species === 'birke') {
    plan.strands.from.forEach(([sx, sy]) => {
      const x = X(sx, sy);
      const length = plan.strands.length * g * (0.6 + rnd() * 0.4);
      twigs.move(x, Y(sy + 5)).quad(x + 0.8, Y(sy + 5) + length * 0.5, x + (rnd() - 0.5) * 2, Y(sy + 5) + length);
    });
  }
  return { boughs, twigs, drifts };
}

function broadleaf(species, look, pal, stage, rnd, snow) {
  const plan = PLANS[species];
  const g = GROWTH[stage];
  const flip = rnd() < 0.5 ? -1 : 1;
  const lean = (rnd() - 0.5) * 0.09;
  const wide = g * (0.92 + rnd() * 0.15);
  const tall = g * (0.94 + rnd() * 0.08);
  const X = (x, y) => 50 + flip * x * wide + lean * y * tall;
  const Y = (y) => BASE - y * tall;
  const girth = Math.pow(g, 1.25);

  // Stamm und Äste
  const wood = new Pen();
  const woodShade = new Pen();
  const limbs = plan.limbs.filter((l, i) => stage > 2 || i < 5).map((l, i) => {
    const wobble = i ? (rnd() - 0.5) * 5 : 0;
    return [X(l[0], l[1]), Y(l[1]), X(l[2] + wobble, l[3]), Y(l[3] + wobble * 0.6),
      X(l[4] + wobble, l[5]), Y(l[5]), l[6] * girth, l[7] * girth];
  });
  limbs.forEach((l) => { limb(wood, l); limb(woodShade, l, 0.62, 1); });
  const trunk = limbs[0];
  const half = trunk[6] / 2;
  const flare = plan.flare * girth;
  // Wurzelanlauf
  // Umlaufsinn wie bei limb(), sonst löschen sich die Flächen gegenseitig aus.
  wood.move(50 + half + flare, BASE + 0.6).quad(50 + half, BASE - 0.6, 50 + half * 0.96, BASE - 9 * g)
    .line(50 - half * 0.96, BASE - 9 * g).quad(50 - half, BASE - 0.6, 50 - half - flare, BASE + 0.6)
    .quad(50, BASE + 1.8, 50 + half + flare, BASE + 0.6).close();
  const trunkAt = (h) => {
    const t = Math.min(1, h / Math.max(1, BASE - trunk[5]));
    const u = 1 - t;
    return [u * u * trunk[0] + 2 * u * t * trunk[2] + t * t * trunk[4],
      u * u * trunk[1] + 2 * u * t * trunk[3] + t * t * trunk[5]];
  };
  const marks = barkMarks(species, trunkAt, trunk[6], (BASE - trunk[5]) * (species === 'birke' ? 0.8 : 0.95), rnd);
  const birch = species === 'birke';
  let timber = wood.fill(pal.bark)
    + woodShade.fill(mix(pal.bark, birch ? '#7f8478' : '#2c2018', birch ? 0.4 : 0.32))
    + marks.fill(birch ? '#3d3a36' : mix(pal.bark, species === 'kirsche' ? '#e6c9b4' : '#2c2018', 0.45));
  if (plan.twigs) {
    const twigs = new Pen();
    plan.twigs.forEach((t) => twigs.move(X(t[0], t[1]), Y(t[1])).quad(X(t[2], t[3]), Y(t[3]), X(t[4], t[5]), Y(t[5])));
    timber += twigs.stroke('#6e6455', (1.3 * girth).toFixed(1));
  }

  // Laub in drei Ebenen, jeweils Schatten, Grundton und Licht von links oben
  const clumps = plan.clumps.filter((c) => c[5] <= stage).map((c) => {
    const k = 0.9 + rnd() * 0.2;
    const y = c[1] + (rnd() - 0.5) * 5;
    return { x: X(c[0] + (rnd() - 0.5) * 5, y), y: Y(y), rx: c[2] * wide * k, ry: c[3] * tall * k, tier: c[4] };
  });
  if (look.bare) {
    const crown = bareCrown(species, plan, limbs, clumps, g, rnd, snow, X, Y);
    const twigColor = birch ? '#5f5148' : mix(pal.bark, '#2c2018', 0.3);
    let out = crown.twigs.stroke(twigColor, '.5') + crown.boughs.stroke(twigColor, (1.5 * girth).toFixed(1)) + timber;
    if (snow) {
      const mound = new Pen();
      mound.move(50 - half - flare - 3, BASE + 1.4).quad(50, BASE - 4 * g, 50 + half + flare + 3, BASE + 1.4).close();
      out += crown.drifts.stroke(SNOW, (1.5 * g).toFixed(1)) + mound.fill(SNOW);
    }
    return out;
  }

  const [c0, c1, c2, c3] = pal.c;
  const tones = [
    { shade: mix(pal.dark, '#16261d', 0.22), base: mix(pal.dark, c0, 0.45), light: c0 },
    { shade: mix(pal.dark, c0, 0.35), base: mix(c0, c1, 0.6), light: mix(c1, c2, 0.6) },
    { shade: mix(pal.dark, c0, 0.75), base: mix(c1, c2, 0.35), light: mix(c2, c3, 0.55) }
  ];
  const foliage = tones.map((tone, tier) => {
    const shade = new Pen();
    const base = new Pen();
    const light = new Pen();
    const snowPen = new Pen();
    clumps.filter((c) => c.tier === tier).forEach((c) => {
      clump(shade, c.x + c.rx * 0.08, c.y + c.ry * 0.2, c.rx, c.ry, plan.edge, rnd);
      clump(base, c.x, c.y, c.rx * 0.97, c.ry * 0.94, plan.edge, rnd);
      if (tier) clump(light, c.x - c.rx * 0.22, c.y - c.ry * 0.3, c.rx * 0.6, c.ry * 0.5, plan.edge, rnd);
      if (snow) clump(snowPen, c.x - c.rx * 0.05, c.y - c.ry * 0.68, c.rx * 0.74, c.ry * 0.34, { lobes: 8, bulge: 1.25, inner: 0.9 }, rnd);
    });
    return shade.fill(tone.shade) + base.fill(tone.base) + light.fill(tone.light) + snowPen.fill(SNOW, ' opacity=".93"');
  });

  // Einzelne Blätter lösen den Rand auf und geben der Krone Struktur.
  const bright = new Pen();
  const deep = new Pen();
  const loose = new Pen();
  const leafCount = Math.round(plan.leaves * (0.45 + g * 0.55));
  for (let i = 0; i < leafCount; i += 1) {
    const c = clumps[Math.floor(rnd() * clumps.length)];
    const a = rnd() * TAU;
    const size = plan.leaf * (0.8 + rnd() * 0.5) * Math.sqrt(g);
    const kind = i % 3;
    const r = kind === 0 ? 1.02 + rnd() * 0.14 : 0.25 + rnd() * 0.6;
    const x = c.x + Math.cos(a) * c.rx * r + (kind === 1 ? -c.rx * 0.15 : 0);
    const y = c.y + Math.sin(a) * c.ry * r + (kind === 1 ? -c.ry * 0.2 : 0);
    blade([loose, bright, deep][kind], x, y, kind === 0 ? a + (rnd() - 0.5) : rnd() * Math.PI, size, size * 0.34);
  }

  let hanging = '';
  if (plan.strands) {
    const s = plan.strands;
    const lines = new Pen();
    const hangLeaves = new Pen();
    s.from.filter((p, i) => stage > 2 || i % 2 === 0).forEach(([sx, sy]) => {
      const x = X(sx + (rnd() - 0.5) * 3, sy);
      const y = Y(sy + 4);
      const len = s.length * g * (0.7 + rnd() * 0.5);
      const drift = Math.sign(x - 50) * (0.5 + rnd() * 2);
      lines.move(x, y).quad(x + drift, y + len * 0.4, x + drift, y + len);
      const steps = Math.floor(len / s.gap);
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        blade(hangLeaves, x + drift * Math.min(1, t * 1.4), y + len * t, Math.PI / 2 + (i % 2 ? 0.75 : -0.75), s.leaf * Math.sqrt(g) * (1.05 - t * 0.25), s.leaf * 0.32);
      }
    });
    hanging = lines.stroke(mix(pal.dark, '#6e6455', 0.4), '.5') + hangLeaves.fill(mix(c1, c2, 0.3));
  }

  let fallen = '';
  if (look.litter && !snow && stage > 2) {
    const petals = new Pen();
    for (let i = 0; i < 11; i += 1) blade(petals, 50 + (rnd() - 0.5) * 62, BASE + rnd() * 3, rnd() * TAU, 1.8, 0.6);
    fallen = petals.fill(c2);
  }

  let fruit = '';
  if (look.fruit && stage > 2) {
    const cherries = new Pen();
    for (let i = 0; i < 16; i += 1) {
      const c = clumps[(i * 5) % clumps.length];
      const x = c.x + (rnd() - 0.5) * c.rx * 1.3;
      const y = c.y + (rnd() - 0.2) * c.ry * 0.9;
      dot(cherries, x, y, 1.15);
      dot(cherries, x + 2.1, y + 0.7, 1.15);
    }
    fruit = cherries.fill('#c4283a');
  }

  return fallen + foliage[0] + timber + hanging + loose.fill(tones[1].base)
    + foliage[1] + foliage[2] + deep.fill(tones[1].shade, ' opacity=".6"')
    + bright.fill(mix(c3, '#ffffff', look.blossom ? 0.45 : 0.12)) + fruit;
}

function conifer(pal, stage, rnd, snow) {
  const g = GROWTH[stage];
  const height = 112 * g * (0.94 + rnd() * 0.07);
  const spread = 25 * g * (0.9 + rnd() * 0.2);
  const lean = (rnd() - 0.5) * 0.04;
  const count = { 2: 6, 3: 8, 4: 10 }[stage];
  const foot = 13 * g;
  const crown = height - foot;
  const X = (y) => 50 + lean * y;

  const wood = new Pen();
  const w = 5.5 * g;
  wood.move(50 - w * 0.75, BASE + 0.6).quad(50 - w / 2, BASE - 2, 50 - w * 0.42, BASE - foot - 6)
    .line(50 + w * 0.42, BASE - foot - 6).quad(50 + w / 2, BASE - 2, 50 + w * 0.75, BASE + 0.6).close();
  let out = wood.fill(mix(pal.bark, '#2c2018', 0.15));

  // Astetagen von unten nach oben; jede hängt gezackt über die darunter.
  for (let i = 0; i < count; i += 1) {
    const t = i / count;
    const y = foot + crown * Math.pow(t, 0.93);
    const top = Math.min(height, y + crown * (1.9 / count) + 3 * g);
    const half = spread * Math.pow(1 - t, 0.85) * (0.92 + rnd() * 0.16) + 1.6 * g;
    const left = half * (0.92 + rnd() * 0.16);
    const right = half * (0.92 + rnd() * 0.16);
    const apex = [X(top), BASE - top];
    const cx = X(y);
    const teeth = Math.max(4, Math.round(half / (1.9 * g)));
    const drop = Math.min(5 * g, half * 0.32);
    const jag = [];
    for (let k = 0; k <= teeth; k += 1) jag.push(rnd());

    const bough = (pen, k, lift) => {
      const yb = BASE - y - lift;
      pen.move(...apex).quad(cx - left * 0.3 * k, yb - (top - y) * 0.32, cx - left * k, yb + drop * 0.35);
      for (let j = 0; j < teeth; j += 1) {
        const at = (u) => cx - left * k + (left + right) * k * u;
        const sag = (u) => yb + drop * (0.35 + Math.sin(u * Math.PI) * 0.75);
        const u1 = (j + 0.45) / teeth;
        const u2 = (j + 1) / teeth;
        pen.line(at(u1), sag(u1) - drop * (0.5 + jag[j] * 0.5));
        pen.line(at(u2) + (u2 - 0.5) * 1.2, sag(u2) + (j < teeth - 1 ? jag[j + 1] * drop * 0.35 : 0));
      }
      pen.quad(cx + right * 0.3 * k, yb - (top - y) * 0.32, ...apex).close();
    };

    const under = new Pen();
    bough(under, 1, -1.5 * g);
    const tier = new Pen();
    bough(tier, 0.98, 0);
    out += under.fill(mix(pal.dark, '#13241d', 0.4)) + tier.fill(mix(pal.c[0], pal.c[1], t * 0.8 + rnd() * 0.15));
    if (snow) {
      const cap = new Pen();
      bough(cap, 0.86, drop * 0.75);
      out += cap.fill(SNOW, ' opacity=".93"');
    }
  }

  if (!snow) {
    // Helle Nadelzweige auf der Lichtseite, dunkle auf der Schattenseite
    const lit = new Pen();
    const dim = new Pen();
    const sprays = Math.round(46 * g);
    for (let i = 0; i < sprays; i += 1) {
      const t = rnd() * 0.93;
      const u = rnd() * 1.75 - 1;
      if (Math.abs(u) > 0.92) continue;
      const y = foot + crown * t;
      const x = X(y) + u * spread * Math.pow(1 - t, 0.9) * 0.88;
      blade(u < 0.2 ? lit : dim, x, BASE - y, Math.PI / 2 - u * 1.0, (3 + rnd() * 2) * g, 0.55);
    }
    out += dim.fill(pal.dark, ' opacity=".7"') + lit.fill(pal.c[3], ' opacity=".75"');
  }
  return out;
}

function seedling(species, look, pal, stage, rnd, snow) {
  const h = (stage === 0 ? 11 : 29) * (0.93 + rnd() * 0.14);
  const bend = (rnd() - 0.5) * 5;
  const top = [50 + bend * 0.4, BASE - h];
  const at = (t) => [50 + bend * t * (1.4 - t), BASE - h * t];
  const stem = new Pen();
  stem.move(50, BASE).quad(50 + bend * 0.7, BASE - h / 2, ...top);
  const back = new Pen();
  const front = new Pen();
  const veins = new Pen();
  const tips = [];

  if (species === 'tanne') {
    const whorls = stage === 0 ? 2 : 6;
    for (let i = 0; i < whorls; i += 1) {
      const t = stage === 0 ? 0.55 + i * 0.4 : 0.2 + (i / whorls) * 0.8;
      const [x, y] = at(t);
      const reach = stage === 0 ? 6 : 13 * (1.12 - t);
      for (const side of [-1, 1]) {
        const angle = side > 0 ? -0.35 : Math.PI + 0.35;
        blade(back, x, y, angle, reach, 0.8, side * 0.8);
        for (let k = 1; k <= 4; k += 1) {
          const px = x + Math.cos(angle) * reach * k * 0.23;
          const py = y + Math.sin(angle) * reach * k * 0.23;
          blade(front, px, py, angle - 0.8, reach * 0.3, 0.5);
          blade(back, px, py, angle + 0.8, reach * 0.3, 0.5);
        }
        if (i % 2) tips.push([x + side * reach * 0.5, y - reach * 0.25]);
      }
    }
    blade(front, top[0], top[1] + 2, -Math.PI / 2, 6, 0.8);
  } else {
    const spots = stage === 0
      ? [[0.75, -1, 9], [0.8, 1, 9]]
      : [[0.36, -1, 11], [0.48, 1, 12.5], [0.64, -1, 13], [0.76, 1, 12], [0.92, -1, 10], [0.97, 1, 10]];
    spots.forEach(([t, side, full], i) => {
      let size = full;
      const [x, y] = at(t);
      if (look.bare) size *= 0.5;
      const up = 0.3 + t * 0.35 + rnd() * 0.3;
      const angle = side > 0 ? -up : Math.PI + up;
      const len = size * (0.92 + rnd() * 0.18);
      const sx = x + Math.cos(angle) * 1.8;
      const sy = y + Math.sin(angle) * 1.8;
      if (look.bare) {
        // Im Winter bleiben nur Zweige mit Knospen.
        stem.move(x, y).line(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
        tips.push([x + Math.cos(angle) * len * 0.6, y + Math.sin(angle) * len * 0.6 - 0.9]);
        return;
      }
      stem.move(x, y).line(sx, sy);
      leafShape(i % 2 ? back : front, species, sx, sy, angle, len);
      veins.move(sx, sy).line(sx + Math.cos(angle) * len * 0.8, sy + Math.sin(angle) * len * 0.8);
      if (i > spots.length - 4) tips.push([x + Math.cos(angle) * len * 0.55, y + Math.sin(angle) * len * 0.55 - 1.4]);
    });
    if (stage === 1 && !look.bare) leafShape(front, species, top[0], top[1], -Math.PI / 2 + bend * 0.05, 10);
  }

  // Junge Kirschen tragen grüne Blätter, erst die Krone blüht.
  const c = look.blossom ? ['#6d8a55', '#7f9d63', '#98b47b', '#b3c999'] : pal.c;
  let out = stem.stroke(species === 'birke' ? '#8f7f69' : mix(pal.bark, c[1], stage === 0 ? 0.7 : 0.25), stage === 0 ? '1.3' : '1.7')
    + back.fill(c[0]) + front.fill(c[1]) + veins.stroke(c[3], '.45', ' opacity=".8"');
  if (snow) {
    const caps = new Pen();
    tips.forEach(([x, y]) => clump(caps, x, y, look.bare ? 2 : 3.4, look.bare ? 0.7 : 1.2, { lobes: 6, bulge: 1.2, inner: 0.95 }, rnd));
    out += caps.fill(SNOW, ' opacity=".93"');
  }
  return out;
}

/** Baum ohne Rahmen; look stammt aus treeLook(), stage 0 bis 4. */
export function drawTree(species, look, stage, rnd, snow) {
  const { pal } = look;
  // Leichte Farbabweichung je Baum: mal kühler, mal wärmer.
  const warm = rnd();
  const tint = (color) => mix(color, look.tint[warm < 0.5 ? 0 : 1], Math.abs(warm - 0.5) * 0.2);
  const own = look.blossom ? pal : { ...pal, c: pal.c.map(tint), dark: tint(pal.dark) };
  if (stage < 2) return seedling(species, look, own, stage, rnd, snow);
  return species === 'tanne' ? conifer(own, stage, rnd, snow) : broadleaf(species, look, own, stage, rnd, snow);
}
