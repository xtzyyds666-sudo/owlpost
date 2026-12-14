// Web Audio 合成音色与环境声
let ac,
  master,
  wind,
  windFilter,
  white,
  enabled = false;
function soundSwitch() {
  if (!ac) {
    let Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) {
      tell('浏览器未启用 Web Audio');
      return;
    }
    ac = new Audio();
    master = ac.createGain();
    master.connect(ac.destination);
    white = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    let a = white.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    let source = ac.createBufferSource();
    source.buffer = white;
    source.loop = true;
    windFilter = ac.createBiquadFilter();
    wind = ac.createGain();
    wind.gain.value = 0.05;
    source.connect(windFilter).connect(wind).connect(master);
    source.start();
  }
  ac.resume();
  enabled = !enabled;
  master.gain.setTargetAtTime(enabled ? 0.55 : 0, ac.currentTime, 0.04);
  $('sound').innerHTML = ico(enabled ? 'audio' : 'mute');
  $('sound').title = enabled ? '关闭音效' : '开启音效';
  $('sound').setAttribute('aria-label', $('sound').title);
  $('sound').setAttribute('aria-pressed', enabled);
  if (enabled) chime(1);
}
function chime(n) {
  if (!enabled) return;
  let notes = [
    [659, 988, 1318],
    [523, 784, 1046, 1568],
    [392, 587, 784, 988, 1175, 1568, 1976],
    [880, 1175, 1760, 2349],
    [294, 440, 587, 880],
  ][n];
  notes.forEach((freq, i) => {
    let o = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime + i * 0.078;
    o.frequency.value = freq;
    o.frequency.setValueAtTime(freq * 0.993, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.17);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.12 / (i * 0.24 + 1), t + 0.021);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.73);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 1.8);
  });
}
function thunder() {
  if (!enabled) return;
  let source = ac.createBufferSource(),
    filter = ac.createBiquadFilter(),
    g = ac.createGain(),
    t = ac.currentTime + 0.44;
  source.buffer = white;
  source.loop = true;
  filter.frequency.value = 156;
  g.gain.setValueAtTime(0.01, t);
  g.gain.exponentialRampToValueAtTime(1.75, t + 0.13);
  g.gain.exponentialRampToValueAtTime(0.001, t + 3.3);
  source.connect(filter).connect(g).connect(master);
  source.start(t);
  source.stop(t + 3.4);
}
// 粒子合批。烟、雾和火光还共用一张径向渐变贴图
const particleLimit = 3200,
  dots = [],
  bursts = [],
  tmpVec = V();
const dotMap = paint(64, 64, (g) => halo(g, 32, 32, 32, '#ffffff'));
let pointGeo = new T.BufferGeometry();
for (let [key, size] of [
  ['position', 3],
  ['tint', 3],
  ['size', 1],
  ['alpha', 1],
])
  pointGeo.setAttribute(
    key,
    new T.BufferAttribute(new Float32Array(particleLimit * size), size).setUsage(T.DynamicDrawUsage),
  );
let sparkMat = new T.ShaderMaterial({
  blending: T.AdditiveBlending,
  transparent: true,
  depthWrite: false,
  uniforms: { mask: { value: dotMap }, scale: { value: 700 } },
  vertexShader: `attribute vec3 tint;attribute float size,alpha;uniform float scale;varying vec4 col;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*scale/(-p.z),1.,360.);col=vec4(tint,alpha);}`,
  fragmentShader: `varying vec4 col;uniform sampler2D mask;void main(){gl_FragColor=vec4(col.rgb,col.a*texture2D(mask,gl_PointCoord).a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
});
const sparkMesh = new T.Points(pointGeo, sparkMat);
sparkMesh.frustumCulled = false;
sparkMesh.renderOrder = 4;
scene.add(sparkMesh);
const colorLut = new Map();
function point(x, y, z, r, c, a) {
  if (dots.length >= particleLimit || a <= 0.001) return;
  if (!c.isColor) {
    if (!colorLut.has(c)) colorLut.set(c, C(c));
    c = colorLut.get(c);
  }
  let i = dots.length;
  if(!gpu){dots.push([x, y, z, r, c, a]);return}
  dots.length++;
  let attr = pointGeo.attributes;
  attr.position.setXYZ(i, x, y, z);
  attr.tint.setXYZ(i, c.r, c.g, c.b);
  attr.size.setX(i, r);
  attr.alpha.setX(i, a);
}
function burst(p, n, c, r) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * tau,
      v = range(0.24, 1.16) * r;
    bursts.push({
      p: p.clone(),
      v: V(sin(a) * v, range(-0.34, 0.84) * r, cos(a) * v),
      t: 0,
      life: range(0.7, 1.86),
      c,
    });
  }
}
let lastSpell = 0,
  wave = null,
  nextBolt = 3;
const nearestLights = Array.from({ length: 3 }, () => {
  let l = new T.PointLight(0xff8a31, 0, 9, 1.8);
  scene.add(l);
  return l;
});
const zigzag = new T.BufferGeometry(),
  lightningXYZ = new T.BufferAttribute(new Float32Array(29 * 3), 3);
zigzag.setAttribute('position', lightningXYZ);
const lightning = new T.Line(
  zigzag,
  new T.LineBasicMaterial({ color: 0xddfaff, transparent: true, depthWrite: false }),
);
lightning.frustumCulled = false;
scene.add(lightning);
function newBolt() {
  let p = camera.position,
    d = camera.getWorldDirection(V());
  d.y = 0;
  d.normalize();
  d.applyAxisAngle(vert, range(-0.4, 0.4));
  let x = p.x + d.x * 168,
    z = p.z + d.z * 168;
  for (let i = 0; i < 29; i++) {
    lightningXYZ.setXYZ(i, x, p.y + 97 - i * 3.7, z);
    x += range(-4.4, 4.8);
    z += range(-3.7, 4.9);
  }
  lightningXYZ.needsUpdate = true;
}
const waveMesh = new T.Mesh(
  new T.TorusGeometry(1, 0.018, 6, 96),
  new T.MeshBasicMaterial({
    color: 0xabfaff,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
);
waveMesh.visible = false;
scene.add(waveMesh);
const aim = new T.Raycaster(),
  pickBall = new T.Sphere(),
  contact = V(),
  look = V();
function selection(u = 0, v = 0) {
  camera.updateMatrixWorld();
  aim.setFromCamera(new T.Vector2(u, v), camera);
  let near = 48,
    answer = null;
  for (let p of picks) {
    if (p.off) continue;
    let distance = camera.position.distanceTo(p.p);
    pickBall.set(p.p, max(p.r, distance * (coarse ? 0.044 : 0.024)));
    if (aim.ray.intersectSphere(pickBall, contact) && distance < near) {
      near = distance;
      answer = p;
    }
  }
  if (answer) {
    for (let [l, r, b, f, y0, y1] of solids) {
      if (
        rayBox
          .set(rayLow.set(l + 0.35, y0, b + 0.35), rayHigh.set(r - 0.35, y1, f - 0.35))
          .containsPoint(camera.position)
      )
        continue;
      if (aim.ray.intersectBox(rayBox, contact) && contact.distanceTo(camera.position) < near - answer.r)
        return null;
    }
  }
  return answer;
}
const rayLow = V(),
  rayHigh = V(),
  rayBox = new T.Box3();
function badgeUI() {
  $('count').textContent = collected.size;
  $('clues').innerHTML = badgeData
    .map((d, i) => '<li>' + (collected.has(i) ? '<s>' + d[3] + '</s>　已收集' : d[3]) + '</li>')
    .join('');
}
function collect(p) {
  let i = p.id;
  if (collected.has(i)) return;
  collected.add(i);
  badges[i].visible = false;
  p.off = true;
  news('飞贼徽章已收集 ' + collected.size + ' / 5。');
  saveState();
  burst(p.p, 90, 0xffd454, 3.73);
  chime(3);
  badgeUI();
  tell(
    collected.size === 5 ? '五枚徽章已集齐 · 霍格沃茨探索家' : '获得飞贼徽章　' + collected.size + ' / 5',
    3100,
  );
}
function cast(i, target) {
  if (trip || editingFile || inTransit) return;
  lastSpell = i;
  let p = camera
    .getWorldDirection(V())
    .multiplyScalar(mode ? 4 : 30)
    .add(camera.position);
  if (i === 0) {
    lumos = !lumos;
    tell(lumos ? '荧光闪烁 · Lumos' : '诺克斯 · Nox', 1500);
    burst(p, 30, 0xbcefff, mode ? 1 : 6);
  } else if (i === 1) {
    let hit = target || selection();
    if (!hit?.item) {
      tell('瞄准小屋的南瓜或礼堂的浮烛，再施悬浮咒');
      return;
    }
    hit.item.start = time;
    burst(hit.p, 36, 0xcf92ff, 1.17);
    tell('悬浮咒 · ' + hit.item.type + '升起来了', 1650);
  } else {
    wave = { start: time, p: p.clone(), q: camera.quaternion.clone() };
    burst(p, 192, 0xbaffff, mode ? 8 : 32);
    tell('呼神护卫 · Expecto Patronum', 1750);
  }
  chime(i);
  $$('.spell').forEach((el, j) => el.setAttribute('aria-pressed', j === 0 ? lumos : i === j));
}
const mist = Array.from({ length: 66 }, () => [
  range(-148, -106),
  range(-83, -22),
  range(8, 23),
  range(0, 6),
]);
const sand = Array.from({ length: 297 }, () => [
  range(-62, 62),
  range(2, 76),
  range(-32, 68),
  range(0.12, 0.56),
]);
const rainGeo = new T.BufferGeometry(),
  rainPos = new T.BufferAttribute(new Float32Array(1050 * 6), 3);
rainGeo.setAttribute('position', rainPos);
const rainLines = new T.LineSegments(
  rainGeo,
  new T.LineBasicMaterial({ color: 0xbcdcff, transparent: true, opacity: 0.35, depthWrite: false }),
);
rainLines.frustumCulled = false;
scene.add(rainLines);
let rushGeo = new T.BufferGeometry(),
  rushPos = new T.BufferAttribute(new Float32Array(48 * 6), 3);
rushGeo.setAttribute('position', rushPos);
let rush = new T.LineSegments(
  rushGeo,
  new T.LineBasicMaterial({ color: 0xdbffff, transparent: true, opacity: 0.4, depthWrite: false }),
);
rush.frustumCulled = false;
scene.add(rush);
const drops = Array.from({ length: 1050 }, () => [range(-26, 26), range(0, 40), range(-26, 26)]);
function animateWorld() {
  dots.length = picks.length = 0;
  let cp = camera.position;
  if (enabled) {
    wind.gain.setTargetAtTime(
      weather === 2 ? 0.195 : 0.043 + moving * 0.078 + 0.013 * sin(time),
      ac.currentTime,
      0.19,
    );
    windFilter.frequency.setTargetAtTime(
      weather === 2 ? 1800 : 240 + moving * 350 + 70 * cos(time * 0.38),
      ac.currentTime,
      0.14,
    );
  }
  if (!area) {
    for (let i = 0; i < stairGroups.length; i++) {
      let t = time * 0.109 + i * 0.33;
      stairGroups[i].rotation.y =
        ((floor(t) + smooth(clamp(((t % 1) - 0.52) * 2.09))) * Math.PI) / 2 + i * Math.PI;
    }
    pendulum.rotation.z = 0.16 * sin(time * 1.66);
    orrery.rotation.y = time * 0.57;
    orrery.rotation.x = 0.24 * sin(time * 0.85);
    limbGroups.forEach((o, i) => {
      o.rotation.z = 0.31 * sin(time * 1.32 + i) * (0.3 + pow(0.5 + 0.5 * sin(time * 1.4), 6));
      o.rotation.y = (i * tau) / 11 + 0.33 * sin(time * 1.32 + i);
    });
    flags.forEach((o, i) => (o.rotation.y = 0.27 * sin(time * 3 + i)));
    snitch.position.set(
      91 + 15 * sin(time * 1.62) * cos(time * 0.35),
      22 + 5 * sin(2.47 * time),
      -79 + 26 * sin(time * 1.51 + 0.64 * sin(time * 1.7)),
    );
    snitch.rotation.y = Math.atan2(cos(time * 1.45), cos(time * 1.51));
    for (let i = 0; i < 12; i++) {
      let a = 0.14 * time + i * 3.96,
        r = 42 + i * 1.65;
      for (let j = 0; j < 3; j++) {
        let s = j === 0 ? 0 : j === 1 ? 1 : -1,
          tilt = sin(time * 7.4 + i) * 0.74;
        dummy.position.set(
          r * sin(a) + s * 0.59 * sin(a),
          44 + 1.87 * i + 3 * sin(i + a * 3) + abs(s) * 0.44 * sin(tilt),
          r * cos(a) + s * 0.59 * cos(a),
        );
        dummy.rotation.set(0, a - Math.PI / 2, s * tilt, 'YXZ');
        dummy.scale.set(...(j ? [1.21, 0.072, 0.39] : [0.21, 0.22, 0.42]));
        dummy.updateMatrix();
        flock[j].setMatrixAt(i, dummy.matrix);
      }
    }
    flock.forEach((m) => (m.instanceMatrix.needsUpdate = true));
    const showCandles=camera.position.distanceToSquared(hall.position)<48*48;
    for(const mesh of candleMeshes)mesh.visible=showCandles;
    for (let f of floats) {
      if(!showCandles&&typeof f.o==='number')continue;
      const t = time - f.start,
        k = t < 6 ? smooth(clamp(t / 1.23)) * smooth(clamp((6 - t) / 1.64)) : 0;
      let y = f.y + k * 2.15 + 0.19 * sin(time * 1.13 + f.phase) * (f.type === '蜡烛' ? 1 : k),
        p;
      if (typeof f.o === 'number') {
        p = V(19 + f.x, 24 + y, 5 + f.z);
        for (let j = 0; j < 2; j++) {
          dummy.position.set(f.x, y + j * 0.332, f.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(j ? 0.061 : 0.054, j ? 0.147 : 0.44, j ? 0.061 : 0.054);
          dummy.updateMatrix();
          candleMeshes[j].setMatrixAt(f.o, dummy.matrix);
        }
        point(p.x, p.y + 0.33, p.z, 0.97, 0xff9e27, 0.79);
      } else {
        p = f.o.position;
        p.y = y;
        f.o.rotation.y = f.phase + time * k * 0.62;
      }
      if (k > 0)
        for (let j = 0; j < 9; j++)
          point(
            p.x + 0.83 * sin(time * 2 + j * 8),
            p.y + 0.31 * (j - 4),
            p.z + 0.83 * cos(time * 2 + j * 8),
            0.28,
            0xcb9aff,
            0.99 * k,
          );
      picks.push({ p, r: f.r, item: f });
    }
    for (let m of candleMeshes) m.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < badges.length; i++) {
      let g = badges[i];
      if (!g.visible) continue;
      g.position.y = badgeData[i][1] + 0.27 * sin(time * 1.88 + i);
      g.rotation.y = Math.atan2(cp.x - g.position.x, cp.z - g.position.z) + 0.28 * sin(time + i);
      picks.push({ p: g.position, r: 0.91, id: i });
      for (let k = 0; k < 6; k++)
        point(
          g.position.x + 0.81 * cos(time + k),
          g.position.y + sin(time * 1.41 + k),
          g.position.z + 0.51 * sin(k),
          0.24,
          0xffda58,
          0.88,
        );
    }
  }
  animateDistrict();
  scene.updateMatrixWorld();
  if (gpu) {
    if (!area) updateMovingBatches();
    for (let b of beacons) {
      if (!visibleUp(b.owner) || (b.owner === scene && area)) {
        b.d = Infinity;
        continue;
      }
      b.world.copy(b.pos).applyMatrix4(b.owner.matrixWorld);
      b.d = b.world.distanceToSquared(cp);
    }
    beacons.sort((a, b) => a.d - b.d);
    nearestLights.forEach((l, j) => {
      const b = beacons[j];
      l.position.copy(b.world);
      l.intensity = (weather === 1 ? 4 : 12) * (1 + 0.12 * sin(time * 6 + j)) * clamp(1 - b.d / 8100);
    });
  }
  for (let o of glows) {
    if (!visibleUp(o.parent) || (o.parent === scene && area)) continue;
    let p = tmpVec.copy(o.p).applyMatrix4(o.parent.matrixWorld);
    point(p.x, p.y, p.z, o.r, o.col, o.a * (0.91 + 0.09 * sin(5 * time + p.x)));
  }
  if (!area)
    for (let i = 0; i < 46; i++) {
      let a = (time * 0.17 + i / 46) % 1;
      point(
        -98.4 + 3 * a + sin(i * 7) * a,
        26.12 + 8 * a,
        -5 + 0.67 * sin(i + a * 3),
        1.77 + 3.9 * a,
        0xc4c8d0,
        0.155 * (1 - a),
      );
    }
  if (!area)
    for (let [x, z, r, t] of mist) {
      let xx = x + sin(t + time * 0.15) * 4;
      point(xx, terrain(xx, z) + 1.44, z, r, 0x839cd1, 0.154);
    }
  for (let [x, y, z, r] of sand)
    point(x + sin(time + x), y + cos(time * 0.55 + x), z, r, 0xffd474, 0.67 + 0.33 * sin(z + time * 1.3));
  for (let i = bursts.length - 1; i >= 0; i--) {
    let b = bursts[i];
    b.t += dt;
    if (b.t > b.life) {
      bursts.splice(i, 1);
      continue;
    }
    b.p.addScaledVector(b.v, dt);
    b.v.multiplyScalar(Math.exp(-dt * 1.25));
    let p = b.p;
    point(p.x, p.y, p.z, (mode ? 0.44 : 1.92) * (0.5 + b.life / 3), b.c, 1 - b.t / b.life);
  }
  let light = V(0.22, -0.14, -0.63).applyMatrix4(handGroup.matrixWorld);
  wandLight.position.copy(light);
  wandLight.intensity = lumos ? 31 : 0;
  if (lumos) {
    point(light.x, light.y, light.z, 0.23, 0x92efff, 1);
    point(light.x, light.y, light.z, 0.075, 0xffffff, 1);
  }
  let intensity = 0;
  if (wave) {
    let t = (time - wave.start) / 2.4,
      w = 1 - t;
    if (t >= 1) {
      wave = null;
      waveMesh.visible = false;
    } else {
      let p = wave.p,
        r = (mode ? 12 : 48) * (1 - w * w);
      waveMesh.visible = true;
      waveMesh.position.copy(p);
      waveMesh.scale.setScalar(r);
      waveMesh.quaternion.copy(wave.q);
      waveMesh.material.opacity = w;
      charmLight.position.copy(p);
      intensity = w * w;
      for (let j = 0; j < 70; j++) {
        let a = (tau * j) / 70,
          v = V(cos(a) * r, sin(a) * r, cos(a * 4) * r * 0.18)
            .applyQuaternion(wave.q)
            .add(p);
        point(v.x, v.y, v.z, (mode ? 3 : 11) * w, 0x84f2ff, w * 0.67);
      }
      point(p.x, p.y, p.z, mode ? 9 : 54, 0xb3efff, w * 0.81);
    }
  }
  charmLight.intensity = intensity * 270;
  if (weather === 2 && time > nextBolt) {
    flash = 1;
    newBolt();
    nextBolt = time + range(4, 10);
    thunder();
  }
  flash = max(0, flash - dt * 1.97);
  let bolt = flash * (0.66 + 0.32 * cos(flash * 17));
  boltU.value = bolt;
  $('flash').style.opacity = min(1, intensity * 0.7 + bolt * 0.55);
  sun.intensity = temps[weather].power + bolt * 8;
  lightning.visible = flash > 0.18 && weather === 2 && !indoors();
  lightning.material.opacity = bolt * 1.6;
  rainLines.visible = weather === 2 && !indoors();
  if (rainLines.visible) {
    drops.forEach(([x, y, z], i) => {
      let l = (y + time * 27) % 40,
        v = cp.y + 20 - l,
        u = cp.x + x + 0.23 * l;
      rainPos.setXYZ(i * 2, u, v, cp.z + z);
      rainPos.setXYZ(i * 2 + 1, u + 0.21, v - 0.91, cp.z + z);
    });
    rainPos.needsUpdate = true;
  }
  rush.visible = mode === 1 && moving > 0.12;
  if (rush.visible)
    for (let j = 0; j < 48; j++) {
      let a = j * 2.4,
        b = (j * 0.381 + time * 2) % 1,
        d = 1 + 3 * b;
      for (let k = 0; k < 2; k++) {
        let p = V(cos(a) * d * camera.aspect * 0.55, sin(a) * d * 0.48, -d - k * moving * 1.7).applyMatrix4(
          camera.matrixWorld,
        );
        if (k === 0) point(p.x, p.y, p.z, 0.054, 0xaaffff, 0.65);
        rushPos.setXYZ(j * 2 + k, p.x, p.y, p.z);
      }
      rushPos.needsUpdate = true;
    }
  pointGeo.setDrawRange(0, dots.length);
  if(gpu && dots.length) for (let attr of Object.values(pointGeo.attributes)) {
    attr.clearUpdateRanges();attr.addUpdateRange(0,dots.length*attr.itemSize);attr.needsUpdate = true;
  }
  $('reticle').classList.toggle('hit', !!selection());
}
