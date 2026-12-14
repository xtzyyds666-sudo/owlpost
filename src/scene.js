// 材质工坊
function paint(w, h, fn) {
  const g = canvas(w, h);
  fn(g, w, h);
  const tex = new T.CanvasTexture(g.canvas);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const parchment = paint(256, 256, (g, w, h) => {
  g.fillStyle = '#e8cf98';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 18000; i++) {
    g.fillStyle = rnd() < 0.55 ? '#78401b14' : '#fff3be22';
    g.fillRect(rnd() * w, rnd() * h, range(0.5, 3), range(1, 5));
  }
});
document.documentElement.style.setProperty('--paper', 'url(' + parchment.image.toDataURL() + ')');
function masonry(roof) {
  return paint(512, 512, (g, w, h) => {
    g.fillStyle = roof ? '#727887' : '#9999a0';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 9; i++) {
        let x = i * 64 + (j % 2) * 32,
          y = j * 32,
          l = range(159, 228);
        g.fillStyle = 'rgb(' + l + ',' + (l + 2) + ',' + (l + 6) + ')';
        g.fillRect(x, y, 62, 30);
        g.fillStyle = '#ffffff40';
        g.fillRect(x, y, 62, 2);
        g.fillStyle = '#0f1e372e';
        g.fillRect(x, y + 27, 62, 3);
        if (roof) {
          g.fillStyle = '#07183142';
          g.fillRect(x, y, 62, 9);
        }
      }
    for (let i = 0; i < 34000; i++) {
      g.fillStyle = rnd() > 0.5 ? '#18223b19' : '#fff4ca1a';
      g.fillRect(rnd() * w, rnd() * h, range(1, 5), range(1, 4));
    }
  });
}
const stoneMap = masonry(false),
  tileMap = masonry(true);
function tracery(rose = false) {
  return paint(256, 512, (g, w, h) => {
    const p = g.createLinearGradient(0, 0, 70, 490);
    p.addColorStop(0, '#ffcf6e');
    p.addColorStop(0.55, rose ? '#ef8e3c' : '#ffab45');
    p.addColorStop(1, '#ffdb82');
    g.fillStyle = p;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#77340d';
    g.lineWidth = 6;
    for (let x of [43, 128, 213]) {
      g.beginPath();
      g.moveTo(x - 42, h);
      g.lineTo(x - 42, 203);
      g.quadraticCurveTo(x - 42, 144, x, 120);
      g.quadraticCurveTo(x + 42, 144, x + 42, 203);
      g.lineTo(x + 42, h);
      g.stroke();
    }
    for (let y = 215; y < h; y += 99) {
      g.fillStyle = '#7c380c';
      g.fillRect(0, y, w, 6);
    }
    for (let y = 246; y < h; y += 99)
      for (let x of [43, 128, 213]) {
        g.beginPath();
        g.moveTo(x, y - 25);
        g.lineTo(x + 38, y + 17);
        g.lineTo(x, y + 65);
        g.lineTo(x - 38, y + 17);
        g.closePath();
        g.fillStyle = rose ? ['#4791cb', '#ffb332', '#bf2425'][floor(rnd() * 3)] : '#ffb94f';
        g.fill();
        g.lineWidth = 3;
        g.stroke();
      }
    g.lineWidth = 7;
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.arc(128 + sin((i * tau) / 7) * 40, 85 + cos((i * tau) / 7) * 45, 20, 0, tau);
      g.fillStyle = i % 2 ? '#ffd46a' : '#c93a1d';
      g.fill();
      g.stroke();
    }
    g.beginPath();
    g.arc(128, 85, 64, 0, tau);
    g.stroke();
  });
}
const clockMap = paint(512, 512, (g, w, h) => {
  g.translate(256, 256);
  g.fillStyle = '#ffe091';
  g.fillRect(-256, -256, 512, 512);
  g.strokeStyle = '#5b320e';
  g.fillStyle = '#492617';
  for (let r of [245, 225, 151, 142, 27]) {
    g.beginPath();
    g.lineWidth = r === 245 ? 16 : 6;
    g.arc(0, 0, r, 0, tau);
    g.stroke();
  }
  for (let j = 0; j < 60; j++) {
    g.fillRect(-3, -235, 6, j % 5 ? 13 : 22);
    g.rotate(tau / 60);
  }
  g.font = 'bold 44px Georgia';
  g.textAlign = 'center';
  for (let n of 'XII I II III IV V VI VII VIII IX X XI'.split(' ')) {
    g.fillText(n, 0, -167);
    g.rotate(tau / 12);
  }
  for (let a of [1, -0.68]) {
    g.save();
    g.rotate(a);
    g.fillRect(-8, -162, 16, 197);
    g.restore();
  }
});
function matte(map = null, em = 0) {
  let m = em
    ? new T.MeshBasicMaterial({ map, color: C(0xffffff).multiplyScalar(em) })
    : new T.MeshLambertMaterial({ map });
  m.side = T.DoubleSide;
  m.userData.em = em;
  return m;
}
const rock = matte(stoneMap),
  plain = matte(),
  slates = matte(tileMap),
  lit = matte(null, 2.55),
  bright = matte(null, 4.2),
  panes = matte(tracery(), 1.58),
  glass = matte(tracery(true), 1.03),
  clockFace = matte(clockMap, 0.98),
  banner = matte(null, 0.76);
const gold = 0xdcad5c,
  base = 0xaaa0a0,
  edge = 0xc2b29e,
  roof = 0x344764,
  wood = 0x774427,
  iron = 0x433c3a,
  ember = 0xffa235;
const houses = [0x932238, 0x185543, 0x203f6e, 0xb48839];
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry(),
  ball = new T.SphereGeometry(1, 10, 7),
  ringG = new T.TorusGeometry(1, 0.061, 6, 28),
  geoCache = new Map(),
  groups = new Map(),
  batches = [],
  solids = [],
  glows = [],
  picks = [];
const dummy = new T.Object3D(),
  vert = V(0, 1, 0);
let parent = scene;
function groupAt(x, y, z, yaw = 0) {
  let g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  parent.add(g);
  return g;
}
function inside(g, fn) {
  let old = parent;
  parent = g;
  fn();
  parent = old;
}
function cached(name, make) {
  if (!geoCache.has(name)) geoCache.set(name, make());
  return geoCache.get(name);
}
function add(geo, material, x, y, z, a, b, c, col, ry = 0, rx = 0, rz = 0) {
  const key = [parent.id, geo.id, material.id].join('/');
  let o = groups.get(key);
  if (!o) {
    o = { parent, geo, material, items: [] };
    groups.set(key, o);
  }
  dummy.position.set(x, y, z);
  dummy.rotation.set(rx, ry, rz, 'YXZ');
  dummy.scale.set(a, b, c);
  dummy.updateMatrix();
  let item = { matrix: dummy.matrix.clone(), color: C(col) };
  o.items.push(item);
  return item;
}
function box(x, y, z, a, b, c, col = base, mat = rock, ry = 0, rx = 0, rz = 0) {
  return add(cube, mat, x, y, z, a, b, c, col, ry, rx, rz);
}
function cyl(x, y, z, r, h, col = base, rt = r, n = 14, mat = rock, ry = 0) {
  let ratio = Math.round((rt / r) * 100) / 100;
  let geo = cached('c' + n + ':' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, n));
  return add(geo, mat, x, y, z, r, h, r, col, ry);
}
const glintG=new T.OctahedronGeometry(1),littleG=new T.SphereGeometry(1,6,4);
function sphere(x, y, z, r, col, mat = plain, sy = 1) {
  return add(r<.10 ? glintG : r<.41 ? littleG : ball, mat, x, y, z, r, r * sy, r, col);
}
function hoop(x, y, z, r, col = gold, mat = plain, ry = 0, rx = 0) {
  return add(ringG, mat, x, y, z, r, r, r, col, ry, rx);
}
function rod(a, b, r, c = wood, m = plain, r2 = r, n = 7) {
  let pos = a.clone().lerp(b, 0.5),
    v = b.clone().sub(a),
    o = cyl(pos.x, pos.y, pos.z, r, v.length(), c, r2, n, m);
  dummy.quaternion.setFromUnitVectors(vert, v.normalize());
  dummy.updateMatrix();
  o.matrix.copy(dummy.matrix);
  return o;
}
function glow(x, y, z, r, col = 0xffa037, a = 0.6) {
  glows.push({ parent, p: V(x, y, z), r, col: C(col), a });
}
function solid(x, z, w, d, y, h) {
  solids.push([x - w / 2 - 0.36, x + w / 2 + 0.36, z - d / 2 - 0.36, z + d / 2 + 0.36, y, y + h]);
}
function flush() {
  for (let o of groups.values()) {
    const b = new T.InstancedMesh(o.geo, o.material, o.items.length);
    o.items.forEach((item, i) => {
      b.setMatrixAt(i, item.matrix);
      b.setColorAt(i, item.color);
    });
    b.castShadow = !o.material.userData.em;
    b.receiveShadow = b.castShadow;
    b.computeBoundingSphere();
    o.parent.add(b);
    batches.push(b);
  }
  groups.clear();
}
// 柳叶窗、窗套与中梃
const lancet = new T.Shape();
lancet.moveTo(-0.5, 0);
lancet.lineTo(0.5, 0);
lancet.lineTo(0.5, 0.69);
lancet.quadraticCurveTo(0.46, 0.88, 0, 1);
lancet.quadraticCurveTo(-0.46, 0.88, -0.5, 0.69);
lancet.lineTo(-0.5, 0);
const lancetG = new T.ShapeGeometry(lancet, 3),
  uv = lancetG.attributes.uv;
for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + 0.5);
function windowAt(x, y, z, width, h, angle = 0, fancy = false) {
  let s = sin(angle),
    c = cos(angle),
    on = rnd() > 0.15 || fancy;
  add(lancetG, plain, x, y - 0.14, z, width + 0.28, h + 0.36, 1, 0x403745, angle);
  add(
    lancetG,
    on ? (fancy ? glass : panes) : plain,
    x + s * 0.033,
    y,
    z + c * 0.033,
    width,
    h,
    1,
    on ? C(0xffffff).multiplyScalar(range(0.46, 1.45)) : 0x263044,
    angle,
  );
  box(x, y - 0.15, z, width + 0.5, 0.21, 0.34, edge, plain, angle);
  if (on && (fancy || rnd() > 0.59))
    glow(x + 0.19 * s, y + h * 0.47, z + 0.19 * c, width * 3.8, 0xff8c21, fancy ? 0.26 : 0.24);
}
function torch(x, y, z, h = 2.6) {
  cyl(x, y + h * 0.46, z, 0.107, h * 0.92, iron, 0.073, 7, plain);
  cyl(x, y + h - 0.25, z, 0.13, 0.3, gold, 0.27, 7, plain);
  sphere(x, y + h + 0.12, z, 0.19, 0xffb835, bright, 1.92);
  glow(x, y + h + 0.18, z, 3.8, 0xff8c20, 0.64);
  beacons.push({ owner: parent, pos: V(x, y + h + 0.11, z), world: V(), d: 0 });
}
function terrain(x, z) {
  let d = hypot(x / 54, (z + 7) / 39),
    n = fb(x * 0.05 + 20, z * 0.05 + 10);
  let cliff = 24 - 33 * smooth(clamp((d - 0.965 + n * 0.08) / 0.29));
  let h = 8 + 4 * sin(x * 0.038 + 1.2) * cos(z * 0.053) + 9 * n;
  let west =
    h -
    25 * smooth(clamp((x + 103 - 0.15 * z + 9 * sin(z * 0.033)) / 48)) +
    11 * Math.exp(-(((x + 100) ** 2 + (z - 72) ** 2) / 770));
  let north = h - 26 * smooth(clamp((z + 66 + sin(x * 0.028) * 9) / 48));
  let g = max(-6, cliff, west, north);
  let rise = 15 + clamp((x + 73) / 28) * 9;
  g = mix(g, rise, smooth(clamp((26 - hypot((x + 73) * 0.73, z + 3)) / 11)));
  if (x >= -104 && x <= -40 && z < 15) g = mix(g, rise, smooth(clamp((9 - abs(z + 2)) / 5)));
  g = mix(g, 15, smooth(clamp((29 - hypot(x + 101, z + 4)) / 8)));
  g = mix(g, 13, smooth(clamp((60 - hypot((x - 91) * 1.4, z + 79)) / 13)));
  if (x < -76 && z > 51 && z < 91) g = mix(g, 24, smooth(clamp((21 - hypot(x + 97, z - 70)) / 10)));
  return g;
}
const groundM = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
function groundMesh(points, colors, inds) {
  let geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(inds);
  geo.computeVertexNormals();
  let m = new T.Mesh(geo, groundM);
  m.receiveShadow = true;
  scene.add(m);
  batches.push(m);
}
{
  let ps = [],
    cs = [],
    inds = [],
    N = coarse||!gpu ? 106 : 156;
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      let x = (i - N / 2) * (399.5/N) + range(-0.62, 0.62),
        z = (j - N / 2) * (399.5/N) + range(-0.62, 0.62),
        y = terrain(x, z),
        k = j * (N + 1) + i;
      ps.push(x, y, z);
      let c = C(y < 2 ? 0x445264 : 0x315745)
        .lerp(C(0x828056), noise(x * 0.088, z * 0.09) * 0.42)
        .multiplyScalar(range(0.66, 1.07));
      cs.push(c.r, c.g, c.b);
      if (i && j) inds.push(k - N - 2, k - 1, k, k - N - 2, k, k - N - 1);
    }
  groundMesh(ps, cs, inds);
}
// 多重山脊，用不同频率刻出山体和山脊折面
for (let row = 0; row < 1; row++) {
  let p = [],
    colors = [],
    index = [],
    n = 180;
  for (let j = 0; j < 2; j++)
    for (let i = 0; i <= n; i++) {
      let a = (tau * i) / n,
        k = j * (n + 1) + i;
      p.push(493 * sin(a), j ? 58 + 15 * sin(a * 14) + 9 * cos(a * 36) : 0, -493 * cos(a));
      colors.push(0.05, 0.083, 0.16);
      if (i && j) index.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1);
    }
  groundMesh(p, colors, index);
}
for (let row = 0; row < 3; row++) {
  let p = [],
    colors = [],
    index = [],
    n = coarse||!gpu ? 242 : 440;
  for (let j = 0; j <= 7; j++)
    for (let i = 0; i <= n; i++) {
      let a = (i * tau) / n,
        radial = 230 + row * 91 + (j - 4) * 13 + range(-6, 6),
        v = fb(sin(a) * 12 + row * 4, cos(a) * 12);
      let h = 21 + row * 8 + pow(v, 2.17) * (69 + row * 44) + 4 * noise(38 * sin(a), 38 * cos(a));
      let y = j ? -5 + (h + range(-3, 3)) * pow(j / 7, 1.26) : -8;
      let k = j * (n + 1) + i;
      p.push(radial * sin(a), y, -radial * cos(a));
      let c = C(y > 92 ? 0x829bb5 : 0x1e354a).multiplyScalar(range(0.56, 1.13));
      colors.push(c.r, c.g, c.b);
      if (i && j) index.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1);
    }
  groundMesh(p, colors, index);
}
const crag = new T.DodecahedronGeometry(1, 0);
for (let i = 0; i < 345; i++) {
  let a = rnd() * tau,
    f = range(0.93, 1.16),
    x = 54 * f * sin(a),
    z = -7 + 39 * f * cos(a),
    y = terrain(x, z);
  if ((x < -43 && z < 5) || y < 0) continue;
  let h = max(3, y + range(-2, 2));
  add(
    crag,
    plain,
    x,
    h * 0.41,
    z,
    range(2, 6),
    h * 0.62,
    range(2, 5),
    C(0x526175).multiplyScalar(range(0.39, 1.02)),
    a,
    range(-0.19, 0.19),
    range(-0.24, 0.24),
  );
}
