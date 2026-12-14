// 城堡群。平台标高 24，南为 +Z。
const beacons = [],
  flags = [];
function flag(x, y, z, h, co) {
  cyl(x, y + h / 2, z, 0.055, h, gold, 0.04, 6, plain);
  sphere(x, y + h, z, 0.125, gold);
  let o = groupAt(x, y + h - 0.34, z);
  inside(o, () => {
    box(1.11, -0.57, 0, 2.2, 1.17, 0.055, co, banner);
    box(0.18, -0.57, 0.03, 0.09, 1.17, 0.07, gold, banner);
    box(1.22, -0.57, 0.035, 0.46, 0.46, 0.05, gold, banner, 0, 0, 0.79);
  });
  flags.push(o);
}
function spire(x, y, z, r, h, detail = true) {
  let n = r > 3 ? 20 : 12;
  cyl(x, y + 0.13, z, r * 1.07, 0.32, iron, r * 1.07, n, plain);
  cyl(x, y + 0.36 + h * 0.075, z, r * 1.13, h * 0.15, roof, r * 0.84, n, slates);
  cyl(x, y + 0.36 + h * 0.575, z, r * 0.86, h * 0.85, roof, 0.033, n, slates);
  for (let t of [0.16, 0.57, 0.87]) {
    let rr = (1 - t) * r * 1.03 + 0.03;
    cyl(x, y + 0.36 + h * t, z, rr, 0.137, t > 0.6 ? gold : 0x50617b, rr, n, plain);
  }
  if (detail) {
    for (let j = 0; j < 7; j++) {
      let a = (j * tau) / 7,
        bx = x + 0.72 * r * sin(a),
        bz = z + 0.72 * r * cos(a);
      cyl(bx, y + h * 0.235, bz, r * 0.14, h * 0.153, base, r * 0.14, 8, rock);
      cyl(bx, y + h * 0.397, bz, r * 0.17, h * 0.19, roof, 0, 8, slates);
      windowAt(x + 0.855 * r * sin(a), y + h * 0.18, z + 0.855 * r * cos(a), r * 0.12, h * 0.112, a);
    }
  }
  cyl(x, y + h + 1, z, 0.083, 2.18, gold, 0.034, 7, plain);
  sphere(x, y + h + 0.61, z, 0.23, gold);
  if (detail) flag(x, y + h + 0.44, z, 2.9, houses[floor(rnd() * 4)]);
}
function tower(x, z, r, y, h, cap = 12, grand = false, collision = true) {
  let n = r > 3.2 ? 20 : 12,
    levels = max(1, floor(h / 5.4)),
    top = y + h;
  cyl(x, y + h / 2, z, r, h, base, r, n);
  if (collision) solid(x, z, r * 1.7, r * 1.7, y, cap + h);
  cyl(x, y + 1, z, r + 0.5, 2, 0x7f7c80, r + 0.22, n);
  for (let j = 1; j <= levels; j++) {
    let level = y + ((j - 0.79) * h) / levels,
      large = j === levels && grand;
    if (j === levels || j % 2 === 0) cyl(x, level - 0.71, z, r + 0.21, 0.39, edge, r + 0.24, n, plain);
    let cnt = grand ? 12 : r > 3 ? 9 : 6;
    for (let k = 0; k < cnt; k++) {
      let a = (k * tau) / cnt;
      windowAt(
        x + (r + 0.03) * sin(a),
        level,
        z + (r + 0.03) * cos(a),
        large ? 1.13 : min(0.83, r * 0.28),
        large ? 3.8 : min(3, h / levels - 0.92),
        a,
        large,
      );
    }
  }
  for (let k = 0; k < (r > 3 ? 12 : 8); k++) {
    let a = ((k + 0.5) * tau) / (r > 3 ? 12 : 8);
    box(x + r * sin(a), top - 0.82, z + r * cos(a), 0.38, 1.44, 0.61, edge, rock, a);
  }
  cyl(x, top - 0.1, z, r + 0.25, 0.72, edge, r + 0.54, n);
  cyl(x, top + 0.37, z, r + 0.53, 0.26, iron, r + 0.61, n, plain);
  if (cap) spire(x, top + 0.52, z, r + 0.41, cap, r > 3.5);
  return top + 0.5;
}
function gable(x, y, z, w, d, h) {
  let slope = Math.atan2(h, w * 0.5),
    width = hypot(w * 0.5, h);
  for (let s of [-1, 1]) {
    box(x + (s * w) / 4, y + h / 2, z, width + 0.62, 0.52, d + 1.28, roof, slates, 0, 0, -s * slope);
    for (let j of [-1, 1])
      box(
        x + (s * w) / 4,
        y + h / 2,
        z + j * (d * 0.5 + 0.58),
        width + 0.6,
        0.65,
        0.36,
        edge,
        plain,
        0,
        0,
        -s * slope,
      );
  }
  box(x, y + h + 0.24, z, 0.54, 0.44, d + 1.46, gold, plain);
  const g = cached('gable', () => {
    let s = new T.Shape();
    s.moveTo(-0.5, 0);
    s.lineTo(0, 1);
    s.lineTo(0.5, 0);
    s.lineTo(-0.5, 0);
    return new T.ShapeGeometry(s);
  });
  for (let j of [-1, 1]) add(g, rock, x, y, z + (j * d) / 2, w, h, 1, base);
  for (let j of [-1, 1]) cyl(x, y + h + 1.24, z + (j * d) / 2, 0.16, 2.3, gold, 0, 7, plain);
}
function wing(x, z, w, d, h, peak, y = 24) {
  box(x, y + h / 2, z, w, h, d);
  solid(x, z, w, d, y, h + peak);
  gable(x, y + h, z, w, d, peak);
  for (let s of [-1, 1]) {
    let count = floor(d / 3.9);
    for (let j = 0; j < count; j++) {
      let zz = z + ((j + 0.5 - count / 2) * d) / count;
      for (let l = 0; l < floor(h / 5); l++)
        windowAt(x + s * (w * 0.5 + 0.045), y + 1.12 + 5 * l, zz, 1.22, 3.28, (s * Math.PI) / 2);
      box(x + s * w * 0.5, y + h * 0.47, zz - (d / count) * 0.49, 0.86, h * 0.94, 0.53, edge);
    }
    for (let i = -1; i <= 1; i++)
      for (let l = 0; l < floor(h / 5); l++)
        windowAt(
          x + i * w * 0.28,
          y + 1.08 + 5 * l,
          z + s * (d * 0.5 + 0.045),
          1.12,
          3.28,
          s > 0 ? 0 : Math.PI,
        );
  }
}
for (let a of [
  [-37, -8, 10, 33, 17, 7],
  [-21, -20, 13, 23, 22, 10],
  [7, -22, 11, 17, 27, 11],
  [36, -4, 10, 25, 15, 7],
  [0.5, -32, 8, 13, 18, 5],
])
  wing(...a);
for (let p of [
  [-42, -18, 4, 24, 23, 13],
  [-34, -22, 4.6, 24, 29, 17],
  [-37, 6, 3.5, 24, 21, 12],
  [-24, -27, 5.2, 24, 34, 17],
  [-14, -29, 3.3, 24, 25, 12],
  [-18, -9, 3.8, 24, 28, 15],
  [-9, -22, 4, 24, 37, 16],
  [4, -29, 3.2, 24, 32, 20],
  [14, -25, 3.1, 24, 35, 13],
  [8, -10.5, 2.07, 24, 21, 12],
  [39, -16, 4.2, 24, 19, 14],
  [39, 8, 3.5, 24, 18, 13],
  [46, -2, 2.8, 22, 14, 8],
  [-13, 10, 3.1, 24, 21, 14],
  [4, 8, 2.24, 24, 17, 10],
  [-41, 13, 2.33, 22, 14, 9],
  [33, 17, 2.45, 24, 13, 9],
  [-8, 23, 2.5, 21, 10, 8],
  [7, 23, 2.2, 21, 9, 7],
  [30, 22, 2.2, 22, 12, 8],
])
  tower(...p);
// 天文塔、外挑石台和黄铜浑天仪
tower(25, -22, 6, 24, 40, 0, true);
cyl(25, 64.7, -22, 9.5, 0.54, edge, 9.5, 32);
tower(25, -22, 3.55, 65, 8, 17, true);
for (let i = 0; i < 32; i++) {
  let a = (tau * i) / 32,
    x = 25 + 9 * sin(a),
    z = -22 + 9 * cos(a);
  cyl(x, 65.58, z, 0.13, 1.25, edge, 0.13, 7, plain);
  box(x, 66.18, z, 1.88, 0.22, 0.29, gold, plain, a);
  if (i % 4 === 0) {
    rod(V(25 + 5.6 * sin(a), 60, -22 + 5.6 * cos(a)), V(x, 64.62, z), 0.41, base, rock);
    torch(x, 65, z, 1.63);
  }
}
const orrery = groupAt(25, 66.83, -15.52);
inside(orrery, () => {
  for (let j = 0; j < 3; j++) hoop(0, 0, 0, 1.02 + j * 0.22, 0xffc358, banner, j * 0.86, j * 0.52);
  sphere(0, 0, 0, 0.29, 0xffbb44, bright);
  glow(0, 0, 0, 3.8);
});
cyl(25, 65.36, -15.52, 0.62, 0.87, gold, 0.4, 12, plain);
// 主塔，中庭保留贯通通道与旋转阶梯
const stairGroups = [];
for (let s of [-1, 1]) {
  box(-4 + s * 9.5, 42, -5, 1, 36, 20);
  solid(-4 + s * 9.5, -5, 1, 20, 24, 36);
  box(-4 + s * 6.27, 42, 5, 7.46, 36, 1);
  solid(-4 + s * 6.27, 5, 7.46, 1, 24, 36);
  for (let k = 0; k < 6; k++)
    for (let j = 0; j < 2; j++)
      windowAt(-4 + s * (4.65 + 2.38 * j), 25 + 5.8 * k, 5.57, 1.19, 3.6, 0, k === 5);
  for (let k = 0; k < 6; k++)
    for (let j = 0; j < 5; j++)
      windowAt(-4 + s * 10.07, 25 + 5.8 * k, -13 + j * 3.83, 1.33, 3.74, s * Math.PI * 0.5);
  tower(-4 + s * 9, 4.7, 2.16, 24, 34, 12);
  tower(-4 + s * 9, -14, 2.8, 24, 38, 14);
}
box(-4, 42, -14.55, 20, 36, 0.9);
solid(-4, -14.55, 20, 0.9, 24, 36);
box(-4, 45.5, 5, 5.11, 29, 1);
box(-4, 60, -5, 21, 1.2, 21, edge);
spire(-4, 60.6, -5, 10.87, 24);
box(-4, 23.94, -5, 20, 0.3, 20, edge);
for (let i = 0; i < 5; i++) {
  windowAt(-4, 32 + i * 5.38, 5.58, 2.8, 4.6, 0, true);
  windowAt(-4, 25 + i * 6, -14.01, 3.1, 4.75, 0, true);
  let y = 24 + i * 6,
    o = groupAt(-4, y, -5);
  stairGroups.push(o);
  inside(o, () => {
    for (let j = 0; j < 22; j++) {
      box(0, ((j + 0.5) * 6) / 22, 6 - j * 0.56, 3.1, 0.35, 0.64, 0xb79c78);
      for (let s of [-1, 1])
        if (j % 2 === 0) cyl(s * 1.46, 1 + (j * 6) / 22, 6 - j * 0.56, 0.065, 1.5, gold, 0.065, 5, plain);
    }
    for (let s of [-1, 1]) rod(V(s * 1.46, 1.48, 6.3), V(s * 1.46, 7.42, -6.1), 0.09, gold);
  });
  for (let s of [-1, 1]) {
    box(-4 + s * 7.6, y + 5.84, -5, 3.46, 0.32, 18, wood, plain);
    box(-4, y + 5.84, -5 + s * 7.61, 12, 0.32, 3.33, wood, plain);
    torch(-4 + s * 6, y, -11);
  }
}
// 钟楼
box(-25, 38.5, 7, 12, 29, 11);
solid(-25, 7, 12, 11, 24, 40);
box(-25, 53, 7, 12.8, 0.94, 11.8, edge);
gable(-25, 53.5, 7, 12.9, 12, 11);
for (let s of [-1, 1]) {
  tower(-25 + s * 5.8, 12.3, 1.44, 24, 30, 8.5);
  for (let k = 0; k < 3; k++) windowAt(-25 + 3.12 * s, 25.45 + k * 5.34, 12.61, 1.14, 3.6);
}
const clockGeo = new T.CircleGeometry(1, 48);
for (let s of [-1, 1]) {
  add(clockGeo, clockFace, -25, 47.25, 7 + s * 5.65, 4.18, 4.18, 1, 0xffffff, s > 0 ? 0 : Math.PI);
  hoop(-25, 47.25, 7 + s * 5.71, 4.22, gold);
  glow(-25, 47.25, 7 + s * 5.95, 12, 0xffb137, 0.2);
}
add(lancetG, plain, -25, 25.1, 12.58, 3.55, 16.8, 1, 0x251e2c);
let pendulum = groupAt(-25, 41, 13);
inside(pendulum, () => {
  cyl(0, -5.2, 0, 0.088, 10.43, gold, 0.088, 8, banner);
  sphere(0, -10.56, 0, 0.89, gold, banner);
});
// 大礼堂
let hall = groupAt(19, 24, 5);
const floats = [];
function floating(o, type, x, y, z, r) {
  floats.push({ o, type, x, y, z, r, phase: rnd() * tau, start: -20 });
}
inside(hall, () => {
  box(0, 0.025, 0, 18, 0.23, 38, 0x8e7b6a);
  box(0, 0.151, 1, 1.51, 0.026, 32, 0x791c2f, plain);
  for (let s of [-1, 1]) box(0.68 * s, 0.168, 1, 0.043, 0.013, 32, gold, plain);
  gable(0, 15, 0, 18, 38, 10);
  for (let s of [-1, 1]) {
    box(8.62 * s, 7.5, 0, 0.76, 15, 38);
    solid(19 + 8.62 * s, 5, 0.76, 38, 24, 15);
    box(s * 5.83, 7.5, 18.62, 6.34, 15, 0.76);
    solid(19 + s * 5.83, 23.62, 6.34, 0.76, 24, 15);
    windowAt(s * 5.73, 2.16, 19.08, 3.1, 10.53, 0, true);
    for (let j = 0; j <= 8; j++) {
      let z = -19 + j * 4.75;
      box(9.34 * s, 6.5, z, 1.2, 13, 0.81, edge);
      box(9.54 * s, 2.5, z, 1.8, 5, 1, base);
      cyl(9.35 * s, 14.67, z, 0.65, 3.52, roof, 0, 4, slates, 0.785);
      box(8.05 * s, 7, z, 0.49, 14, 0.69, 0x9e846a);
      if (j < 8) {
        windowAt(s * 9.06, 3.26, z + 2.35, 2.62, 9.53, (s * Math.PI) / 2, true);
        windowAt(s * 8.17, 2.3, z + 2.35, 2.57, 10.75, (-s * Math.PI) / 2, true);
        torch(s * 7.55, 0.2, z + 2.28, 2.82);
      }
    }
  }
  box(0, 11.42, 18.62, 5.35, 7.2, 0.76);
  box(0, 7.5, -18.62, 18, 15, 0.76);
  solid(19, -13.62, 18, 0.76, 24, 15);
  for (let x of [-5, 0, 5]) windowAt(x, 3, -18.16, 3.9, 11.5, 0, true);
  windowAt(0, 9, 19.14, 4.36, 12.14, 0, true);
  for (let j = 0; j < 4; j++) {
    let x = [-5.58, -2.33, 2.33, 5.58][j];
    box(x, 1.05, 1.6, 1.66, 0.19, 25.4, wood, plain);
    for (let s of [-1, 1]) {
      box(x + s * 1.14, 0.59, 1.5, 0.42, 0.16, 25, 0x935627, plain);
      for (let i = 0; i < 9; i++) {
        let z = i * 2.9 - 10;
        box(x + s * 0.62, 0.55, z, 0.17, 0.95, 0.2, wood, plain);
        box(x + s * 1.14, 0.38, z, 0.2, 0.56, 0.2, wood, plain);
        cyl(x + s * 0.55, 1.17, z, 0.23, 0.05, 0xf7db90, 0.28, 12, plain);
        cyl(x + s * 0.37, 1.28, z + 0.47, 0.074, 0.24, gold, 0.108, 7, plain);
      }
    }
    for (let z = -9; z < 14; z += 3) {
      cyl(x, 1.47, z, 0.063, 0.68, 0xe6d3a2, 0.063, 6, plain);
      sphere(x, 1.89, z, 0.068, ember, bright, 1.9);
      glow(x, 1.89, z, 1);
    }
    box(x, 10.8, -12.5, 2.23, 7, 0.1, houses[j], banner);
    box(x, 7.36, -12.49, 1.56, 1.56, 0.105, houses[j], banner, 0, 0, Math.PI / 4);
    for (let i = 0; i < 4; i++) box(x, 8.12 + 0.25 * i, -12.415, 1.5, 0.05, 0.025, gold, banner);
    for (let i = 0; i < 3; i++)
      box(x + (0.36 * i - 0.36), 11.91, -12.415, 0.15, 0.15, 0.025, gold, banner, 0, 0, Math.PI / 4);
    for (let s of [-1, 1]) box(x + s, 10.8, -12.43, 0.075, 7, 0.08, gold, banner);
    box(x, 10.5, -12.4, 1.08, 1.08, 0.1, gold, banner, 0, 0, 0.785);
    hoop(x, 10.5, -12.3, 0.44, 0xffe08a, lit);
  }
  box(0, 0.29, -15, 15, 0.44, 5.25, wood, plain);
  box(0, 1.37, -14, 13, 0.2, 1.4, wood, plain);
  for (let j = -4; j <= 4; j++) {
    box(j * 1.38, 1.09, -15, 0.93, 1.3, 0.84, wood, plain);
    box(j * 1.38, 2, -15.45, 0.95, 2.8, 0.2, 0x81232d, plain);
  }
  box(0, 14.94, 0, 17.3, 0.12, 37, 0x101b47, banner);
  for (let i = 0; i < 500; i++)
    sphere(range(-8, 8), 14.83, range(-18, 18), range(0.012, 0.05), 0xc1dbff, lit);
  for (let j = 0; j < 8; j++)
    for (let s of [-1, 1]) rod(V(8 * s, 11, 16 - j * 4.5), V(5 * s, 15, 16 - j * 4.5), 0.21, wood);
});
// 浮烛在三组实例缓冲区中共享绘制调用
const candleCount = 244,
  candleMeshes = [];
for (let j = 0; j < 2; j++) {
  const m = new T.InstancedMesh(
    j ? glintG : new T.CylinderGeometry(1, 1, 1, 6),
    j ? bright : plain,
    candleCount,
  );
  m.frustumCulled = false;
  for (let i = 0; i < candleCount; i++) m.setColorAt(i, C(j ? 0xffa627 : 0xffedbb));
  hall.add(m);
  batches.push(m);
  candleMeshes.push(m);
}
for (let i = 0; i < candleCount; i++)
  floating(i, '蜡烛', range(-7.6, 7.6), range(4.5, 12.8), range(-16, 17), 0.34);
for (let z of [-6, 8, 19]) {
  let l = new T.PointLight(0xff9e44, 32, 18, 1.65);
  l.position.set(19, 29, z);
  scene.add(l);
}
// 石桥、拱券、桥灯
const bStart = V(-25, 24, 18),
  bEnd = V(-98, 24, 70),
  bd = bEnd.clone().sub(bStart),
  bridgeLen = bd.length(),
  ba = Math.atan2(-bd.z, bd.x),
  bridge = groupAt(-25, 24, 18, ba);
const archShape = new T.Shape();
archShape.moveTo(-0.5, 1);
archShape.lineTo(-0.5, 0);
for (let k = 0; k <= 16; k++) {
  let a = (Math.PI * k) / 16;
  archShape.lineTo(-0.5 * cos(a), 0.82 * sin(a));
}
archShape.lineTo(0.5, 1);
archShape.lineTo(-0.5, 1);
const archGeo = new T.ExtrudeGeometry(archShape, { depth: 1, bevelEnabled: false });
inside(bridge, () => {
  let length = bridgeLen / 8;
  box(bridgeLen / 2, -0.63, 0, bridgeLen, 1.23, 6.5);
  for (let s of [-1, 1]) {
    box(bridgeLen / 2, 0.6, s * 3.07, bridgeLen, 1.22, 0.45, 0xa09387);
    box(bridgeLen / 2, 1.26, s * 3.07, bridgeLen, 0.15, 0.59, edge, plain);
  }
  for (let k = 0; k <= 8; k++) {
    let x = k * length;
    box(x, -13, 0, 2.44, 26, 6.46, 0x8b8581);
    box(x, -18, 0, 3.12, 16, 7.18, 0x706e72);
    box(x, -8.4, 0, 2.89, 0.75, 6.97, edge);
    for (let s of [-1, 1]) {
      box(x, -3.43, s * 3.14, 1.4, 10, 0.75, edge);
      box(x, 1.37, s * 3, 1.47, 0.42, 1.23, edge);
      torch(x, 1.6, s * 3, 1.72);
    }
    if (k < 8) {
      add(archGeo, rock, x + length / 2, -9, -3.12, length - 2.4, 8, 6.24, base);
      for (let j = 0; j <= 14; j++) {
        let a = ((j + 0.5) * Math.PI) / 15;
        box(
          x + length / 2 + (length - 2.16) * 0.5 * cos(a),
          -9 + 6.68 * sin(a),
          0,
          0.49,
          1.36,
          6.53,
          edge,
          plain,
          0,
          0,
          a,
        );
      }
    }
  }
});
for (let j = 0; j <= 19; j++) {
  let x = -12 + j * 2.35,
    z = 26.11 - 0.003 * x * x;
  if (x > 15 && x < 23) continue;
  box(x, 22.5, z, 2.46, 5.22, 1.32, 0x9c958e);
  box(x, 25.48, z, 0.95, 0.85, 1.23, edge);
  if (j % 3 === 0) torch(x, 25.8, z, 1.86);
}
for (let j = 0; j < 14; j++) box(-20 + j * 2.9, 24.025, 16, 3.1, 0.14, 5.25, 0x958b86);
for (let j = 0; j < 24; j++) box(-45 + j * 1.69, 24.03, 14.9, 1.82, 0.13, 3.62, 0x8d8481);
for (let s of [-1, 1]) {
  if (s < 0)
    for (let k = 0; k < 12; k++) {
      let a = (Math.PI * (k + 0.5)) / 12;
      box(19 + 2.82 * cos(a), 29.68 + 2.64 * sin(a), 24.1, 0.4, 0.72, 0.54, edge, plain, 0, 0, a);
    }
  box(19 + s * 2.8, 26.92, 24.2, 0.48, 5.92, 0.47, edge);
  torch(19 + s * 2.91, 24.1, 24.75, 3.64);
}
