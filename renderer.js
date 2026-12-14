// Canvas illustration layer. The viewport is 720 × 720; the city can scroll.
const INK = '#17382f';
const PAPER = '#fff6db';
const YELLOW = '#ffc933';
const ORANGE = '#ff8051';
const MINT = '#97d4ad';
const TAU = Math.PI * 2;
const backgrounds = new Map();
const SHOP_SETS = [
  ['早餐研究所', '打工人包子', '修手机', '豆浆加满', '地铁便利店', '幸运超市'],
  ['华强北商城', '数据烤鸡', '数码配件', '赛博奶茶', '通勤便利店', '芯片面馆'],
  ['云朵百货', '好运花店', '好运药房', '发呆咖啡', '五金杂货', '今天有糖'],
  ['人才公寓', '灵感面包', '白日梦书店', '焦虑轻食', '摸鱼超市', '四点半烧烤'],
  ['科创广场', '边走边吃', '未来烤鸡', '加班拉面', '午高峰茶社', '福气士多'],
  ['未来科技', '全勤奖银行', '打卡专卖店', '工资到账', '赶路便利店', '老板的咖啡']
];

function pathRound(c, x, y, w, h, r = 8) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
function box(c, x, y, w, h, fill, r = 8, line = INK, width = 2.5) {
  pathRound(c, x, y, w, h, r); c.fillStyle = fill; c.fill();
  if (line && width) { c.strokeStyle = line; c.lineWidth = width; c.stroke(); }
}
function line(c, points, color = INK, width = 2.5) {
  c.beginPath(); c.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
function ellipse(c, x, y, rx, ry, fill, stroke = null, lw = 2) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function text(c, str, x, y, size = 14, color = INK, align = 'center', weight = 700) {
  c.font = `${weight} ${size}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(str, x, y);
}
function star(c, x, y, r = 8, color = YELLOW, angle = 0) {
  c.save(); c.translate(x, y); c.rotate(angle); c.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const d = i % 2 ? r * 0.3 : r; const px = Math.cos(a) * d; const py = Math.sin(a) * d; if (!i) c.moveTo(px, py); else c.lineTo(px, py); }
  c.closePath(); c.fillStyle = color; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); c.restore();
}
function tree(c, x, y, size = 1) {
  c.save(); c.translate(x, y); c.scale(size, size);
  ellipse(c, 4, 10, 20, 9, '#183d3020');
  line(c, [[0, 15], [0, -10]], '#6a6c45', 7);
  ellipse(c, -9, -9, 16, 16, '#6ca57b', INK, 2);
  ellipse(c, 10, -13, 17, 18, '#7bb88a', INK, 2);
  ellipse(c, 0, -23, 16, 17, '#97c996', INK, 2);
  line(c, [[-7, -21], [-10, -17]], '#c7e0a9', 3);
  c.restore();
}
function planter(c, x, y, vertical = false) {
  c.save(); c.translate(x, y); if (vertical) c.rotate(Math.PI / 2);
  box(c, -33, -10, 66, 21, '#ddcfa9', 8, INK, 2);
  for (const xx of [-22, -9, 5, 20]) {
    ellipse(c, xx, -6, 12, 9, xx % 2 ? '#6dba85' : '#92c895', INK, 1.5);
    line(c, [[xx - 2, -9], [xx + 3, -5]], '#c3e3a8', 2);
  }
  c.restore();
}
function lamp(c, x, y) {
  line(c, [[x, y + 24], [x, y - 10], [x + 10, y - 10]], INK, 4);
  box(c, x + 5, y - 14, 17, 7, '#fff8c7', 3, INK, 1.5);
  ellipse(c, x + 3, y + 25, 9, 3, '#17382f22');
}
function bollard(c, x, y) {
  ellipse(c, x + 2, y + 5, 5, 3, '#17382f26');
  box(c, x - 3, y - 7, 6, 14, '#f3e7c7', 2, INK, 1.3);
  box(c, x - 3, y - 4, 6, 4, '#eab849', 0, null, 0);
}
function building(c, x, y, w, h, color, label, style = 'shop') {
  box(c, x + 5, y + 8, w, h, '#17382f20', 8, null, 0);
  box(c, x, y, w, h, color, 8, INK, 2.5);
  box(c, x + 6, y + 6, w - 12, h - 12, '#ffffff15', 5, INK, 1);
  if (style === 'tower') {
    for (let yy = y + 13; yy < y + h - 35; yy += 20) {
      for (let xx = x + 12; xx < x + w - 8; xx += 18) box(c, xx, yy, 9, 11, '#dae9d4', 2, INK, 1);
    }
    box(c, x + 8, y + h - 29, w - 16, 21, '#224c41', 4, INK, 1.5);
    text(c, label, x + w / 2, y + h - 18, Math.min(12, (w - 20) / label.length), '#fff3cc');
  } else {
    box(c, x + 7, y + 10, w - 14, 22, '#fff4d2', 4, INK, 1.5);
    text(c, label, x + w / 2, y + 21, Math.min(12, (w - 21) / label.length), INK);
    box(c, x + 10, y + 42, w - 20, h - 52, '#4b8274', 3, INK, 1.5);
    line(c, [[x + w / 2, y + 43], [x + w / 2, y + h - 11]], '#dfdfb8', 2);
    for (let xx = x + 6; xx < x + w - 5; xx += 12) box(c, xx, y + 31, 12, 13, Math.round((xx - x - 6) / 12) % 2 ? '#fff2ca' : color, 0, INK, 1);
  }
}
function teaStand(c, x, y) {
  box(c, x, y + 19, 53, 32, '#ffc65a', 5, INK, 2);
  for (let i = 0; i < 5; i++) box(c, x - 5 + i * 13, y, 13, 24, i % 2 ? '#fff1cb' : '#ef8656', 3, INK, 1.5);
  text(c, '续命奶茶', x + 27, y + 36, 10, INK);
  cup(c, x + 12, y + 15, 0.7);
}
function cup(c, x, y, scale = 1, angle = 0, empty = false) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(scale, scale);
  c.beginPath(); c.moveTo(-7, -9); c.lineTo(7, -9); c.lineTo(5, 10); c.lineTo(-5, 10); c.closePath();
  c.fillStyle = empty ? '#fff5db' : '#e5c28e'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  line(c, [[-8, -9], [8, -9]], '#fff9e4', 4);
  line(c, [[2, -10], [5, -21]], INK, 2.5);
  if (!empty) for (const [xx, yy] of [[-2, 5], [3, 5], [0, 1]]) ellipse(c, xx, yy, 1.5, 1.5, '#533f32');
  c.restore();
}
function pedestrian(c, x, y, color = '#f1a173', scale = 1) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  ellipse(c, 0, 3, 11, 5, '#17382f25');
  line(c, [[-4, -3], [-5, 5]], INK, 4); line(c, [[4, -3], [5, 5]], INK, 4);
  box(c, -8, -20, 16, 20, color, 5, INK, 2);
  ellipse(c, 0, -28, 10, 11, '#f1ce9f', INK, 2);
  c.beginPath(); c.arc(0, -32, 10, Math.PI, TAU); c.fillStyle = '#29463c'; c.fill();
  ellipse(c, -3, -27, 1, 1, INK); ellipse(c, 3, -27, 1, 1, INK);
  c.restore();
}
function staticScene(c, junction = null) {
  const city = !!junction;
  const ordinal = junction?.ordinal ?? ({ A: 0, B: 1, C: 2, D: 3, E: 4, F: 5 }[junction?.id] ?? 0);
  const shops = SHOP_SETS[ordinal % SHOP_SETS.length];
  c.fillStyle = '#e9dfbf'; c.fillRect(0, 0, 720, 720);
  // Crisp paving grid on the four safe corners.
  c.strokeStyle = '#c9c4a4'; c.lineWidth = 0.6;
  for (let z = 0; z < 720; z += 22) { line(c, [[z, 0], [z, 720]], '#d5cdae', 0.6); line(c, [[0, z], [720, z]], '#d5cdae', 0.6); }
  c.fillStyle = '#49605a'; c.fillRect(0, 215, 720, 290); c.fillRect(215, 0, 290, 720);
  c.fillStyle = '#516760'; c.fillRect(0, 219, 720, 282); c.fillRect(219, 0, 282, 720);
  // Quiet asphalt texture, deterministic and cached.
  for (let i = 0; i < 560; i++) {
    const x = (i * 193.17 + 27) % 720; const y = (i * 89.31 + 43) % 720;
    if ((x > 215 && x < 505) || (y > 215 && y < 505)) {
      c.fillStyle = i % 3 ? '#ffffff08' : '#132f2513'; c.fillRect(x, y, 2, 1);
    }
  }
  // Curb shadows and yellow corner curbs.
  const corners = [[[0, 210], [210, 210], [210, 0]], [[510, 0], [510, 210], [720, 210]], [[0, 510], [210, 510], [210, 720]], [[510, 720], [510, 510], [720, 510]]];
  for (const pts of corners) { line(c, pts, '#233f3444', 10); line(c, pts, '#fbda78', 4); }
  // Center lane lines remain subtle enough that crosswalks are immediately readable.
  c.save(); c.setLineDash([17, 14]);
  line(c, [[0, 310], [215, 310]], '#c6cfb7', 2);
  line(c, [[0, 410], [215, 410]], '#c6cfb7', 2);
  line(c, [[505, 310], [720, 310]], '#c6cfb7', 2);
  line(c, [[505, 410], [720, 410]], '#c6cfb7', 2);
  line(c, [[310, 0], [310, 215]], '#c6cfb7', 2);
  line(c, [[410, 0], [410, 215]], '#c6cfb7', 2);
  line(c, [[310, 505], [310, 720]], '#c6cfb7', 2);
  line(c, [[410, 505], [410, 720]], '#c6cfb7', 2);
  c.restore();
  // Single central junction box, hand-painted rather than a noisy grid.
  box(c, 246, 246, 228, 228, '#536a61', 32, '#a4b99b55', 1.5);
  c.save(); c.translate(360, 360); c.rotate(-Math.PI / 12); text(c, '慢', 0, 0, 48, '#b8c5a052', 'center', 900); c.restore();
  for (let v = 222; v < 505; v += 25) {
    // Direction of zebra bands is perpendicular to pedestrian movement.
    box(c, 96, v, 68, 13, '#f8f2d5', 2, null, 0);
    box(c, 556, v, 68, 13, '#f8f2d5', 2, null, 0);
    box(c, v, 96, 13, 68, '#f8f2d5', 2, null, 0);
    box(c, v, 556, 13, 68, '#f8f2d5', 2, null, 0);
  }
  // Stop bars.
  for (const y of [265, 455]) { line(c, [[184, y - 30], [184, y + 30]], '#edebd2', 5); line(c, [[536, y - 30], [536, y + 30]], '#edebd2', 5); }
  for (const x of [265, 455]) { line(c, [[x - 30, 184], [x + 30, 184]], '#edebd2', 5); line(c, [[x - 30, 536], [x + 30, 536]], '#edebd2', 5); }
  // Four physical refuges, with enough area for the player's feet.
  for (const [x, y, v] of [[130, 360, false], [590, 360, false], [360, 130, true], [360, 590, true]]) {
    box(c, x - (v ? 22 : 42) + 3, y - (v ? 42 : 22) + 4, v ? 44 : 84, v ? 84 : 44, '#17382f33', 20, null, 0);
    box(c, x - (v ? 22 : 42), y - (v ? 42 : 22), v ? 44 : 84, v ? 84 : 44, '#e8dcb9', 20, '#f9d66b', 4);
    ellipse(c, x, y, 11, 11, '#b3cfa3', '#648e6c', 1.5);
    text(c, '＋', x, y, 16, '#426b55');
  }
  // City connectors run through x/y=130 and 590. Shop footprints stay clear.
  if (city) {
    c.save(); c.setLineDash([7, 10]);
    for (const z of [130, 590]) {
      for (const [a, b] of [[0, 215], [505, 720]]) {
        line(c, [[a, z], [b, z]], '#e7bd684d', 4);
        line(c, [[z, a], [z, b]], '#e7bd684d', 4);
      }
    }
    c.restore();
    building(c, 13, 12, 89, 82, ['#8ebcae', '#b8a4c4', '#e4bb72'][ordinal % 3], shops[0], 'tower');
    building(c, 146, 11, 57, 65, '#e9ab73', shops[1]);
    building(c, 625, 12, 82, 81, ['#ecb35a', '#a3bfa4', '#b6b8d2'][ordinal % 3], shops[2]);
    building(c, 524, 9, 81, 66, '#98c6aa', shops[3]);
    building(c, 145, 628, 59, 80, '#e6a180', shops[4]);
    building(c, 626, 628, 82, 79, '#a5bba4', shops[5], 'tower');
    teaStand(c, 30, 653);
    building(c, 527, 652, 80, 59, '#eeb84d', ordinal % 2 ? '小小文具店' : '早点下班');
    box(c, 16, 161, 83, 25, '#fff6db', 6, INK, 1.6);
    text(c, `${ordinal + 1} 号街区`, 57, 174, 11, INK);
    c.save(); c.translate(360, 391);
    text(c, junction.name || `第 ${ordinal + 1} 路口`, 0, 0, 18, '#dfe7c899');
    text(c, junction.landmark || shops[0], 0, 27, 12, '#c8d6bf99'); c.restore();
  } else {
    building(c, 9, 14, 73, 151, '#8ebcae', '未来科技', 'tower');
    building(c, 102, 10, 93, 65, '#e9ab73', '未来烤鸡');
    building(c, 635, 12, 75, 145, '#ecb35a', '打工大厦', 'tower');
    building(c, 524, 9, 94, 64, '#98c6aa', '未来科技');
    building(c, 10, 559, 71, 150, '#e6a180', '深夜便利店');
    building(c, 636, 557, 74, 151, '#a5bba4', '今日宜摸鱼', 'tower');
    teaStand(c, 125, 657);
    building(c, 527, 652, 91, 59, '#eeb84d', '早点下班');
  }
  // Greenery and street furniture give the little city life.
  for (const [x, y, s] of [[179, 110, 0.65], [32, 190, 0.6], [675, 193, 0.62], [547, 103, 0.6], [34, 533, 0.65], [183, 639, 0.65], [677, 532, 0.65], [546, 635, 0.65]]) tree(c, x, y, s);
  planter(c, 156, 190); planter(c, 563, 190); planter(c, 156, 531); planter(c, 563, 531);
  for (const [x, y] of [[91, 192], [189, 163], [530, 163], [628, 192], [91, 529], [190, 560], [530, 560], [628, 529]]) bollard(c, x, y);
  lamp(c, 185, 143); lamp(c, 530, 144); lamp(c, 190, 591); lamp(c, 529, 592);
  // Non-player Shenzhen residents are immovably relaxed.
  pedestrian(c, 177, 69, '#e39e71', 0.75); pedestrian(c, 675, 182, '#9eb6df', 0.7);
  pedestrian(c, 181, 685, '#a8bb76', 0.78); cup(c, 190, 671, 0.65);
  text(c, city ? junction.name || '深圳支路' : '深 圳', 361, 25, 15, '#cfdbc8', 'center', 800);
  text(c, city ? '继续前行 · 留意导航' : '打工人专用路口', 361, 701, 11, '#d5ddc8');
  // Corner wayfinding painted onto the pavement.
  text(c, '西北', 129, 178, 11, '#758367'); text(c, '东北', 591, 178, 11, '#758367');
  text(c, '西南', 129, 549, 11, '#758367'); text(c, '东南', 591, 549, 11, '#758367');
}

function getBackground(junction = null) {
  const key = junction ? `${junction.id || junction.name}-${junction.ox || 0}-${junction.oy || 0}` : 'single';
  if (backgrounds.has(key)) return backgrounds.get(key);
  const background = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(720, 720) : document.createElement('canvas');
  background.width = 720; background.height = 720;
  staticScene(background.getContext('2d'), junction);
  backgrounds.set(key, background);
  return background;
}

function drawHero(c, x, y, time, options = {}) {
  const scale = options.scale ?? 1; const rotation = options.rotation ?? 0;
  c.save(); c.translate(x, y); c.rotate(rotation); c.scale(scale, scale);
  if (options.squash) c.scale(1.45, 0.6);
  if (options.alpha != null) c.globalAlpha = options.alpha;
  ellipse(c, 0, 4, 15, 6, '#183c3140');
  const walk = options.moving ? Math.sin(time * 16) * 4 : Math.sin(time * 2) * 0.4;
  // Feet and trousers at the logical contact point.
  line(c, [[-6, -7], [-6 + walk, 2]], '#25463f', 6);
  line(c, [[6, -7], [6 - walk, 2]], '#25463f', 6);
  line(c, [[-8 + walk, 3], [-3 + walk, 3]], '#192f2a', 5);
  line(c, [[3 - walk, 3], [8 - walk, 3]], '#192f2a', 5);
  box(c, -14, -27, 10, 22, '#e7aa62', 4, INK, 2);
  box(c, -10, -27, 20, 22, '#9bdbc0', 7, INK, 2);
  line(c, [[-9, -20], [-13, -9]], '#f3cda5', 5);
  line(c, [[9, -20], [15, -13]], '#f3cda5', 5);
  // Oversized, tired but determined little head.
  ellipse(c, 0, -34, 15, 15, '#f2cfa4', INK, 2.3);
  c.beginPath(); c.moveTo(-15, -36); c.bezierCurveTo(-17, -55, 10, -57, 15, -38);
  c.lineTo(9, -40); c.lineTo(5, -36); c.lineTo(0, -42); c.lineTo(-7, -37); c.closePath();
  c.fillStyle = '#263d33'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
  line(c, [[-8, -35], [-3, -36]], INK, 1.7); line(c, [[3, -36], [8, -35]], INK, 1.7);
  ellipse(c, -5, -32, 1.6, 2.2, INK); ellipse(c, 5, -32, 1.6, 2.2, INK);
  line(c, [[-7, -28], [-3, -28]], '#d49574', 1); line(c, [[3, -28], [7, -28]], '#d49574', 1);
  c.beginPath(); c.arc(0, -23, 4, Math.PI * 1.1, Math.PI * 1.9); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
  // Office badge and sacred milk tea.
  line(c, [[-4, -24], [0, -12], [4, -24]], '#397d66', 1.4);
  box(c, -3, -14, 6, 8, '#fff8df', 1, INK, 0.9);
  cup(c, 17, -13, 0.75, options.squash ? -0.5 : 0);
  if (options.phone) { box(c, -21, -25, 11, 17, '#25483e', 3, INK, 1.2); box(c, -19, -22, 7, 11, '#c5e1b5', 1, null, 0); }
  c.restore();
}
function drawBikeSingle(c, v, x, y, depth = 0) {
  const color = v.color === 'orange' ? ORANGE : YELLOW;
  c.save(); c.translate(x, y); c.rotate(v.angle || 0);
  if (!depth) ellipse(c, 0, 9, 29, 11, '#122e263e');
  // Top-down wheels and little moped frame, front is +X.
  box(c, -24, 1, 12, 8, '#243c33', 4, '#132d24', 1.5);
  box(c, 15, 1, 12, 8, '#243c33', 4, '#132d24', 1.5);
  line(c, [[-18, 3], [0, -3], [21, 3]], '#d8e6d3', 5);
  box(c, -12, -9, 34, 11, color, 5, INK, 2);
  line(c, [[20, -8], [20, 6]], '#d7e3ce', 3); line(c, [[17, -9], [23, -9]], INK, 2.5);
  // Delivery box at the back, brand label in a readable square.
  box(c, -24, -23, 25, 26, '#17382f30', 5, null, 0);
  box(c, -26, -26, 25, 25, color, 5, INK, 2);
  line(c, [[-23, -22], [-5, -22]], '#fff8dfaa', 2);
  text(c, v.color === 'orange' ? '闪购' : '美团', -13.5, -11, 7.5, INK, 'center', 900);
  // Rider leaning forward, large helmet and gloved hands.
  box(c, 0, -19, 17, 15, color, 5, INK, 2);
  line(c, [[8, -9], [20, -7]], '#f2cda4', 4);
  ellipse(c, 10, -25, 11, 10, color, INK, 2);
  box(c, 14, -27, 7, 6, '#fff1cf', 3, INK, 1.2);
  line(c, [[4, -32], [10, -33]], '#fff6ceaa', 2.5);
  // A tiny headlight makes the direction easy to read.
  box(c, 24, -4, 5, 6, '#fff5b4', 2, INK, 1);
  c.restore();
}
function drawBike(c, v, time) {
  if (v.type === 'stack') {
    // Tall animation is visual only: the engine has exactly one contact body.
    drawBikeSingle(c, v, v.x, v.y);
    line(c, [[v.x - 7, v.y - 20], [v.x - 7, v.y - 64]], INK, 3);
    drawBikeSingle(c, { ...v, color: v.color === 'yellow' ? 'orange' : 'yellow' }, v.x + Math.sin(time * 4) * 3, v.y - 29, 1);
    drawBikeSingle(c, v, v.x + Math.sin(time * 4 + 0.6) * 5, v.y - 58, 2);
    c.save(); c.translate(v.x + 14, v.y - 102); c.rotate(Math.sin(time * 4) * 0.1); box(c, -5, -8, 10, 16, '#d8edc4', 2, INK, 1.5); c.restore();
    return;
  }
  drawBikeSingle(c, v, v.x, v.y);
  if (v.type === 'lost' && v.stopped) {
    const bob = Math.sin(time * 5) * 2;
    box(c, v.x - 14, v.y - 65 + bob, 28, 25, PAPER, 8, INK, 2);
    text(c, '？', v.x, v.y - 52 + bob, 19, INK);
  }
  if (v.type === 'portal') {
    for (let k = 1; k < 4; k++) {
      const a = v.angle || 0; const xx = v.x - Math.cos(a) * (31 + k * 7); const yy = v.y - Math.sin(a) * (31 + k * 7);
      line(c, [[xx, yy - 3], [xx - Math.cos(a) * 7, yy - Math.sin(a) * 7]], '#e4ceff', 2.5);
    }
  }
}
function drawCar(c, v) {
  const warm = v.color === 'orange' || String(v.id || '').length % 3 === 0;
  const paint = warm ? '#f6b862' : '#a8d2d5';
  const len = v.length || 58; const width = v.width || 30;
  c.save(); c.translate(v.x, v.y); c.rotate(v.angle || 0);
  ellipse(c, 0, 7, len * 0.56, width * 0.55, '#102d263d');
  for (const xx of [-len * 0.3, len * 0.3]) {
    box(c, xx - 6, -width / 2 - 2, 12, 5, '#243c33', 2, '#102d26', 1);
    box(c, xx - 6, width / 2 - 3, 12, 5, '#243c33', 2, '#102d26', 1);
  }
  box(c, -len / 2, -width / 2, len, width, paint, 7, INK, 2.2);
  box(c, -len * 0.22, -width * 0.43, len * 0.48, width * 0.86, '#e5f1dd', 6, INK, 1.7);
  box(c, 4, -width * 0.32, 10, width * 0.64, '#577e79', 3, INK, 1);
  box(c, -12, -width * 0.32, 8, width * 0.64, '#6f9990', 3, INK, 1);
  line(c, [[-3, -width * 0.29], [-3, width * 0.29]], '#d9ebd7', 2);
  for (const yy of [-width * 0.3, width * 0.3]) {
    box(c, len / 2 - 4, yy - 3, 5, 6, '#fff7ba', 2, INK, 0.8);
    box(c, -len / 2, yy - 3, 3, 6, '#f16f56', 1, INK, 0.8);
  }
  line(c, [[len / 2 - 10, -width * 0.23], [len / 2 - 10, width * 0.23]], '#d28f5655', 1);
  if (warm) {
    box(c, -5, -8, 10, 16, YELLOW, 2, INK, 0.9);
    text(c, '的', 0, 0, 8, INK);
  }
  c.restore();
}
function dynamicCue(c, v, time) {
  const a = v.angle || 0;
  if (v.boosting) {
    c.save(); c.translate(v.x, v.y); c.rotate(a);
    for (const [yy, length] of [[-10, 22], [0, 34], [10, 18]]) {
      line(c, [[-35, yy], [-35 - length, yy]], v.type === 'car' ? '#d2f4dfaa' : '#ffe9accc', 2.3);
    }
    c.restore();
  }
  if (v.changeWarning || v.changing) {
    const horizontal = v.laneAxis ? v.laneAxis === 'x' : Math.abs(Math.cos(a)) > 0.7;
    const target = Number.isFinite(v.laneTarget) ? v.laneTarget + (horizontal ? v.oy || 0 : v.ox || 0) : (horizontal ? v.y + 30 : v.x + 30);
    const tx = horizontal ? v.x + Math.sign(Math.cos(a) || 1) * 35 : target;
    const ty = horizontal ? target : v.y + Math.sign(Math.sin(a) || 1) * 35;
    c.save(); c.globalAlpha = 0.65 + Math.sin(time * 12) * 0.25; c.setLineDash([5, 4]);
    line(c, [[v.x, v.y], [tx, ty]], '#ffe5a0', 2.5); c.setLineDash([]);
    arrow(c, tx, ty, Math.atan2(ty - v.y, tx - v.x), '#ffda65', 8);
    c.restore();
  }
  if (v.boostWarning) {
    const y = v.y - (v.type === 'car' ? 30 : 53);
    c.save(); c.globalAlpha = 0.8 + Math.sin(time * 12) * 0.2;
    ellipse(c, v.x, y, 9, 10, '#ffb278', INK, 1.5);
    text(c, '!', v.x, y + 0.5, 15, INK, 'center', 900); c.restore();
  }
}
function arrow(c, x, y, angle, color = '#cff1b0', size = 13) {
  c.save(); c.translate(x, y); c.rotate(angle);
  c.beginPath(); c.moveTo(size, 0); c.lineTo(-size * 0.5, -size * 0.7); c.lineTo(-size * 0.1, 0); c.lineTo(-size * 0.5, size * 0.7); c.closePath();
  c.fillStyle = color; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(); c.restore();
}
function segmentGuide(c, state) {
  const s = state.segment;
  if (!s?.from || !s.to) return;
  const t = state.worldTime || 0;
  const target = s.to;
  c.save();
  c.globalAlpha = 0.75 + Math.sin(t * 3) * 0.15;
  const pulse = 21 + Math.sin(t * 3) * 2;
  ellipse(c, target.x, target.y, pulse, pulse * 0.62, '#c5edb34d', '#a8dc8e', 3);
  for (let i = 0; i < 3; i++) line(c, [[target.x - 7 + i * 7, target.y - 7], [target.x - 7 + i * 7, target.y + 5]], '#a8dc8e44', 2);
  c.restore();
  // A physical signal and one local arrow avoid revealing the whole route on asphalt.
  const dx = s.to.x - s.from.x; const dy = s.to.y - s.from.y;
  const len = Math.hypot(dx, dy) || 1;
  if (s.kind === 'walk' || s.side === 'walk') {
    const xx = s.from.x + dx / len * 55; const yy = s.from.y + dy / len * 55;
    ellipse(c, xx, yy, 15, 15, '#fff2c84d', '#98ba8d', 1.5);
    arrow(c, xx, yy, Math.atan2(dy, dx), '#f2d37b', 10);
    return;
  }
  const sx = s.axis === 'y' ? s.from.x + 48 : s.from.x;
  const sy = s.axis === 'y' ? s.from.y - 14 : s.from.y + 48;
  const green = !!s.green;
  line(c, [[sx, sy + 16], [sx, sy - 23]], INK, 3);
  box(c, sx - 13, sy - 40, 26, 37, '#213e34', 7, '#fff2c7', 1.5);
  ellipse(c, sx, sy - 29, 6, 6, green ? '#8dea9f' : '#ff875e');
  text(c, Math.max(0, Math.ceil(s.countdown || 0)), sx, sy - 13, 10, green ? '#bcf7ba' : '#ffbd99');
  arrow(c, s.from.x + (dx / len) * 42, s.from.y + (dy / len) * 42, Math.atan2(dy, dx), green ? '#c1eaa6' : '#f3cc94', 10);
}
function portalGate(c, x, y, angle, time, warning = false, exit = false) {
  c.save(); c.translate(x, y); c.rotate(angle);
  const glow = exit ? '#c2ead0' : '#e7baff';
  if (warning) {
    c.save(); c.setLineDash([5, 5]);
    line(c, [[0, -31], [0, 31]], glow, 4);
    c.restore(); arrow(c, 29, 0, 0, '#d8abf5', 13);
    star(c, -3, -42, 8, '#ddb4ff', time);
  } else {
    const pulse = Math.sin(time * 9) * 2;
    ellipse(c, 0, 0, 13 + pulse, 43, exit ? '#b1ecc34d' : '#a46cda44', glow, 5);
    ellipse(c, 0, 0, 8 + pulse, 32, '#162f3d', exit ? '#8bd5b0' : '#bb8bec', 2);
    for (let i = 0; i < 4; i++) {
      const aa = time * 3 + i * Math.PI / 2;
      star(c, Math.cos(aa) * 24, Math.sin(aa) * 45, 4, glow, aa);
    }
    if (exit) arrow(c, 26, 0, 0, '#c2ead0', 11);
  }
  c.restore();
}
function drawPortal(c, ev, time) {
  if (!ev || ev.type !== 'portal') return;
  const x = Number.isFinite(ev.x) ? ev.x : 42;
  const y = Number.isFinite(ev.y) ? ev.y : 285;
  const a = ev.angle || 0;
  portalGate(c, x, y, a, time, ev.warning);
  if (!ev.warning) {
    const ox = ev.ox ?? ev.junction?.ox ?? Math.floor(x / 720) * 720;
    const oy = ev.oy ?? ev.junction?.oy ?? Math.floor(y / 720) * 720;
    const horizontal = Math.abs(Math.cos(a)) > 0.5;
    const ex = horizontal ? ox + (Math.cos(a) > 0 ? 678 : 42) : x;
    const ey = horizontal ? y : oy + (Math.sin(a) > 0 ? 678 : 42);
    portalGate(c, ex, ey, a, time, false, true);
    // Keep the label upright even when the gate is vertical or faces left.
    text(c, '出口', ex + Math.sin(a) * 37, ey - Math.cos(a) * 37, 10, '#d7efd8');
  }
}
function trafficWarnings(c, state) {
  const t = state.worldTime || 0;
  const cam = state.camera || { x: 0, y: 0 };
  for (const v of state.vehicles || []) {
    if (v.x < cam.x - 130 || v.x > cam.x + 850 || v.y < cam.y - 130 || v.y > cam.y + 850) continue;
    // An approaching vehicle is visible at the edge before its body enters.
    let x = v.x, y = v.y, edge = false;
    const vx = v.x - cam.x; const vy = v.y - cam.y;
    if (vx < 18 && vx > -130 && Math.cos(v.angle || 0) > 0.6) { x = cam.x + 20; edge = true; }
    else if (vx > 702 && vx < 850 && Math.cos(v.angle || 0) < -0.6) { x = cam.x + 700; edge = true; }
    else if (vy < 18 && vy > -130 && Math.sin(v.angle || 0) > 0.6) { y = cam.y + 20; edge = true; }
    else if (vy > 702 && vy < 850 && Math.sin(v.angle || 0) < -0.6) { y = cam.y + 700; edge = true; }
    if (edge) {
      c.save(); c.globalAlpha = 0.75 + Math.sin(t * 9) * 0.2;
      ellipse(c, x, y, 16, 16, '#ffd46d', INK, 1.8);
      arrow(c, x, y, v.angle || 0, '#fff4cf', 10); c.restore();
    }
    const ox = v.ox ?? v.junction?.ox ?? 0; const oy = v.oy ?? v.junction?.oy ?? 0;
    if (v.type === 'turn' && v.y - oy > 260 && v.x - ox > 190 && v.x - ox < 340) {
      c.save(); c.setLineDash([6, 6]);
      c.beginPath(); c.moveTo(v.x + 25, v.y); c.quadraticCurveTo(ox + 420, oy + 290, ox + 430, oy + 194);
      c.strokeStyle = '#ffc18c'; c.lineWidth = 3; c.stroke(); c.restore();
      arrow(c, ox + 431, oy + 194, -Math.PI / 2, '#ffc18c', 10);
    }
    if (v.type === 'lost' && v.starting) {
      arrow(c, v.x - 42, v.y, v.angle || 0, '#ffc97c', 13);
      star(c, v.x + 6, v.y - 47, 7, '#ffd777', t);
    }
  }
  for (const ev of state.events || (state.event ? [state.event] : [])) {
    if (ev?.type !== 'stack' || !ev.warning) continue;
    const x = ev.x ?? 42, y = ev.y ?? 285, a = ev.angle || 0;
    c.save(); c.translate(x, y); c.rotate(a); c.setLineDash([5, 5]);
    line(c, [[0, -28], [0, 28]], '#ffd46d', 4); c.setLineDash([]);
    arrow(c, 24, 0, 0, '#ffd46d', 13); c.restore();
    // The marker follows traffic direction while ×3 remains easy to read.
    const lx = x + Math.sin(a) * 51, ly = y - Math.cos(a) * 51;
    box(c, lx - 15, ly - 12, 30, 25, PAPER, 6, INK, 1.7);
    text(c, '×3', lx, ly + 1, 13, INK);
  }
}
function effectBurst(c, x, y, t, color = YELLOW, radius = 70) {
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + 0.1; const r = 18 + t * radius;
    const x1 = x + Math.cos(a) * r; const y1 = y + Math.sin(a) * r;
    line(c, [[x1, y1], [x1 + Math.cos(a) * (14 - t * 7), y1 + Math.sin(a) * (14 - t * 7)]], color, 3);
  }
}
function bubble(c, label, x, y, width = 152, fill = PAPER) {
  box(c, x - width / 2 + 3, y - 18 + 4, width, 36, '#17382f22', 12, null, 0);
  box(c, x - width / 2, y - 18, width, 36, fill, 12, INK, 2);
  text(c, label, x, y, 14, INK, 'center', 800);
}
function cosmicEffect(c, state, e) {
  const p = Math.min(1, e.t / (e.duration || 2.4));
  c.save();
  if (state.reducedMotion) {
    c.fillStyle = '#152e32dd'; c.fillRect(0, 0, 720, 720);
    drawHero(c, 360, 350, state.time, { squash: true, scale: 2 });
    star(c, 280, 280, 18, YELLOW); star(c, 430, 250, 13, ORANGE);
    bubble(c, '您已偏离地球', 360, 450, 230, YELLOW); c.restore(); return;
  }
  if (p < 0.2) {
    const pp = p / 0.2;
    effectBurst(c, e.x, e.y, pp, YELLOW, 110);
    c.save(); c.translate(e.x + pp * 60, e.y - pp * 600); c.rotate(pp * 8);
    drawHero(c, 0, 0, state.time, { scale: 1 + pp * 0.7 }); c.restore();
    line(c, [[e.x, e.y], [e.x + pp * 60, e.y - pp * 550]], '#fff5b8', 10 * (1 - pp));
    cup(c, e.x - 20, e.y - Math.sin(pp * Math.PI) * 70, 1.1, pp * 4);
  } else if (p < 0.82) {
    const q = (p - 0.2) / 0.62;
    c.fillStyle = '#183540'; c.fillRect(0, 0, 720, 720);
    // Comically quick trip through the atmosphere.
    for (let i = 0; i < 25; i++) {
      const xx = (i * 103.13 + 36) % 720; const yy = ((i * 71.19 + q * 340) % 720);
      star(c, xx, yy, i % 4 === 0 ? 6 : 3, '#f9e3a5', i);
    }
    // The Earth is a simplified route map, with a proper north-up route to the Moon.
    ellipse(c, 215, 586, 174, 174, '#78b9ad', INK, 5);
    c.save(); c.beginPath(); c.arc(215, 586, 170, 0, TAU); c.clip();
    for (const [x, y, r] of [[130, 490, 65], [230, 565, 55], [305, 650, 66], [87, 623, 56]]) ellipse(c, x, y, r, r * 0.65, '#b9d49b');
    c.restore();
    ellipse(c, 554, 139, 61, 61, '#f1e7c2', INK, 4);
    ellipse(c, 539, 120, 10, 10, '#d1c9a9'); ellipse(c, 575, 149, 16, 15, '#d1c9a9'); ellipse(c, 536, 160, 7, 7, '#d1c9a9');
    c.save(); c.setLineDash([10, 9]);
    c.beginPath(); c.moveTo(238, 470); c.bezierCurveTo(550, 500, 140, 135, 500, 145); c.strokeStyle = YELLOW; c.lineWidth = 6; c.stroke(); c.restore();
    arrow(c, 498, 145, -0.1, YELLOW, 15);
    text(c, '目的地：月球', 554, 226, 18, '#f7eac8');
    const hx = 290 + Math.sin(q * Math.PI) * 60 + q * 195; const hy = 450 - q * 290;
    c.save(); c.translate(hx, hy); c.rotate(q * 7);
    drawHero(c, 0, 0, state.time, { scale: 1.7 - q * 0.6 }); c.restore();
    bubble(c, '您已偏离地球', 360, 339, 244, YELLOW);
    text(c, '正在重新规划人生…', 360, 384, 19, '#f8edcd');
    // Clouds on the bottom edge keep the visual in a comic world.
    for (const [x, y, r] of [[-12, 725, 70], [76, 744, 90], [612, 742, 85], [730, 733, 80]]) ellipse(c, x, y, r, r * 0.55, '#f9edcf');
  } else {
    const q = (p - 0.82) / 0.18;
    c.fillStyle = '#163d3020'; c.fillRect(0, 0, 720, 720);
    const yy = 100 + Math.min(1, q * 1.4) ** 2 * 375;
    cup(c, 360, yy, 2, Math.sin(q * 5) * 0.2, true);
    if (q > 0.7) effectBurst(c, 360, 491, (q - 0.7) * 3, YELLOW, 45);
    bubble(c, '奶茶已先行到达', 360, 550, 226, PAPER);
  }
  c.restore();
}
function drawEffect(c, state) {
  const e = state.effect; if (!e) return;
  const p = Math.max(0, Math.min(1, e.t / (e.duration || 1)));
  const x = e.x ?? state.player.x; const y = e.y ?? state.player.y;
  if (e.kind === 'hit3') { cosmicEffect(c, state, e); return; }
  if (e.kind === 'rule') {
    // Navigation sends a gigantic claw to put the little commuter back.
    const cx = x; const cy = y - 70 - Math.sin(p * Math.PI) * 60;
    line(c, [[cx, -20], [cx, cy - 25]], '#f7db83', 10);
    line(c, [[cx, -20], [cx, cy - 25]], INK, 2);
    box(c, cx - 17, cy - 20, 34, 20, YELLOW, 5, INK, 2);
    line(c, [[cx - 14, cy - 3], [cx - 28, cy + 14], [cx - 16, cy + 30]], INK, 5);
    line(c, [[cx + 14, cy - 3], [cx + 28, cy + 14], [cx + 16, cy + 30]], INK, 5);
    drawHero(c, cx, cy + 53, state.time, { scale: 1 });
    bubble(c, '导航：这边不算！', Math.max(125, Math.min(595, x)), Math.min(653, y + 46), 194, PAPER);
    return;
  }
  if (state.reducedMotion) {
    drawHero(c, x, y - 12, state.time, { squash: true });
    effectBurst(c, x, y - 20, 0.5, YELLOW, 45);
    return;
  }
  const safeX = Math.max(84, Math.min(636, x));
  if (e.kind === 'hit1') {
    const fly = Math.sin(p * Math.PI);
    const hx = x + Math.sin(p * 7) * 28; const hy = y - fly * 80;
    effectBurst(c, x, y - 17, Math.min(1, p * 3), YELLOW, 60);
    for (let i = 0; i < 4; i++) {
      const a = p * 20 + i * Math.PI / 2;
      c.save(); c.translate(hx + Math.cos(a) * 49, hy - 20 + Math.sin(a) * 20); c.rotate(a);
      box(c, -10, -6, 20, 12, '#fff4ce', 2, INK, 1.5); text(c, '工牌', 0, 0, 7, INK); c.restore();
    }
    c.save(); c.translate(hx, hy); c.rotate(p * Math.PI * 7);
    drawHero(c, 0, 0, state.time, { scale: 1.15 }); c.restore();
    cup(c, x + 35, y - 100 - Math.sin(p * Math.PI) * 25, 1, -0.25);
    if (p > 0.1 && p < 0.8) bubble(c, '工牌开始发电', safeX, Math.min(660, y + 53), 178, YELLOW);
  } else if (e.kind === 'hit2') {
    const right = x < 360; const edge = right ? 676 : 44;
    let hx; let hy;
    if (p < 0.47) { const q = p / 0.47; hx = x + (edge - x) * q; hy = y - Math.sin(q * Math.PI) * 120; }
    else { const q = (p - 0.47) / 0.53; hx = edge + (360 - edge) * q; hy = y - Math.sin(q * Math.PI) * 75; }
    effectBurst(c, x, y - 15, Math.min(1, p * 2.5), ORANGE, 95);
    if (p > 0.42) {
      c.save(); c.globalAlpha = 0.8; c.translate(edge, y - 15); c.rotate(right ? 0.15 : -0.15);
      drawHero(c, 0, 0, state.time, { squash: true, scale: 1.45, alpha: 0.5 }); c.restore();
      star(c, edge - 12, y - 61, 12, YELLOW, p * 3);
    }
    c.save(); c.translate(hx, hy); c.rotate(p * Math.PI * 5);
    drawHero(c, 0, 0, state.time, { scale: 1.35, squash: p > 0.4 && p < 0.55 }); c.restore();
    if (p > 0.2 && p < 0.9) bubble(c, '人形贴纸 × 1', 360, Math.min(660, y + 65), 185, ORANGE);
  }
}

function companyMarker(c, state) {
  if (state.level !== 2) return;
  const office = (state.junctions || []).find(j => String(j.id).toUpperCase() === 'F');
  const goal = Number.isFinite(state.goal?.x) && Number.isFinite(state.goal?.y) ? state.goal : (office ? { x: office.ox + 130, y: office.oy + 130 } : null);
  if (!goal) return;
  const t = state.worldTime || 0;
  ellipse(c, goal.x, goal.y, 30 + Math.sin(t * 3) * 2, 18, '#fbd94d35', '#d99c29', 2);
  c.save(); c.translate(goal.x + 39, goal.y - 11);
  line(c, [[0, 18], [0, -55]], INK, 3);
  box(c, 0, -55, 56, 29, '#ffd657', 4, INK, 2);
  text(c, '公司', 27, -40, 16, INK, 'center', 900);
  c.restore();
  box(c, goal.x - 47, goal.y + 33, 116, 27, '#fff5cc', 5, INK, 1.8);
  text(c, '未来科技 · 打卡处', goal.x + 11, goal.y + 47, 11, INK);
}

function drawBoss(c, state) {
  const time = state.time || 0;
  const active = !state.reducedMotion;
  c.save();
  c.fillStyle = '#f4e4bd'; c.fillRect(0, 0, 720, 720);
  // Radiating stationery-coloured lines make the office feel like a boss battle.
  for (let i = 0; i < 20; i++) {
    const a = i * TAU / 20;
    line(c, [[360 + Math.cos(a) * 150, 210 + Math.sin(a) * 150], [360 + Math.cos(a) * 590, 210 + Math.sin(a) * 590]], i % 2 ? '#edba8f44' : '#ffca7770', 16);
  }
  box(c, 64, 26, 592, 78, '#fff8e8', 16, INK, 4);
  c.beginPath(); c.moveTo(451, 103); c.lineTo(431, 123); c.lineTo(407, 103); c.fillStyle = '#fff8e8'; c.fill();
  line(c, [[451, 103], [431, 123], [407, 103]], INK, 3);
  const quote = String(state.bossQuote || '公司就在对面，你怎么绕到月球去了？');
  const chars = Array.from(quote); const lines = [];
  for (let i = 0; i < chars.length && lines.length < 2; i += 22) lines.push(chars.slice(i, i + 22).join(''));
  lines.forEach((str, i) => text(c, str, 360, lines.length === 1 ? 64 : 51 + i * 28, 25, '#8d3729', 'center', 900));
  // The actual time clock always reads nine. The employee is always the problem.
  ellipse(c, 581, 196, 49, 49, '#fff9e7', INK, 4);
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12;
    line(c, [[581 + Math.cos(a) * 37, 196 + Math.sin(a) * 37], [581 + Math.cos(a) * 41, 196 + Math.sin(a) * 41]], INK, 2);
  }
  line(c, [[581, 196], [555, 196]], INK, 4); line(c, [[581, 196], [581, 162]], INK, 3);
  text(c, '09:00', 581, 258, 17, INK);
  // Big red-headed boss, raised fists and a tie that has lost its patience.
  box(c, 288, 270, 144, 116, '#fff4d9', 24, INK, 4);
  c.beginPath(); c.moveTo(331, 277); c.lineTo(360, 304); c.lineTo(389, 277); c.fillStyle = '#d6e1ce'; c.fill();
  c.beginPath(); c.moveTo(360, 300); c.lineTo(375, 330); c.lineTo(360, 368); c.lineTo(346, 330); c.closePath(); c.fillStyle = '#e16a47'; c.fill();
  c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  const shake = active ? Math.sin(time * 12) * 2 : 0;
  c.save(); c.translate(shake, 0);
  line(c, [[295, 299], [251, 269], [228, 235]], '#fff4d9', 28);
  line(c, [[425, 299], [469, 269], [492, 235]], '#fff4d9', 28);
  ellipse(c, 225, 226, 23, 23, '#edaf83', INK, 3); ellipse(c, 494, 226, 23, 23, '#edaf83', INK, 3);
  for (const x of [214, 225, 236, 483, 494, 505]) line(c, [[x, 213], [x, 226]], '#9e6046', 1.5);
  ellipse(c, 360, 202, 77, 78, '#e8ab81', INK, 4);
  ellipse(c, 288, 208, 12, 18, '#e5a178', INK, 2); ellipse(c, 432, 208, 12, 18, '#e5a178', INK, 2);
  c.beginPath(); c.moveTo(287, 166); c.bezierCurveTo(278, 108, 333, 109, 361, 118); c.bezierCurveTo(394, 103, 443, 130, 433, 175);
  c.lineTo(417, 159); c.lineTo(397, 155); c.lineTo(378, 163); c.lineTo(355, 145); c.lineTo(330, 161); c.lineTo(307, 152); c.closePath();
  c.fillStyle = '#273d32'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  line(c, [[311, 179], [339, 188]], INK, 7); line(c, [[382, 188], [410, 179]], INK, 7);
  ellipse(c, 328, 200, 5, 7, INK); ellipse(c, 393, 200, 5, 7, INK);
  line(c, [[355, 206], [350, 219], [364, 219]], '#a6674a', 3);
  const mouth = active ? 14 + Math.sin(time * 13) * 5 : 14;
  ellipse(c, 360, 243, 25, mouth, '#683c30', INK, 3);
  box(c, 343, 234, 34, 6, '#fff5d8', 2, null, 0);
  line(c, [[300, 215], [309, 212]], '#d9795b', 4); line(c, [[412, 213], [421, 216]], '#d9795b', 4);
  star(c, 444, 147, 17, '#f16e44', 0.3); star(c, 276, 157, 12, YELLOW, -0.2);
  c.restore();
  box(c, 144, 349, 432, 74, '#cb945f', 12, INK, 4);
  box(c, 147, 346, 426, 13, '#f1c38a', 5, INK, 2);
  box(c, 279, 365, 162, 38, '#fff2c8', 5, INK, 2);
  text(c, '全勤奖回收处', 360, 384, 20, INK, 'center', 900);
  box(c, 165, 304, 70, 47, '#62867d', 6, INK, 3);
  box(c, 171, 310, 58, 33, '#e0eccf', 3, INK, 1.5); text(c, '迟到 +1', 200, 327, 12, '#a74c35');
  line(c, [[200, 351], [200, 359]], INK, 5);
  cup(c, 530, 326, 1.1, -0.12, true);
  c.restore();
}

export function render(ctx, state) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, 720, 720); ctx.clip();
  if (state.mode === 'late') {
    drawBoss(ctx, state); ctx.restore(); return;
  }
  const camera = state.camera || { x: 0, y: 0 };
  const city = (state.width || 720) > 720 || (state.height || 720) > 720;
  const junctions = city && state.junctions?.length ? state.junctions : [{ ox: 0, oy: 0 }];
  ctx.fillStyle = '#e9dfbf'; ctx.fillRect(0, 0, 720, 720);
  ctx.save(); ctx.translate(-camera.x, -camera.y);
  for (const junction of junctions) {
    const x = junction.ox || 0; const y = junction.oy || 0;
    if (x > camera.x + 720 || x + 720 < camera.x || y > camera.y + 720 || y + 720 < camera.y) continue;
    ctx.drawImage(getBackground(city ? junction : null), x, y, 720, 720);
  }
  const t = state.worldTime || 0;
  const time = state.time || t;
  companyMarker(ctx, state);
  segmentGuide(ctx, state);
  for (const event of state.events || (state.event ? [state.event] : [])) drawPortal(ctx, event, time);
  trafficWarnings(ctx, state);
  // Render by logical foot position so pedestrians and scooters layer naturally.
  const actors = (state.vehicles || []).filter(v => v.x > camera.x - 120 && v.x < camera.x + 840 && v.y > camera.y - 100 && v.y < camera.y + 850).map(v => ({ y: v.y, kind: 'vehicle', v }));
  if (!state.effect && state.player) actors.push({ y: state.player.y, kind: 'hero' });
  actors.sort((a, b) => a.y - b.y);
  for (const actor of actors) {
    if (actor.kind === 'vehicle') {
      if (actor.v.type === 'car') drawCar(ctx, actor.v);
      else drawBike(ctx, actor.v, t);
      dynamicCue(ctx, actor.v, time);
    }
    else {
      const p = state.player; const inv = p.invulnerable > 0;
      const alpha = inv && Math.floor(time * 9) % 2 ? 0.4 : 1;
      if (inv) ellipse(ctx, p.x, p.y, 23, 13, '#c6edae30', '#c3e69e', 1.8);
      drawHero(ctx, p.x, p.y, t, { moving: !!p.moving, phone: state.looking, alpha, scale: 1.13 });
      if (state.looking) {
        ellipse(ctx, p.x, p.y - 66, 11, 11, PAPER, INK, 1.5); text(ctx, '…', p.x, p.y - 66, 13, INK);
      }
    }
  }
  ctx.restore();
  // Cinematics are viewport effects; their origin follows the camera transform once.
  if (state.effect) {
    const effect = { ...state.effect, x: (state.effect.x ?? state.player.x) - camera.x, y: (state.effect.y ?? state.player.y) - camera.y };
    drawEffect(ctx, { ...state, player: { ...state.player, x: state.player.x - camera.x, y: state.player.y - camera.y }, effect });
  }
  // Soft inner ink border makes the scene read like a comic panel.
  pathRound(ctx, 1.5, 1.5, 717, 717, 14); ctx.strokeStyle = '#17382f40'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}
