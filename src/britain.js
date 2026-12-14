// 区域容器共享一台相机和天空。切换时只绘制当前区域。
const campus = new T.Group(),
  city = new T.Group(),
  lane = new T.Group();
const shared = [
  camera,
  sky,
  water,
  hemi,
  sun,
  wandLight,
  charmLight,
  sparkMesh,
  rainLines,
  rush,
  waveMesh,
  lightning,
  ...nearestLights,
];
for (const child of [...scene.children]) if (!shared.includes(child)) campus.add(child);
scene.add(campus, city, lane);
city.visible = lane.visible = false;
let doorPhase = -1,
  walkingIn = false,
  area = 0,
  phase = 0,
  portalStart = -1,
  gateway = false,
  platform = false,
  inTransit = false;
const zoneRoots = [campus, city, lane],
  landings = [
    [0, 0, 0],
    [0, 3.8, 15],
    [0, 3.8, 15],
  ],
  zoneBounds = [[], [], []];
const inkBlue = 0x253444,
  copper = 0xbf8848,
  ruby = 0x922633,
  brick = 0xad5744;
const townLamps = [],
  doors = [],
  placards = new Map(),
  areaMeshes = new Set();
function visibleUp(o) {
  for (let n = o; n; n = n.parent) if (!n.visible) return false;
  return true;
}
function cityBlock(i, x, z, w, d, h = 16) {
  zoneBounds[i].push([x - w / 2 - 0.41, x + w / 2 + 0.41, z - d / 2 - 0.41, z + d / 2 + 0.41, h + 2]);
}
function labelMat(txt, color, paper) {
  const key = [txt, color, paper].join('/');
  if (placards.has(key)) return placards.get(key);
  const tex = paint(768, 192, (g, w, h) => {
    g.fillStyle = paper;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = color;
    g.lineWidth = 5;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.lineWidth = 1.5;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = color;
    g.font = 'bold ' + (txt.length <= 4 ? 119 : 72) + 'px Georgia,"Noto Serif CJK SC",serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(txt, w / 2, h * 0.53, w - 62);
  });
  const m = matte(tex, 1.05);
  placards.set(key, m);
  return m;
}
function sign(txt, x, y, z, w, h, yaw = 0, paper = '#182e36', color = '#ffe1a3') {
  add(plane, labelMat(txt, color, paper), x, y, z, w, h, 1, 0xffffff, yaw);
}
function streetLight(x, z) {
  cyl(x, 4, z, 0.089, 4, inkBlue, 0.062, 8, plain);
  cyl(x, 2.45, z, 0.23, 0.9, iron, 0.12, 8, plain);
  cyl(x, 6, z, 0.31, 0.27, iron, 0.22, 6, plain);
  cyl(x, 6.44, z, 0.21, 0.69, 0xffc761, 0.32, 6, lit);
  cyl(x, 6.98, z, 0.44, 0.42, inkBlue, 0.04, 6, plain);
  glow(x, 6.48, z, 4, 0xffae4e, 0.74);
  beacons.push({ owner: parent, pos: V(x, 6.48, z), world: V(), d: 0 });
}
const cobbles = matte(
  paint(512, 512, (g) => {
    g.fillStyle = '#65626a';
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 12; y++)
      for (let x = -1; x < 8; x++) {
        let l = floor(range(147, 209)),
          a = (x + (y % 2) * 0.5) * 64,
          b = (y * 512) / 12;
        g.fillStyle = 'rgb(' + l + ',' + (l - 1) + ',' + (l - 5) + ')';
        g.beginPath();
        g.moveTo(a + 8, b + 2);
        g.lineTo(a + 55, b + 2);
        g.quadraticCurveTo(a + 62, b + 3, a + 62, b + 10);
        g.lineTo(a + 62, b + 34);
        g.quadraticCurveTo(a + 62, b + 41, a + 51, b + 40);
        g.lineTo(a + 8, b + 40);
        g.quadraticCurveTo(a + 2, b + 39, a + 2, b + 32);
        g.lineTo(a + 2, b + 10);
        g.quadraticCurveTo(a + 2, b + 2, a + 8, b + 2);
        g.fill();
        g.fillStyle = '#fff4ca60';
        g.fillRect(a + 8, b + 2, 47, 2);
        g.fillStyle = '#24142955';
        g.fillRect(a + 8, b + 38, 47, 2);
      }
    for (let i = 0; i < 19000; i++) {
      g.fillStyle = rnd() < 0.5 ? '#150b3120' : '#fffade20';
      g.fillRect(rnd() * 512, rnd() * 512, 2, 2);
    }
  }),
);
function strip(x, z, w, d, col) {
  const nx = Math.ceil(w / 5),
    nz = Math.ceil(d / 5);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++)
      box(
        x + w * ((i + 0.5) / nx - 0.5),
        1.85,
        z + d * ((j + 0.5) / nz - 0.5),
        w / nx,
        0.3,
        d / nz,
        col,
        cobbles,
      );
}
function londonBuilding(x, z, w, h, d) {
  box(x, 2 + h / 2, z, w, h, d, C(0x544450).multiplyScalar(range(0.74, 1.29)), rock);
  box(x, h + 2, z, w + 0.3, 0.43, d + 0.5, 0x68585b, plain);
  for (let i = 1; i < floor(h / 3); i++) {
    for (let j = 0; j < w - 1; j += 2.15)
      box(
        x - w * 0.5 + j + 1,
        i * 3 + 2,
        z + d * 0.5 + 0.02,
        1.17,
        1.65,
        0.07,
        rnd() > 0.48 ? 0xe5924d : 0x253449,
        rnd() > 0.58 ? banner : plain,
      );
    box(x, 3.46 + i * 3, z, w + 0.2, 0.19, d + 0.2, 0x9b7763, plain);
  }
  for (let a of [-1, 1]) box(x + a * w * 0.32, h + 3, z, 0.77, 2.5, 1.1, 0x58434a, rock);
}
function makeBus(x, z) {
  const bus = groupAt(x, 2, z, 0.2);
  inside(bus, () => {
    box(0, 2.46, 0, 3.8, 4.21, 8.7, 0xd42c26, plain);
    box(0, 4.69, 0, 3.74, 0.21, 8.64, 0xe05545, plain);
    for (let s of [-1, 1]) {
      for (let i = -3; i <= 3; i += 1.5)
        for (let j of [1.89, 3.84]) {
          box(s * 1.91, j, i, 0.05, 1.08, 1.24, 0xf09950, banner);
          box(s * 1.95, j, i, 0.04, 1.11, 0.08, 0x472f2f, plain);
        }
      for (let j of [2.16, 3.96]) box(0, j, s * 4.38, 3.48, 1.08, 0.08, 0x31404e, banner);
      for (let k of [-1, 1]) {
        rod(V(s * 1.72, 0.64, k * 2.71), V(s * 2.02, 0.64, k * 2.71), 0.68, 0x19181f, plain, 0.68, 16);
        sphere(s * 2, 0.69, k * 2.71, 0.27, 0xb0a99b);
      }
      box(s * 1.24, 1.1, 4.42, 0.54, 0.28, 0.08, 0xffde98, bright);
      glow(s * 1.24, 1.1, 4.58, 2, 0xff9f50, 0.8);
    }
    sign('24  •  KING’S CROSS', 0, 3.08, 4.46, 3.49, 0.61, 0, '#211e22');
  });
  cityBlock(1, x, z, 5, 9.2, 5);
}
function telephone(x, z) {
  box(x, 3.61, z, 1.45, 3.22, 1.52, 0xb0221e, plain);
  for (let a = 0; a < 4; a++) {
    let f = groupAt(x, 2, z, (a * Math.PI) / 2);
    inside(f, () => {
      box(0, 1.47, 0.79, 1.16, 2.36, 0.04, 0x6c766c, banner);
      for (let j = -1; j <= 1; j++) box(j * 0.31, 1.46, 0.83, 0.042, 2.4, 0.063, 0xaf3124, plain);
      for (let j = 0; j < 7; j++) box(0, 0.42 + j * 0.359, 0.83, 1.18, 0.044, 0.06, 0xac2e1d, plain);
    });
  }
  sign('TELEPHONE', x, 4.98, z + 0.816, 1.3, 0.32, 0, '#ffdda0', '#371b23');
  box(x, 5.29, z, 1.65, 0.22, 1.68, 0xe33430, plain);
  cityBlock(1, x, z, 1.58, 1.65, 3.6);
}
function train() {
  const engine = groupAt(2.45, 2, -12);
  inside(engine, () => {
    box(0, 1.12, -5, 3.72, 0.64, 11.92, 0x2c252d, plain);
    rod(V(0, 2.69, -7.92), V(0, 2.69, 0), 1.61, 0xb52526, plain, 1.61, 24);
    for (let i = 0; i <= 7; i++) {
      rod(V(0, 2.69, -i - 0.08), V(0, 2.69, -i + 0.04), 1.63, i === 0 ? gold : iron, plain, 1.63, 22);
    }
    rod(V(0, 2.69, 0.05), V(0, 2.69, 0.29), 1.52, 0x221e20, plain, 1.52, 32);
    hoop(0, 2.69, 0.33, 1.31, gold, banner);
    sign('5972', 0, 2.44, 0.41, 1.96, 0.64, 0, '#41131a');
    sphere(0, 3.26, 0.48, 0.26, 0xffcc72, bright);
    glow(0, 3.27, 0.61, 3, 0xffc561, 0.92);
    cyl(0, 4.99, -1.21, 0.45, 1.87, 0x201c22, 0.56, 14, plain);
    cyl(0, 5.95, -1.21, 0.74, 0.2, copper, 0.72, 16, plain);
    cyl(0, 4.47, -4, 0.64, 0.65, gold, 0.51, 14, plain);
    box(0, 2.97, -9.13, 3.8, 4, 3.4, 0x922127, plain);
    box(0, 5.13, -9.11, 4.24, 0.39, 3.74, 0x211b23, plain);
    box(0, 0.81, 0.83, 4.39, 0.57, 0.42, 0xc92525, plain);
    for (let s of [-1, 1]) {
      sphere(1.51 * s, 0.81, 1.09, 0.33, 0x393039);
      box(1.33 * s, 4.17, -7.36, 0.82, 1.24, 0.11, 0xffbb61, lit);
      for (let k = 0; k < 6; k++) {
        let z = -1 - k * 1.72;
        rod(V(s * 1.63, 1, z), V(s * 1.99, 1, z), 0.89, 0x251f26, plain, 0.89, 16);
        rod(V(s * 1.98, 1, z), V(s * 2.15, 1, z), 0.67, 0xb42620, plain, 0.67, 16);
        sphere(2.16 * s, 1, z, 0.2, copper);
      }
      box(2.22 * s, 1.12, -5, 0.14, 0.12, 9.1, edge, plain);
    }
    for (let i = 0; i < 3; i++) {
      let z = -17.6 - i * 13.3;
      box(0, 2.66, z, 4.1, 4.48, 13, 0x932328, plain);
      box(0, 4.96, z, 4.5, 0.39, 13.17, inkBlue, plain);
      for (let s of [-1, 1]) {
        for (let j = -5; j <= 5; j += 2) box(2.066 * s, 3.25, z + j, 0.09, 1.66, 1.49, 0xffad53, lit);
        box(2.1 * s, 2.13, z, 0.08, 0.13, 13, gold, banner);
      }
    }
  });
  for (let x of [1.29, 3.61]) box(x, 2.09, -32, 0.15, 0.19, 50, edge, plain);
  for (let i = 0; i < 46; i++) box(2.45, 2.02, -9 - i * 1.05, 3.73, 0.12, 0.39, wood, plain);
  cityBlock(1, 2.45, -33.7, 4.33, 45.9, 6);
}
inside(city, () => {
  strip(1, -9, 43, 98, 0x878082);
  strip(-24, -9, 9, 98, 0xb2a189);
  for (let j = -9; j <= 6; j++) londonBuilding(30, 6 * j, 13, range(8, 19), 5.77);
  for (let x = -85; x < 58; x += 9) londonBuilding(x, -65, 8.7, range(7, 22), 7);
  for (let i = 0; i < 17; i++) londonBuilding(-62, i * 6 - 57, 12, range(8, 14), 6);
  for (let i = 0; i < 8; i++) {
    streetLight(-25, i * 10 - 36);
    box(-28, 2.45, i * 10 - 36, 0.54, 0.92, 10, base);
  }
  // 泰晤士河对岸的钟楼轮廓
  box(-54, 17, -19, 7.1, 34, 7.1, 0x69585b, rock);
  for (let i = 0; i < 7; i++) box(-54 + i - 3, 16, -15.28, 0.35, 29, 0.39, copper, plain);
  for (let i = 0; i < 3; i++) box(-54, 31 + i * 3, -19, 8.12, 0.6, 8.12, edge, plain);
  box(-54, 34, -19, 7.71, 5.75, 7.71, 0x654a36, rock);
  for (let i = 0; i < 4; i++) {
    let a = (i * Math.PI) / 2;
    add(clockGeo, clockFace, -54 + 3.94 * sin(a), 34, -19 + 3.94 * cos(a), 2.49, 2.49, 1, 0xffffff, a);
  }
  cyl(-54, 41, -19, 5.9, 9, inkBlue, 0.24, 4, plain, 0.785);
  cyl(-54, 47, -19, 0.21, 4, gold, 0.04, 8, plain);
  for (let i = -1; i <= 1; i += 2) {
    box(11.66 * i, 7.6, 0, 18.6, 11.2, 1.5, brick, rock);
    cityBlock(1, 11.66 * i, 0, 18.6, 1.5);
    for (let j = 0; j < 5; j++) windowAt((4.4 + j * 3.5) * i, 4.18, 0.8, 2.03, 6, 0, true);
    box(2.5 * i, 6, 0.35, 0.49, 8.6, 1.48, edge, rock);
    sign(i === 1 ? '10' : '9', 3.03 * i, 6.75, 1.13, 1.3, 1.39);
  }
  box(0, 10.93, 0, 5.56, 4.59, 1.5, brick, rock);
  box(0, 13.41, 0, 43, 0.51, 2, edge);
  sign("KING'S CROSS", 0, 10.41, 1.21, 11, 1.96);
  box(0, 5.36, 0, 4.76, 6.72, 1.09, 0xbe6149, rock);
  sign('9 ¾', 0, 6.32, 0.585, 2.56, 1.34, 0, '#74252a');
  sign('PLATFORM   9 ¾', 0, 8.4, -0.88, 7.48, 1.09, Math.PI, '#7a2223');
  for (let j = 0; j < 8; j++) {
    let z = -4 - j * 7;
    for (let s of [-1, 1]) {
      cyl(s * 9.45, 6.5, z, 0.24, 9, inkBlue, 0.21, 9, plain);
      rod(V(s * 9.45, 10.9, z), V(0, 15, z), 0.18, inkBlue);
      rod(V(s * 9.45, 8.24, z), V(s * 5, 12.61, z), 0.098, iron);
      box(s * 7.8, 10.83, z, 3.52, 0.2, 0.76, 0xffcc87, lit);
    }
    if (j % 2 === 0) streetLight(-5, z);
  }
  sign('HOGWARTS EXPRESS', 1.24, 9.16, -12.21, 9.63, 1.36, 0, '#781b25');
  for (let x of [-8, 13]) streetLight(x, 8);
  makeBus(8, 5.24);
  telephone(-6.75, 5.92);
  train();
});
// 对角巷 · 砖墙门、各色店铺和石柱银行
function boutique(side, z, h, col, name) {
  let x = side * 10.3,
    a = (-side * Math.PI) / 2;
  let g = groupAt(x, 2, z, a);
  inside(g, () => {
    box(0, h * 0.5, 0, 8.63, h, 8.91, col, rock, 0, 0, side * 0.039);
    box(0, 2.54, 4.57, 8.67, 5.1, 0.89, col, plain);
    for (let s of [-1, 1]) {
      let x = s * 2.49;
      box(x, 2.22, 5.09, 2.54, 2.94, 0.19, 0xffbd61, lit);
      for (let k = -2; k <= 2; k++) box(x + k * 0.62, 2.22, 5.23, 0.082, 3.08, 0.13, 0x3b2923, plain);
      for (let k = 0; k < 4; k++) box(x, 0.74 + k * 0.95, 5.21, 2.73, 0.081, 0.15, 0x3b2923, plain);
      box(s * 3.96, 2.53, 5.15, 0.37, 5.12, 0.54, copper, plain);
      for (let y = 6; y < h - 2; y += 3.6) windowAt(x - side * y * 0.039, y, 4.51, 1.72, 2.73, 0);
    }
    box(0, 1.84, 5.13, 1.88, 3.67, 0.27, wood, plain);
    sphere(0.62, 1.81, 5.36, 0.122, gold, banner);
    box(0, 5.46, 5.08, 8.88, 0.36, 1.02, copper, plain);
    box(0, h + 0.12, 0, 9.3, 0.51, 10, roof, slates);
    sign(name, 0, 4.46, 5.26, 7.57, 1.27, 0, col === 0x853b25 ? '#66273a' : '#172e32');
    cyl(-2.83, h + 1, 1.28, 0.89, 3.29, 0x592f30, 0.86, 5, rock);
  });
  cityBlock(2, x, z, 10.8, 8.54, h);
}
inside(lane, () => {
  for (let i = -9; i <= 4; i++) strip(0, i * 5, 32, 5, 0x998a7b);
  for (let side of [-1, 1]) {
    box(8.97 * side, 6.44, 8, 12.08, 8.88, 2, 0x84433a, rock);
    cityBlock(2, 8.97 * side, 8, 12.08, 2);
    box(3.07 * side, 5, 8, 0.46, 6.61, 2.33, edge);
    streetLight(side * 4.18, 11.13);
  }
  const frame = groupAt(0, 0, 0);
  for (let [material, color, count] of [
    [plain, 0x934838, 52],
    [lit, 0xffb034, 2],
  ]) {
    const mesh = new T.InstancedMesh(cube, material, count);
    frame.add(mesh);
    batches.push(mesh);
    mesh.frustumCulled = false;
    let k = 0;
    for (let row = 0; row < 9; row++)
      for (let col = 0; col < 6; col++) {
        if ((row === 4 && (col === 2 || col === 3)) !== (material === lit)) continue;
        let x = col - 2.5,
          g = new T.Object3D();
        g.position.set(x, 2.33 + row * 0.67, 8);
        g.scale.set(0.974, 0.634, 1.14);
        g.updateMatrix();
        mesh.setMatrixAt(k, g.matrix);
        mesh.setColorAt(k, C(color));
        doors.push({ x, row, g, mesh, index: k++ });
      }
  }
  box(0, 9.36, 8, 6.74, 2.87, 2, 0x8d4839, rock);
  sign('THE LEAKY CAULDRON', 0, 9.21, 9.08, 7.66, 1.26);
  let names = [
    'OLLIVANDERS',
    'FLOURISH & BLOTTS',
    'EYELOPS',
    'APOTHECARY',
    'WEASLEYS',
    'MADAM MALKIN',
    'SUGARPLUM’S',
    'SILVER INK',
  ];
  for (let s of [-1, 1])
    for (let j = 0; j < 4; j++) {
      let z = 1 - j * 8.8;
      boutique(
        s,
        z,
        11 + 2 * sin(j * 4 + s),
        [0x26594c, 0x395071, 0x7b2844, 0x69365e, 0x853b25, 0x4e3b77, 0x286648, 0x724031][j + (s > 0 ? 4 : 0)],
        names[j + (s > 0 ? 4 : 0)],
      );
      streetLight(s * 4.25, z + 3.37);
    }
  // 把戏坊的紫金礼帽与古灵阁的倾斜石柱
  cyl(6.33, 9.5, 1, 2.05, 3.54, 0x653376, 2.32, 16, banner);
  cyl(6.33, 7.73, 1, 2.85, 0.23, 0xe28d36, 2.81, 18, banner);
  cyl(6.33, 8.42, 1, 2.15, 0.44, gold, 2.15, 18, banner);
  box(0, 11, -36, 25, 18, 8, 0xf4eade, rock);
  for (let x of [-8, -5, -2.5, 2.5, 5, 8]) {
    cyl(x, 8.3, -30.56, 0.58, 12.67, 0xe8e3d5, 0.43, 12, plain);
    for (let y of [2.54, 13.84]) cyl(x, y, -30.56, 0.91, 0.61, edge, 0.89, 14, plain);
  }
  box(0, 14.87, -30.72, 20, 1.88, 2.04, 0xedebe3, plain);
  sign('GRINGOTTS', 0, 14.91, -29.65, 11.45, 1.55, 0, '#f5e8c8', '#472d24');
  box(0, 5.23, -31.85, 4.21, 6.53, 0.43, 0x58332a, plain);
  cyl(0, 20.56, -34, 11, 5.78, 0x8ca49b, 0.4, 16, slates);
  cityBlock(2, 0, -34, 25, 8, 22);
});
// 原创向导与同伴均为几何造型，独立于场景碰撞。
const counselor = actor(city, -2.21, 2, 10, 'guide'),
  porter = actor(city, -2.41, 2, -8, 'porter'),
  scholar = actor(campus, 20.1, 24.14, 16.37, 'scribe'),
  ranger = actor(campus, -103, 15, 7.19, 'keeper'),
  escort = actor(scene, 0, 2, 0, 'heiress'),
  spriteElf = actor(scene, 0, 2, 0, 'elf');
for (let i = 0; i < 6; i++) {
  let a = actor(
    i < 2 ? city : i < 4 ? lane : campus,
    ...[
      [-6, 2, -20],
      [-6, 2, -22],
      [-3, 2, -8],
      [2.5, 2, -18],
      [13.2, 24.16, 13.5],
      [24, 24.16, 11],
    ][i],
    'student',
    houses[i % 4],
  );
  a.userData.extra = true;
}
const cuff = groupAt(0, 0, 0);
camera.add(cuff);
inside(cuff, () => {
  rod(V(0.47, -0.473, -0.396), V(0.373, -0.351, -0.497), 0.108, 0xffffff, plain, 0.064, 12);
  rod(V(0.388, -0.37, -0.482), V(0.381, -0.36, -0.49), 0.073, gold, banner, 0.071, 12);
  rod(V(0.401, -0.388, -0.47), V(0.398, -0.384, -0.473), 0.078, gold, banner, 0.077, 12);
  sphere(0.363, -0.33, -0.511, 0.046, 0x372933, plain, 1.12);
  for (let j = 0; j < 3; j++)
    rod(
      V(0.32 + j * 0.01, -0.341 - j * 0.011, -0.518),
      V(0.361 + j * 0.01, -0.294 - j * 0.015, -0.503),
      0.014,
      0x59423b,
      plain,
      0.016,
      7,
    );
});
flush();
function setCostume() {
  const col = robeColors[person.house] || '#154c43';
  document.body.style.setProperty('--house', col);
  const sleeve = cuff.children.find((o) => o.material === plain);
  if (sleeve) {
    sleeve.setColorAt(0, C(col));
    sleeve.instanceColor.needsUpdate = true;
  }
  const wand = handGroup.children.find((o) => o.material === plain);
  if (wand) {
    wand.setColorAt(
      0,
      C(
        {
          黑檀木: 0x36282c,
          冷杉木: 0x925633,
          冬青木: 0xe5cf92,
          柳木: 0xc99a58,
          白蜡木: 0xb88447,
          山楂木: 0x8f4836,
        }[person.timber] || wood,
      ),
    );
    wand.instanceColor.needsUpdate = true;
  }
}
function zoneFloor(x, z, ref) {
  if (!area) return floorY(x, z, ref);
  if (area === 1 && (x < -27.51 || x > 20 || z > 31 || z < -51)) return -9;
  if (area === 2 && (abs(x) > 10.6 || z > 20 || z < -28.79)) return -9;
  return 2;
}
function zoneBlocked(x, z, y) {
  if (!area) return blocked(x, z, y);
  if (zoneFloor(x, z, y) < 0) return true;
  if (area === 2 && abs(z - 8) < 1.23 && abs(x) < 3.15 && phase < 0.99 && y < 9) return true;
  return zoneBounds[area].some(([l, r, b, f, h]) => x > l && x < r && z > b && z < f && y < h);
}
function refreshZone() {
  zoneRoots.forEach((r, i) => (r.visible = i === area));
  if (water) water.visible = area !== 2;
  if (renderer) renderer.shadowMap.needsUpdate = true;
  lastReflection = -10;
  if (typeof bakedKey !== 'undefined') bakedKey = '';
}
function animateDistrict() {
  const cp = camera.position;
  if (area === 1) {
    if (mode && cp.z < -0.94 && !platform) {
      platform = true;
      news('九又四分之三站台已开放，特快正在候车。');
      chime(4);
      tell('穿墙成功 · 点击蒸汽列车登车');
      burst(cp.clone().add(V(0, 0, -3)), 55, 0xffdb91, 3);
    }
    if (cp.z > 1.15) platform = false;
    for (let j = 0; j < 57; j++) {
      let t = (time * 0.19 + j / 57) % 1;
      point(
        2.45 + t * 2.65 + sin(j) * t,
        8.04 + t * 9.3,
        -13.2 - 4 * t,
        1.4 + 4 * t,
        0xe9eeff,
        0.235 * (1 - t),
      );
    }
  }
  if (area === 2) {
    phase = gateway ? smooth(clamp((time - portalStart) / 1.39)) : 0;
    if (walkingIn && phase === 1) {
      walkingIn = false;
      if (
        !trip &&
        !editingFile &&
        !inTransit &&
        mode === 2 &&
        cp.z > 9 &&
        abs(cp.x) < 2.6 &&
        !document.querySelector('.panel.open')
      ) {
        glideTo([0, 3.8, 5.98], [0, 5.37, -7], 1.17);
        tell('走近店铺或点「旅行」选择店家。', 2700);
      }
    }
    if (phase !== doorPhase) {
      doorPhase = phase;
      for (let { g, x, row, mesh, index } of doors) {
        let k = smooth(clamp(phase * 1.36 - abs(4 - row) * 0.086));
        g.position.x = x + Math.sign(x) * k * 3.47;
        g.rotation.y = Math.sign(x) * k * 1.48;
        g.updateMatrix();
        mesh.setMatrixAt(index, g.matrix);
        if (index === 0) {
          mesh.visible = phase < 1;
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
    }
    if (phase > 0 && phase < 1)
      for (let j = 0; j < 24; j++)
        point((j % 2 ? 1 : -1) * phase * 3, 2.5 + j * 0.22, 8.71, 0.56, 0x81ffde, 0.8);
  }
  cuff.visible = mode !== 0 && !editingFile;
  // 竖屏时把整只手移入视锥，杖尖光球仍用相同的局部坐标。
  const gripOffset = min(0, camera.aspect * 0.33 - 0.35);
  cuff.position.x = handGroup.position.x = gripOffset;

  escort.visible = spriteElf.visible = false;
  if (currentLine === 2 && mode === 2 && !editingFile && !trip) {
    const follower = person.bond === 'self' ? spriteElf : escort;
    const s = person.bond === 'rival' ? -1 : 1;
    const front = camera.getWorldDirection(V());
    front.y = 0;
    front.normalize();
    let p = cp
      .clone()
      .addScaledVector(front, 3.25)
      .addScaledVector(V(-front.z, 0, front.x), s * min(2.28, camera.aspect * 1.6));
    let h = zoneFloor(p.x, p.z, walkY);
    if (h > 0.1 && abs(h - walkY) < 2.5 && !zoneBlocked(p.x, p.z, h + 1.62)) {
      p.y = h;
      if (follower.position.distanceTo(p) > 8) follower.position.copy(p);
      else follower.position.lerp(p, min(1, dt * 3.2));
      follower.visible = true;
    }
  }
  for (let g of actors) {
    if (!g.parent.visible) continue;
    if (g.parent !== scene)
      g.visible =
        g.position.distanceToSquared(cp) < (g.userData.extra ? (economy ? 210 : 780) : economy ? 800 : 2600);
    if (g.visible) {
      g.rotation.y = Math.atan2(cp.x - g.position.x, cp.z - g.position.z);
      pose(g, time);
    }
  }
}
