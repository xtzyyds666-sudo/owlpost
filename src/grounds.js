// 湖岸、船屋、下山石阶
const stairPath = [
    [19, 24, 25],
    [24, 21, 31],
    [36, 12, 34],
    [39, 7, 39],
    [44, 1.1, 43],
  ],
  walkSteps = [];
for (let j = 1; j < stairPath.length; j++) {
  let a = V(...stairPath[j - 1]),
    b = V(...stairPath[j]),
    d = b.clone().sub(a),
    n = Math.ceil(max(d.length() / 1, abs(d.y) / 0.48)),
    yaw = Math.atan2(d.x, d.z);
  for (let k = 0; k < n; k++) {
    let p = a.clone().lerp(b, k / n);
    walkSteps.push(p);
    box(p.x, p.y - 1.52, p.z, 3.65, 3.24, 1.38, 0x99958c, rock, yaw);
    if (k % 6 === 0) torch(p.x - 1.64 * cos(yaw), p.y, p.z + 1.64 * sin(yaw), 1.81);
  }
}
for (let j = 0; j < 48; j++) {
  let x = -93 + j,
    z = -2 + 1.3 * sin(j * 0.14);
  box(x, terrain(x, z) + 0.025, z, 1.09, 0.17, 2.72, 0x907862, rock);
  if (j % 8 === 0) torch(x, terrain(x, z + 1.4), z + 1.4, 1.8);
}
for (let k = 0; k < 34; k++) {
  let z = 43 + k * 0.52;
  box(44, 0.92, z, 4.5, 0.35, 0.49, 0x9a6b47, plain);
  if (k % 8 === 0)
    for (let s of [-1, 1]) {
      cyl(44 + s * 2, 0.68, z, 0.19, 3, wood, 0.19, 8, plain);
      if (k % 16 === 0) torch(44 + s * 2, 2.21, z, 1.4);
    }
}
wing(50, 40, 7.8, 9, 5.5, 5, 1);
for (let i = 0; i < 3; i++) {
  box(50, -0.1, 36 + i * 3, 9, 2.36, 3.1, 0x776959);
}
for (let i = 0; i < 120; i++) {
  let a = range(-1.2, 1.8),
    x = sin(a) * range(57, 66),
    z = cos(a) * range(43, 54) - 7;
  if (abs(x - 44) > 4)
    add(crag, plain, x, -0.21, z, range(0.5, 2.22), range(0.7, 2.76), range(1, 3.12), 0x414d62, a);
}
// 远近松林共用分层松冠几何体
const firG = (() => {
  let p = [];
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 7; k++) {
      let a = (k * tau) / 7 + j,
        b = ((k + 1) * tau) / 7 + j,
        r = 0.25 - 0.043 * j;
      p.push(
        r * cos(a),
        0.12 + 0.18 * j,
        r * sin(a),
        0,
        0.59 + j * 0.137,
        0,
        r * cos(b),
        0.12 + 0.18 * j,
        r * sin(b),
      );
    }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
})();
function fir(x, z, h) {
  let y = terrain(x, z);
  if (
    y < 0.48 ||
    (abs(x + 101) < 12 && abs(z + 4) < 24) ||
    hypot(x + 73, z + 3) < 13 ||
    hypot((x - 91) * 1.32, z + 79) < 54 ||
    abs(z - (-0.712 * x + 0.2)) < 5 ||
    (abs(x + 117) < 5 && z > -55 && z < -12)
  )
    return;
  let co = C(0x19483f).multiplyScalar(range(0.42, 1.35));
  add(firG, plain, x, y - 0.32, z, h, h, h, co, rnd() * tau);
  if (h > 5) cyl(x, y + h * 0.16, z, h * 0.033, h * 0.38, 0x49362d, h * 0.02, 5, plain);
}
for (let i = 0; i < (coarse||!gpu?1100:2180); i++) {
  let x = range(-196, 190),
    z = range(-190, 147);
  if ((x < -92 || z < -53) && hypot(x, z) > 64) fir(x, z, range(4, 15));
}
for (let i = 0; i < (coarse||!gpu?260:345); i++) fir(range(-153, -104), range(-112, -20), range(7, 15));
for (let i = 0; i < 243; i++) {
  let a = rnd() * tau,
    x = 57.8 * sin(a),
    z = -7 + 41.1 * cos(a);
  if (z < 10 || (x < 12 && x > -40) || x > 46) fir(x + range(-4, 4), z + range(-3, 3), range(2.8, 8.4));
}
for (let j = 0; j < 55; j++) {
  let x = -118 + range(-9, 9),
    z = -49 + range(-14, 14),
    y = terrain(x, z),
    r = range(0.17, 0.51);
  cyl(x, y + 0.29, z, 0.08, 0.66, 0x9bd7ff, 0.06, 6, plain);
  sphere(x, y + 0.63, z, r, 0x37beff, bright, 0.57);
  glow(x, y + 0.68, z, 2.42, 0x308eff, 0.75);
}
let shroomLight = new T.PointLight(0x209aff, 24, 14);
shroomLight.position.set(-117, terrain(-117, -46) + 1.6, -46);
scene.add(shroomLight);
// 林边石屋与瓜圃
cyl(-101, 17.6, -4, 5.6, 5.24, base, 5.6, 8, rock, Math.PI / 8);
cyl(-101, 22.82, -4, 6.58, 5.7, 0x584536, 1, 8, slates, Math.PI / 8);
box(-101, 16.96, 1.28, 2.13, 3.86, 0.23, wood, plain);
for (let j = 0; j < 8; j++) box(-101.9 + j * 0.256, 16.96, 1.42, 0.24, 3.78, 0.08, 0x683d21, plain);
for (let y of [15.42, 18.61]) box(-101, y, 1.52, 2.08, 0.146, 0.08, 0x372921, plain);
for (let s of [-1, 1]) box(-101 + s * 1.15, 16.97, 1.47, 0.16, 3.94, 0.28, 0x51352a, plain);
box(-101, 19, 1.48, 2.68, 0.22, 0.38, 0x56341b, plain);
sphere(-100.3, 16.98, 1.59, 0.11, gold);
box(-98.43, 22, -5, 1.45, 8.2, 1.38, 0x908077);
box(-98.43, 26.18, -5, 1.72, 0.38, 1.76, edge);
solid(-101, -4, 10.15, 10.3, 15, 10);
for (let j = 1; j <= 7; j++) {
  let a = (j * tau) / 8;
  windowAt(-101 + sin(a) * 5.26, 16.25, -4 + cos(a) * 5.26, 1.56, 2.56, a, true);
}
for (let x of [-102.65, -99.35]) torch(x, 15, 1.81, 2.7);
for (let j = 0; j < 7; j++) box(-101, 15.04, 2 + j, 2.56, 0.16, 0.91, 0x908576);
for (let j = 0; j < 23; j++) {
  let x = -101 + (j % 2 ? 1 : -1) * range(2.1, 7.15),
    z = range(2.2, 8.23),
    r = range(0.26, 0.75),
    y = 15 + r * 0.75,
    g = groupAt(x, y, z);
  inside(g, () => {
    for (let k = 0; k < 8; k++)
      sphere(
        0.39 * r * sin((k * tau) / 8),
        0,
        0.39 * r * cos((k * tau) / 8),
        r * 0.64,
        k % 2 ? 0xea6517 : 0xff8417,
        plain,
        1.35,
      );
    cyl(0, r * 0.96, 0, r * 0.12, r * 0.52, 0x695328, r * 0.09, 6, plain);
  });
  floating(g, '南瓜', x, y, z, r * 1.16);
}
for (let a of [-1, 1]) {
  for (let j = 0; j < 8; j++) cyl(-101 + 8 * a, 15.61, 2 + j, 0.085, 1.24, wood, 0.082, 6, plain);
  for (let y of [15.48, 16]) box(-101 + 8 * a, y, 5.44, 0.12, 0.11, 7.5, wood, plain);
}
const hutLight = new T.PointLight(0xff8a33, 37, 13, 1.5);
hutLight.position.set(-101, 18, 4);
scene.add(hutLight);
// 打人柳
const limbGroups = [],
  wy = terrain(-73, -8);
cyl(-73, wy + 3.55, -8, 2.31, 7.66, 0x503528, 1.54, 10, plain);
for (let i = 0; i < 11; i++) {
  let a = (tau * i) / 11,
    g = groupAt(-73, wy + range(5, 7.1), -8, a);
  limbGroups.push(g);
  inside(g, () => {
    let end = V(range(6.3, 9.6), range(2.15, 8), 0),
      mid = V(4, range(1.8, 4.13), 0.72);
    rod(V(), mid, 0.86, 0x56402e, plain, 0.55);
    rod(mid, end, 0.56, 0x56402e, plain, 0.18);
    for (let j = 0; j < 4; j++) {
      let tip = end.clone().add(V(range(-1, 2), range(-2, 2.3), range(-2.5, 2.5)));
      rod(end, tip, 0.25, wood, plain, 0.04);
      add(crag, plain, tip.x, tip.y, tip.z, 1.8, 1, 1.5, 0x415539);
      rod(tip, tip.clone().add(V(0.5, -3, 0.3)), 0.12, 0x486233, plain, 0.032);
    }
  });
}
// 魁地奇球场
const pitch = groupAt(91, 13.18, -79);
inside(pitch, () => {
  add(clockGeo, plain, 0, 0.023, 0, 28, 45, 1, 0x397b53, 0, -Math.PI / 2);
  for (let k = 0; k < 104; k++) {
    let a = (tau * k) / 104;
    box(
      sin(a) * 23,
      0.055,
      cos(a) * 39,
      2.61,
      0.04,
      0.18,
      0xfff4cf,
      banner,
      Math.atan2(sin(a) * 39, cos(a) * 23),
    );
    for (let j = 0; j < 3; j++)
      box(
        sin(a) * (26 + j * 1.5),
        1.1 + j * 1.6,
        cos(a) * (43 + j * 1.33),
        3.12,
        2,
        2.1,
        j % 2 ? wood : 0x98654a,
        plain,
        Math.atan2(sin(a) * 43, cos(a) * 26),
      );
  }
  hoop(0, 0.065, 0, 6, edge, banner, 0, Math.PI / 2);
  box(0, 0.082, 0, 46, 0.04, 0.19, 0xe9e5c7, banner);
  for (let j = 0; j < 16; j++) {
    let a = ((j + 0.5) * tau) / 16,
      x = sin(a) * 28,
      z = cos(a) * 45;
    for (let i = 0; i < 4; i++)
      cyl(
        x,
        1.6 + i * 3.16,
        z,
        2.35,
        3.22,
        i === 3 ? houses[j % 4] : i === 2 ? 0x867052 : 0x694f38,
        2.35,
        8,
        plain,
      );
    cyl(x, 14.37, z, 2.9, 3.96, roof, 0.08, 8, slates);
    flag(x, 16, z, 3.4, houses[j % 4]);
    for (let i = 0; i < 4; i++)
      box(x + sin(i * 1.57) * 2.32, 6.42, z + cos(i * 1.57) * 2.32, 0.31, 12.82, 0.31, edge, plain);
  }
  for (let s of [-1, 1])
    for (let j = -1; j <= 1; j++) {
      let y = j === 0 ? 12.5 : 9.2;
      cyl(j * 5, y / 2, s * 31, 0.127, y, gold, 0.087, 9, banner);
      hoop(j * 5, y, s * 31, 1.79, 0xffc043, lit);
    }
});
function winged(g, r) {
  inside(g, () => {
    sphere(0, 0, 0, r, 0xffb622, lit);
    hoop(0, 0, 0, r * 1.32, 0xffd46c, lit);
    glow(0, 0, 0, r * 8, 0xffc12a, 0.85);
    for (let s of [-1, 1])
      for (let k = 0; k < 4; k++)
        rod(
          V(0.86 * r * s, 0.25 * r, 0),
          V((3.26 - 0.32 * k) * r * s, (1.77 - 0.55 * k) * r, 0),
          r * 0.19,
          0xffea93,
          lit,
          r * 0.035,
          5,
        );
  });
}
const snitch = groupAt(91, 20, -79);
winged(snitch, 0.28);
const badgeData = [
  [19, 26, 10, '大礼堂的长桌之间'],
  [26.62, 66.7, -17.2, '天文塔的星象仪旁'],
  [-97.55, 16.86, 4.3, '小屋前的南瓜地'],
  [42.96, 2.84, 57.34, '黑湖码头的尽头'],
  [-117, terrain(-117, -40) + 2, -40, '禁林的蓝光蘑菇旁'],
];
let collected = new Set();
try {
  collected = new Set(JSON.parse(localStorage.getItem('hw-tokens-3') || '[]'));
} catch {}
const badges = badgeData.map(([x, y, z], i) => {
  let g = groupAt(x, y, z);
  winged(g, 0.32);
  g.visible = !collected.has(i);
  return g;
});
// 猫头鹰，每一侧翅膀共享一组实例
const flock = [];
for (let j = 0; j < 3; j++) {
  const m = new T.InstancedMesh(j === 0 ? ball : cube, plain, 12);
  m.frustumCulled = false;
  for (let i = 0; i < 12; i++) m.setColorAt(i, C(i % 3 ? 0x867569 : 0xdfd6bb));
  scene.add(m);
  batches.push(m);
  flock.push(m);
}
flush();

// 同材质的运动部件在每帧更新实例矩阵，不为单个南瓜、旗帜或树枝单独绘制。
const movingBatches = [];
if (gpu) {
  const mergeable = new Set([
    ...flags,
    ...limbGroups,
    ...floats.filter((f) => f.type === '南瓜').map((f) => f.o),
    ...badges,
    ...stairGroups,
  ]);
  const pools = new Map();
  for (let b of batches) {
    let g = b.parent;
    if (!mergeable.has(g)) continue;
    let id = b.geometry.id + '-' + b.material.id;
    if (!pools.has(id)) pools.set(id, { parts: [], n: 0 });
    let pool = pools.get(id);
    pool.n += b.count;
    pool.parts.push({ g, b });
    g.remove(b);
  }
  for (let { parts, n } of pools.values()) {
    let first = parts[0].b,
      m = new T.InstancedMesh(first.geometry, first.material, n);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false;
    m.receiveShadow = first.receiveShadow;
    movingBatches.push({ parts, m });
    scene.add(m);
    let c = C(0xffffff),
      offset = 0;
    for (let { b } of parts)
      for (let j = 0; j < b.count; j++) {
        b.getColorAt(j, c);
        m.setColorAt(offset++, c);
      }
  }
}
const instanceTemp = new T.Matrix4(),
  tiny = new T.Matrix4().makeScale(0.00001, 0.00001, 0.00001).setPosition(0, -220, 0);
function updateMovingBatches() {
  for (let { parts, m } of movingBatches) {
    let i = 0;
    for (let { g, b } of parts)
      for (let j = 0; j < b.count; j++) {
        b.getMatrixAt(j, instanceTemp);
        m.setMatrixAt(i++, g.visible ? instanceTemp.premultiply(g.matrixWorld) : tiny);
      }
    m.instanceMatrix.needsUpdate = true;
  }
}
