// 2-frame stick figures (start → end) drawn from joint coordinates. Side view, floor at y = 90.
// Joints: h head, n neck/shoulders, p pelvis, e/w elbow/wrist, k/a knee/ankle, t toe.
// "1" limbs are drawn solid (the moving side), "2" limbs faded (the other side).
// Props: rect (furniture), mat, db/kb at a joint, bike.

const STAND = { h: [50, 14], n: [50, 22], p: [50, 50], k1: [51, 70], a1: [50, 90], t1: [57, 90] };

const POSES = {
  glute_bridge: {
    props: [{ t: 'mat' }],
    frames: [
      { h: [14, 84], n: [22, 86], p: [50, 86], k1: [64, 68], a1: [74, 88], e1: [32, 88], w1: [42, 88] },
      { h: [14, 84], n: [22, 86], p: [48, 75], k1: [68, 66], a1: [74, 88], e1: [32, 88], w1: [42, 88] },
    ],
  },
  incline_pushup: {
    props: [{ t: 'rect', x: 78, y: 48, w: 30, h: 42 }],
    frames: [
      { h: [59, 28], n: [54, 34], p: [38, 56], k1: [27, 72], a1: [14, 90], e1: [67, 41], w1: [80, 48] },
      { h: [79, 38], n: [73, 43], p: [48, 63], k1: [32, 76], a1: [14, 90], e1: [66, 34], w1: [80, 48] },
    ],
  },
  db_rdl: {
    props: [{ t: 'db', at: 'w1' }],
    frames: [
      { ...STAND, e1: [52, 36], w1: [53, 50] },
      // hinge: hips far back, shins nearly vertical, knees only soft
      { h: [63, 25], n: [58, 30], p: [37, 50], k1: [47, 70], a1: [50, 90], t1: [57, 90], e1: [58, 45], w1: [58, 60] },
    ],
  },
  db_row: {
    props: [{ t: 'rect', x: 72, y: 58, w: 26, h: 32 }, { t: 'db', at: 'w1' }],
    frames: [
      { h: [73, 36], n: [66, 40], p: [40, 50], k1: [34, 70], a1: [26, 90], k2: [46, 70], a2: [46, 90], e2: [71, 49], w2: [76, 58], e1: [66, 55], w1: [66, 69] },
      { h: [73, 36], n: [66, 40], p: [40, 50], k1: [34, 70], a1: [26, 90], k2: [46, 70], a2: [46, 90], e2: [71, 49], w2: [76, 58], e1: [57, 29], w1: [57, 44] },
    ],
  },
  dead_bug: {
    props: [{ t: 'mat' }],
    frames: [
      { h: [22, 82], n: [30, 85], p: [58, 85], e1: [30, 71], w1: [30, 57], k1: [58, 65], a1: [72, 65], e2: [30, 71], w2: [30, 57], k2: [58, 65], a2: [72, 65] },
      { h: [22, 82], n: [30, 85], p: [58, 85], e1: [17, 81], w1: [4, 79], k1: [78, 81], a1: [98, 79], e2: [30, 71], w2: [30, 57], k2: [58, 65], a2: [72, 65] },
    ],
  },
  farmer_carry: {
    props: [{ t: 'db', at: 'w1' }],
    frames: [
      { ...STAND, k1: [50, 70], e1: [51, 36], w1: [52, 51] },
      { ...STAND, k1: [56, 70], a1: [60, 89], t1: [67, 90], k2: [46, 70], a2: [40, 88], t2: [46, 90], e1: [51, 36], w1: [52, 51] },
    ],
  },
  kb_deadlift: {
    props: [{ t: 'kb', at: 'w1' }],
    frames: [
      { h: [64, 35], n: [58, 41], p: [34, 57], k1: [52, 71], a1: [50, 90], t1: [57, 90], e1: [57, 57], w1: [55, 74] },
      { ...STAND, k1: [50, 70], e1: [52, 36], w1: [53, 51] },
    ],
  },
  db_ohp_seated: {
    props: [{ t: 'chair' }, { t: 'db', at: 'w1' }],
    frames: [
      { h: [44, 28], n: [44, 36], p: [44, 64], k1: [64, 65], a1: [64, 88], t1: [70, 89], e1: [50, 50], w1: [50, 37] },
      { h: [44, 28], n: [44, 36], p: [44, 64], k1: [64, 65], a1: [64, 88], t1: [70, 89], e1: [46, 22], w1: [47, 8] },
    ],
  },
  hip_thrust: {
    props: [{ t: 'rect', x: 0, y: 66, w: 24, h: 24 }],
    frames: [
      { h: [24, 56], n: [27, 64], p: [46, 84], k1: [64, 68], a1: [78, 88], t1: [84, 89], e1: [16, 65], w1: [6, 65] },
      { h: [22, 57], n: [26, 64], p: [54, 64], k1: [78, 64], a1: [78, 88], t1: [84, 89], e1: [16, 65], w1: [6, 65] },
    ],
  },
  prone_yt: {
    props: [{ t: 'mat' }, { t: 'rect', x: 68, y: 86, w: 12, h: 3, soft: true }],
    frames: [
      { h: [73, 82], n: [66, 86], p: [40, 87], k1: [22, 88], a1: [4, 88], e1: [80, 86], w1: [94, 85] },
      { h: [73, 82], n: [66, 86], p: [40, 87], k1: [22, 88], a1: [4, 88], e1: [80, 82], w1: [94, 77] },
    ],
  },
  side_plank_knees: {
    props: [{ t: 'mat' }],
    frames: [
      { h: [71, 69], n: [64, 75], p: [38, 87], k1: [18, 88], a1: [8, 78], e1: [64, 88], w1: [78, 88], e2: [52, 79], w2: [42, 82] },
      { h: [71, 69], n: [64, 75], p: [40, 82], k1: [18, 88], a1: [8, 78], e1: [64, 88], w1: [78, 88], e2: [52, 72], w2: [42, 79] },
    ],
  },
  bird_dog: {
    props: [{ t: 'mat' }],
    frames: [
      { h: [81, 56], n: [74, 60], p: [46, 62], e1: [74, 74], w1: [74, 88], k1: [46, 86], a1: [24, 88], e2: [74, 74], w2: [74, 88], k2: [46, 86], a2: [24, 88] },
      { h: [81, 56], n: [74, 60], p: [46, 62], e1: [88, 59], w1: [102, 58], k1: [24, 61], a1: [2, 60], e2: [74, 74], w2: [74, 88], k2: [46, 86], a2: [24, 88] },
    ],
  },
  // warm-up / cool-down
  breathing: {
    props: [{ t: 'mat' }],
    frames: [{ h: [14, 84], n: [22, 86], p: [50, 86], k1: [64, 68], a1: [74, 88], e1: [34, 80], w1: [42, 81] }],
  },
  cat_cow: {
    props: [{ t: 'mat' }],
    frames: [
      { h: [80, 69], n: [74, 61], c: [60, 44], p: [46, 62], e1: [74, 75], w1: [74, 88], k1: [46, 86], a1: [24, 88] },
      { h: [82, 53], n: [74, 60], c: [60, 72], p: [46, 62], e1: [74, 75], w1: [74, 88], k1: [46, 86], a1: [24, 88] },
    ],
  },
  childs_pose: {
    props: [{ t: 'mat' }],
    frames: [{ h: [66, 84], n: [59, 84], c: [44, 72], p: [32, 78], k1: [50, 88], a1: [30, 89], e1: [74, 86], w1: [90, 88] }],
  },
  figure_four: {
    props: [{ t: 'mat' }],
    frames: [{ h: [14, 84], n: [22, 86], p: [50, 86], k2: [64, 68], a2: [74, 88], k1: [52, 64], a1: [65, 66], e1: [36, 76], w1: [52, 70] }],
  },
  doorway_stretch: {
    props: [{ t: 'rect', x: 52, y: 4, w: 5, h: 86 }],
    frames: [{ h: [72, 14], n: [70, 22], p: [70, 50], k1: [74, 70], a1: [77, 90], t1: [84, 90], k2: [66, 70], a2: [62, 89], t2: [68, 90], e1: [58, 23], w1: [58, 9] }],
  },
  bike: {
    props: [{ t: 'bike' }],
    frames: [
      { h: [64, 25], n: [58, 31], p: [40, 52], e1: [65, 39], w1: [70, 46], k1: [58, 48], a1: [52, 66], k2: [54, 62], a2: [52, 82] },
      { h: [64, 25], n: [58, 31], p: [40, 52], e1: [65, 39], w1: [70, 46], k1: [54, 62], a1: [52, 82], k2: [58, 48], a2: [52, 66] },
    ],
  },
};

const pts = (...ps) => ps.filter(Boolean).map((p) => p.join(',')).join(' ');
const line = (cls, ...ps) => `<polyline class="${cls}" points="${pts(...ps)}"/>`;

function propSVG(pr, f) {
  switch (pr.t) {
    case 'mat':
      return '<rect class="mat" x="-4" y="88" width="128" height="2.5" rx="1"/>';
    case 'rect':
      return `<rect class="${pr.soft ? 'mat' : 'furn'}" x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" rx="2"/>`;
    case 'chair':
      return '<g class="furn-l"><line x1="34" y1="36" x2="34" y2="90"/><line x1="34" y1="67" x2="58" y2="67"/><line x1="56" y1="67" x2="56" y2="90"/></g>';
    case 'db': {
      const [x, y] = f[pr.at] || [];
      if (x == null) return '';
      return `<g class="wt"><rect x="${x - 6}" y="${y - 1}" width="12" height="2"/><rect x="${x - 7}" y="${y - 3.5}" width="3" height="7" rx="1"/><rect x="${x + 4}" y="${y - 3.5}" width="3" height="7" rx="1"/></g>`;
    }
    case 'kb': {
      const [x, y] = f[pr.at] || [];
      if (x == null) return '';
      return `<g class="wt"><circle cx="${x}" cy="${y + 9}" r="6.5"/><path d="M${x - 4} ${y + 4} Q${x} ${y - 3} ${x + 4} ${y + 4}" class="kb-h"/></g>`;
    }
    case 'bike':
      return '<g class="furn-l"><circle cx="52" cy="74" r="8"/><circle cx="82" cy="72" r="13"/><line x1="40" y1="54" x2="52" y2="74"/><line x1="52" y1="74" x2="74" y2="48"/><line x1="70" y1="46" x2="76" y2="46"/><line x1="34" y1="54" x2="46" y2="54"/><line x1="44" y1="90" x2="92" y2="90"/><line x1="52" y1="74" x2="52" y2="90"/></g>';
  }
  return '';
}

function frameSVG(f, props) {
  const back = props.filter((p) => !['db', 'kb'].includes(p.t)).map((p) => propSVG(p, f)).join('');
  const front = props.filter((p) => ['db', 'kb'].includes(p.t)).map((p) => propSVG(p, f)).join('');
  let s = back;
  if (f.e2) s += line('limb far', f.n, f.e2, f.w2);
  if (f.k2) s += line('limb far', f.p, f.k2, f.a2, f.t2);
  // torso: straight, or curved through control point c (rounded / arched back)
  s += f.c ? `<path class="limb" d="M${f.n} Q${f.c} ${f.p}"/>` : line('limb', f.n, f.p);
  if (f.k1) s += line('limb', f.p, f.k1, f.a1, f.t1);
  if (f.e1) s += line('limb', f.n, f.e1, f.w1);
  s += `<circle class="head" cx="${f.h[0]}" cy="${f.h[1]}" r="5.5"/>`;
  return s + front;
}

/** Inline SVG with start → end frames, horizontally centred in each 120-wide frame. */
export function figureSVG(id) {
  const def = POSES[id] || POSES[id?.startsWith('bike') ? 'bike' : ''];
  if (!def) return '';
  const xs = def.frames.flatMap((f) => Object.values(f).map((p) => p[0]));
  const ys = [...def.frames.flatMap((f) => Object.values(f).map((p) => p[1])), ...def.props.filter((p) => p.y != null).map((p) => p.y)];
  if (def.props.some((p) => p.t === 'bike')) ys.push(46);
  const dx = Math.round(60 - (Math.min(...xs) + Math.max(...xs)) / 2);
  // crop to the drawing so lying-down exercises are not tiny
  const top = Math.max(0, Math.min(...ys) - 9);
  const ay = Math.round((top + 92) / 2);
  const g = (f, x0) => `<g transform="translate(${x0 + dx},0)">${frameSVG(f, def.props)}</g>`;
  if (def.frames.length === 1) {
    return `<svg class="fig one" viewBox="0 ${top} 120 ${94 - top}" role="img" aria-label="Position">
      <line class="floor" x1="0" y1="90.5" x2="120" y2="90.5"/>${g(def.frames[0], 0)}</svg>`;
  }
  return `<svg class="fig" viewBox="0 ${top} 250 ${94 - top}" role="img" aria-label="Start and end position">
    <line class="floor" x1="0" y1="90.5" x2="120" y2="90.5"/><line class="floor" x1="130" y1="90.5" x2="250" y2="90.5"/>
    ${g(def.frames[0], 0)}
    <path class="arrow" d="M117 ${ay} h12 m-4 -4 l4 4 l-4 4"/>
    ${g(def.frames[1], 130)}
  </svg>`;
}
