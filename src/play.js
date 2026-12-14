// 导航、地面采样与传送
const orbit = new OrbitControls(camera, view),
  pointer = new PointerLockControls(camera, view);
orbit.enablePan = false;
orbit.enableDamping = true;
orbit.dampingFactor = 0.12;
orbit.minDistance = 39;
orbit.maxDistance = 452;
orbit.minPolarAngle = 0.055;
orbit.maxPolarAngle = Math.PI * 0.504;
orbit.rotateSpeed = 0.55;
pointer.pointerSpeed = 0.88;
const sites = [
  ['霍格沃茨城堡', 'Hogwarts Castle', 'crest', home().toArray(), [-4, 34, 5]],
  ['大礼堂', 'Great Hall', 'crest', [19, 26.03, 21], [19, 29.4, -9]],
  ['天文塔', 'Astronomy Tower', 'orbit', [20, 66.79, -16.5], [26, 66.7, -15.7]],
  ['魁地奇球场', 'Quidditch Pitch', 'pitch', [91, 15, -63], [91, 21, -94]],
  ['海格小屋', 'Hagrid’s Hut', 'hut', [-101, 16.86, 14], [-100.3, 18.12, 0]],
  ['黑湖码头', 'Black Lake', 'lake', [44, 2.89, 48.9], [44, 2.42, 65]],
  [
    '禁林边缘',
    'Forbidden Forest',
    'woods',
    [-117, terrain(-117, -29) + 1.88, -29],
    [-117, terrain(-117, -40) + 2.3, -40],
  ],
  ['移动楼梯', 'Grand Staircase', 'stairs', [-4, 25.84, 4], [-4, 30.1, -6]],
  ['高架石桥', 'Viaduct', 'lake', [-72, 25.8, 51.48], [-25, 36, 16]],
  ['打人柳', 'Whomping Willow', 'woods', [-73, terrain(-73, 8) + 1.8, 8], [-73, wy + 6, -8]],
];
$('places').innerHTML =
  '<button id="routes" class="place">' +
  ico('ticket') +
  '跨区旅行<small>London · Diagon Alley</small></button>' +
  sites
    .map(([c, e, i]) => '<button class="place">' + ico(i) + c + '<small>' + e + '</small></button>')
    .join('');
const actions = $$('#modes button'),
  keys = new Set(),
  joystick = { x: 0, y: 0 };
let walkY = 0;
function placeName(i) {
  loc = i;
  $('place').textContent = sites[i][0];
  $('eng').textContent = sites[i][1].toUpperCase();
}
function closePanels() {
  stopRequest();
  $$('.panel').forEach((p) => p.classList.remove('open'));
}
function toggle(id) {
  if (pointer.isLocked) pointer.unlock();
  let open = $(id).classList.contains('open');
  closePanels();
  if (!open) $(id).classList.add('open');
  clearInputs();
}
function floorY(x, z, ref = 0) {
  let t = ((x + 25) * bd.x + (z - 18) * bd.z) / (bridgeLen * bridgeLen);
  if (t > -0.045 && t < 1.04 && hypot(x + 25 - bd.x * t, z - 18 - bd.z * t) < 3.32) return 24;
  if (ref > 60 && hypot(x - 25, z + 22) < 9.56) return 65;
  if (abs(x - 44) < 2.34 && z >= 42 && z < 60.6) return 1.09;
  let near = 2.25,
    y = -9;
  for (let s of walkSteps) {
    let d = hypot(x - s.x, z - s.z);
    if (d < near) {
      near = d;
      y = s.y + 0.1;
    }
  }
  if (y > -1) return y;
  if (abs(x - 19) < 8.9 && abs(z - 5) < 18.99) return 24.15;
  if (x > -13 && x < 5 && z < 4.7 && z > -14.12) {
    let u = x + 4,
      v = z + 5,
      h = 24;
    for (let j = 0; j < 5; j++) {
      let a = stairGroups[j].rotation.y,
        l = u * cos(a) - v * sin(a),
        d = u * sin(a) + v * cos(a),
        yh = 24 + 6 * j + clamp((6.25 - d) / 12.3) * 6;
      if (abs(l) < 1.6 && abs(d) < 6.46 && yh <= ref + 0.86) h = max(h, yh);
      if (max(abs(u), abs(v)) > 5.87 && 30 + 6 * j <= ref + 0.76) h = max(h, 30 + 6 * j);
    }
    return h;
  }
  if (hypot((x - 91) / 28, (z + 79) / 45) < 1) return 13.225;
  return terrain(x, z);
}
function blocked(x, z, y) {
  if (solids.some(([l, r, b, f, y0, y1]) => x > l && x < r && z > b && z < f && y > y0 && y < y1))
    return true;
  if (
    y < 26.3 &&
    y > 24 &&
    z > -6.5 &&
    z < 19.5 &&
    [13.42, 16.67, 21.33, 24.58].some((i) => abs(x - i) < 1.17)
  )
    return true;
  if (y > 24 && y < 26.2 && x > -13 && x < 33 && abs(z - 26.11 + 0.003 * x * x) < 0.91 && (x < 15 || x > 23))
    return true;
  return false;
}
function setMode(i) {
  clearInputs();
  mode = i;
  camera.fov = viewFov();
  camera.updateProjectionMatrix();
  document.body.classList.toggle('explore', i !== 0);
  document.body.classList.toggle('fly', i === 1);
  actions.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  keys.clear();
  let tips = [
    coarse ? '单指旋转　·　双指缩放' : ico('mouse') + '拖动旋转<i></i>' + ico('zoom') + '滚轮缩放',
    'WASD 移动　空格爬升　Shift 俯冲　F 锁定',
    'WASD 移动　拖动转向　F 锁定视角',
  ];
  $('tips').innerHTML = tips[i];
  orbit.enabled = false;
  handGroup.visible = i !== 0;
  broomGroup.visible = i === 1;
}
function travel(i, how = i ? 2 : 0, instant = false) {
  if (area) {
    transfer(0, 'fire', i);
    return;
  }
  orbit.minDistance = 39;
  jumpHeight = vertical = 0;
  closePanels();
  if (pointer.isLocked) pointer.unlock();
  let end = i === 0 ? home() : V(...sites[i][3]),
    target = V(...sites[i][4]);
  if (i === 4 && camera.aspect < 0.85) {
    end.z = 15.5;
    target.x = -99.93;
  }
  if (i === 2 && camera.aspect < 0.85) target.z = -16.2;
  if (how === 1) {
    end = mode === 2 ? camera.position.clone().add(V(0, indoors() ? 1.52 : 4, 0)) : V(-42, 49, 74);
    target = mode === 2 ? end.clone().add(camera.getWorldDirection(V())) : V(-6, 42, 1);
    if (i === 0) i = 8;
  }
  let old = camera.position.clone(),
    from = camera.quaternion.clone();
  setMode(how);
  placeName(i);
  let to = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(end, target, vert));
  let distance = old.distanceTo(end);
  trip = {
    old,
    end,
    target,
    from,
    to,
    duration: instant ? 0 : clamp(distance / 112, 0.69, 1.8),
    age: 0,
    lift: distance > 54 ? min(64, distance * 0.32) : 0,
  };
  if (instant) advanceTrip(0);
  else chime(4);
}
function advanceTrip(step) {
  let t = trip;
  t.age += step;
  let p = t.duration ? smooth(clamp(t.age / t.duration)) : 1;
  camera.position.lerpVectors(t.old, t.end, p);
  camera.position.y += sin(p * Math.PI) * t.lift;
  camera.quaternion.slerpQuaternions(t.from, t.to, p);
  if (p >= 1) {
    if (!mode) {
      orbit.target.copy(t.target);
      orbit.enabled = true;
      orbit.update();
    } else {
      camera.lookAt(t.target);
      walkY = t.end.y - 1.8;
      camera.updateMatrixWorld();
    }
    trip = null;
  }
}
function switchMode(i) {
  closePanels();
  if (area) {
    if (i === 0) {
      overview();
      return;
    }
    if (!mode) arrive(area);
    if (i === 1) {
      if (mode !== 1) camera.position.y += 3;
      setMode(1);
    } else {
      if (zoneBlocked(camera.position.x, camera.position.z, 3.8)) arrive(area);
      setMode(2);
      camera.position.y = 3.8;
      walkY = 2;
    }
    return;
  }
  if (i === 0) {
    travel(0);
    return;
  }
  if (i === 1) {
    travel(loc, 1);
    return;
  }
  if (mode === 1 && !trip) {
    let p = camera.position,
      y = floorY(p.x, p.z, p.y);
    if (y > 0.18 && !blocked(p.x, p.z, y + 1.8)) {
      let a = p.clone();
      a.y = y + 1.8;
      setMode(2);
      let dir = camera.getWorldDirection(V());
      dir.y = 0;
      dir.normalize();
      trip = {
        old: p.clone(),
        end: a,
        target: a.clone().add(dir),
        from: camera.quaternion.clone(),
        to: camera.quaternion.clone(),
        age: 0,
        duration: 0.77,
        lift: 0,
      };
      return;
    }
  }
  travel(mode ? loc : 8, 2);
}
function control() {
  if (editingFile || inTransit) return;
  if (trip) {
    advanceTrip(gpu ? dt : min(0.35, max(dt, frameDelta)));
    return;
  }
  if (!mode) {
    orbit.update();
    camera.position.y = max(camera.position.y, 1.8);
    return;
  }
  if (document.querySelector('.panel.open')) return;
  if (followPointer && drag) {
    const { vx, vy } = followPointer,
      dead = (v) => Math.sign(v) * max(0, abs(v) - 0.31);
    camera.rotation.y -= dead(vx) * dt * 2.05;
    camera.rotation.x = clamp(camera.rotation.x - dead(vy) * dt * 1.52, -1.48, 1.48);
  }
  let f =
    (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
    (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
    joystick.y;
  let r =
    (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
    (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) +
    joystick.x;
  let dive = keys.has('ShiftLeft') || keys.has('ShiftRight'),
    up = keys.has('Space'),
    fly = mode === 1,
    p = camera.position;
  let direction = camera.getWorldDirection(V());
  if (!fly) {
    direction.y = 0;
    direction.normalize();
  }
  let right = V(1, 0, 0).applyQuaternion(camera.quaternion);
  if (fly && dive && !f) f = 1;
  let motion = direction.multiplyScalar(f).addScaledVector(right, r).clampLength(0, 1);
  let speed = fly ? (dive || keys.has('Sprint') ? 39 : 16) : dive || keys.has('Sprint') ? 9 : 4.65;
  if (fly) motion.y += (up ? 0.83 : 0) - (dive ? 0.48 : 0) - (keys.has('KeyC') ? 0.73 : 0);
  moving = mix(moving, clamp(motion.length() * (dive ? 1.4 : 0.71)), min(1, dt * 6));
  motion.multiplyScalar(dt * speed);
  let sub = max(1, Math.ceil(motion.length() / 0.39));
  motion.divideScalar(sub);
  for (let j = 0; j < sub; j++) {
    if (fly) {
      let y = clamp(p.y + motion.y, max(1.4, (area ? 2 : terrain(p.x, p.z)) + 1.3), 156);
      if (!zoneBlocked(p.x, p.z, y)) p.y = y;
    }
    for (let axis of ['x', 'z']) {
      let old = p[axis];
      p[axis] += motion[axis];
      let y = zoneFloor(p.x, p.z, walkY);
      if (
        abs(p[axis]) > 192 ||
        zoneBlocked(p.x, p.z, fly ? p.y : y + 1.79 + jumpHeight) ||
        (!fly && (y < 0.12 || y - walkY > 1.14 || walkY - y > 1.43)) ||
        (fly && !area && p.y < terrain(p.x, p.z) + 0.76)
      )
        p[axis] = old;
      else if (!fly) walkY = y;
    }
  }
  if (!fly) {
    vertical -= dt * 13.8;
    jumpHeight = max(0, jumpHeight + dt * vertical);
    if (!jumpHeight) vertical = 0;
  }
  if (!fly)
    p.y = mix(p.y, walkY + 1.8 + jumpHeight + (f || r ? 0.037 * sin(time * 9) : 0), 1 - Math.exp(-dt * 14));
  if (area) return;
  let best = 0,
    d = 48;
  for (let i = 1; i < sites.length; i++) {
    let q = V(...sites[i][3]).distanceTo(p);
    if (q < d) {
      d = q;
      best = i;
    }
  }
  if (loc !== best) placeName(best);
}
// 活点地图，按世界坐标绘制等高线、林地、桥梁与朝向
let compass = $('compass').getContext('2d'),
  sheet = canvas(420);
function drawChart() {
  let g = sheet;
  g.translate(210, 210);
  g.fillStyle = '#0d1927';
  g.beginPath();
  g.arc(0, 0, 194, 0, tau);
  g.fill();
  for (let i = 0; i < 120; i++) {
    g.rotate(tau / 120);
    g.fillStyle = i % 5 ? '#a48856' : '#f6d795';
    g.fillRect(-1, -190, i % 5 ? 1.45 : 3, i % 5 ? 6 : 12);
  }
  for (let r of [195, 178, 170, 162]) {
    g.beginPath();
    g.arc(0, 0, r, 0, tau);
    g.lineWidth = r === 170 ? 6 : 2;
    g.strokeStyle = '#d7b375';
    g.stroke();
  }
  g.save();
  g.beginPath();
  g.arc(0, 0, 163, 0, tau);
  g.clip();
  g.fillStyle = g.createPattern(parchment.image, 'repeat');
  g.fillRect(-170, -170, 340, 340);
  g.strokeStyle = '#815634';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-95, 166);
  g.lineTo(-86, 87);
  g.lineTo(-94, 45);
  g.lineTo(-60, 18);
  g.bezierCurveTo(-20, 51, 61, 60, 67, 5);
  g.lineTo(56, -30);
  g.lineTo(100, -28);
  g.lineTo(167, -63);
  g.lineTo(172, 170);
  g.closePath();
  g.fillStyle = '#758d85';
  g.fill();
  g.stroke();
  g.fillStyle = '#516a65';
  for (let i = 0; i < 145; i++) g.fillRect(range(-72, 145), range(58, 142), range(2, 13), 0.9);
  for (let i = 0; i < 99; i++) {
    let x = range(-152, 70),
      y = range(-153, -56);
    g.beginPath();
    g.moveTo(x - 4, y);
    g.lineTo(x, y - 10);
    g.lineTo(x + 4, y);
    g.stroke();
    g.fillStyle = '#736132';
    g.fill();
  }
  g.strokeStyle = '#6e4829';
  g.beginPath();
  g.ellipse(96, -77, 23, 40, 0.51, 0, tau);
  g.stroke();
  g.beginPath();
  g.ellipse(96, -77, 17, 32, 0.51, 0, tau);
  g.stroke();
  g.setLineDash([4, 5]);
  g.lineWidth = 3;
  for (let path of [
    [-122, -49, -105, 0, -101, 72, -22, 14, 0, 0, 49, 50],
    [-100, -1, -48, -22, 0, -10, 89, -49],
  ]) {
    g.beginPath();
    for (let i = 0; i < path.length; i += 2) g.lineTo(path[i], path[i + 1]);
    g.stroke();
  }
  g.setLineDash([]);
  g.fillStyle = '#b58a52';
  g.lineWidth = 2;
  for (let [x, y, w, h] of [
    [-38, -18, 18, 36],
    [-23, -22, 53, 17],
    [13, -8, 13, 33],
    [-12, -16, 17, 22],
    [-112, -9, 15, 14],
  ]) {
    g.fillRect(x, y, w, h);
    g.strokeRect(x, y, w, h);
  }
  for (let [x, y] of [
    [-37, -17],
    [21, -14],
    [-23, 14],
    [-4, -4],
    [26, 19],
  ]) {
    g.beginPath();
    g.arc(x, y, 7, 0, tau);
    g.fill();
    g.stroke();
  }
  let vign = g.createRadialGradient(0, 0, 85, 0, 0, 166);
  vign.addColorStop(0, '#66360500');
  vign.addColorStop(1, '#4c240b94');
  g.fillStyle = vign;
  g.fillRect(-170, -170, 340, 340);
  g.restore();
  for (let i = 0; i < 4; i++) {
    g.save();
    g.rotate((tau * i) / 4);
    g.beginPath();
    g.moveTo(0, -210);
    g.lineTo(-10, -186);
    g.lineTo(0, -173);
    g.lineTo(10, -186);
    g.closePath();
    g.fillStyle = '#e5c47c';
    g.fill();
    g.strokeStyle = '#6c481f';
    g.stroke();
    g.restore();
  }
  g.font = 'bold 34px Georgia';
  g.textAlign = 'center';
  g.fillStyle = '#3a2414';
  g.fillText('N', 0, -122);
}
function drawCompass() {
  if (area) {
    districtChart();
    return;
  }
  const g = compass;
  g.clearRect(0, 0, 420, 420);
  g.drawImage(sheet.canvas, 0, 0);
  g.save();
  g.translate(210, 210);
  let p = mode ? camera.position : orbit.target;
  let scale = min(1, 143 / max(1, hypot(p.x, p.z)));
  g.translate(p.x * scale, p.z * scale);
  let d = camera.getWorldDirection(V());
  g.rotate(Math.atan2(d.x, -d.z));
  g.fillStyle = '#80dbff';
  g.strokeStyle = '#082d40';
  g.lineWidth = 4;
  g.shadowColor = '#fff';
  g.shadowBlur = 8;
  g.beginPath();
  g.moveTo(0, -24);
  g.lineTo(15, 17);
  g.lineTo(0, 10);
  g.lineTo(-15, 17);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}
$('brand').onclick = () => (area ? transfer(0) : travel(0));
$('quest').onclick = () => toggle('collection');
$('help').onclick = () => toggle('guide');
$('map').onclick = () => toggle('atlas');
$('sound').onclick = soundSwitch;
$$('.close').forEach((b) => (b.onclick = closePanels));
actions.forEach((b, i) => (b.onclick = () => switchMode(i)));
$('routes').onclick = travelPanel;
$$('#places .place:not(#routes)').forEach((b, i) => (b.onclick = () => travel(i)));
$$('.spell').forEach((b, i) => (b.onclick = () => cast(i)));
$$('#weather button').forEach((b, i) => (b.onclick = () => setWeather(i)));
addEventListener('keydown', (e) => {
  if(galleryOpen){
    if(e.code==='Escape')shutGallery();
    if(e.code==='ArrowRight')pickRole(roleIndex+1);
    if(e.code==='ArrowLeft')pickRole(roleIndex-1);
    return;
  }
  if($('owl').classList.contains('open')){if(e.code==='Escape')closePanels();return}
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (editingFile) {
    if (e.code === 'Escape' && hasEntered) stopEditing();
    return;
  }
  if (inTransit) return;
  if (e.code === 'KeyG') {
    if (!e.repeat && !document.querySelector('.panel.open')) useAction();
    return;
  }
  if (e.code === 'KeyT') {
    travelPanel();
    return;
  }
  if (e.code === 'Space' && !e.repeat) jumpNow();
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  let k = e.code;
  keys.add(k);
  if (k === 'Escape') closePanels();
  if (k === 'KeyM') toggle('atlas');
  if (k === 'KeyH') toggle('guide');
  if (k === 'KeyF' && mode) {
    if (pointer.isLocked) pointer.unlock();
    else if (view.requestPointerLock) {
      try {
        view.requestPointerLock()?.catch(() => tell('浏览器未允许锁定，请拖动转向'));
      } catch {
        tell('请拖动屏幕转向');
      }
    } else tell('请拖动屏幕转向');
  }
  if (['Digit1', 'Digit2', 'Digit3'].includes(k)) switchMode(Number(k.slice(-1)) - 1);
  let i = ['KeyQ', 'KeyE', 'KeyR'].indexOf(k);
  if (i >= 0) cast(i);
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => {
  keys.clear();
  joystick.x = joystick.y = 0;
});
let drag = null;
view.addEventListener('pointerdown', (e) => {
  if (inTransit || editingFile) return;
  if (document.querySelector('.panel.open')) {
    closePanels();
    drag = null;
    return;
  }
  if (e.button !== 0 || drag) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dist: 0 };
  if (!pointer.isLocked) view.setPointerCapture(e.pointerId);
});
view.addEventListener('pointermove', (e) => {
  if (pointer.isLocked) return;
  if (!drag || drag.id !== e.pointerId) {
    if (e.pointerType === 'mouse')
      view.style.cursor = selection((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2)
        ? 'pointer'
        : mode
          ? 'crosshair'
          : 'grab';
    return;
  }
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  drag.dist += abs(dx) + abs(dy);
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (!mode || trip) return;
  if (e.pointerType === 'touch' && (followPointer || e.clientX > innerWidth * 0.43)) showAimPad(e, dx, dy);
  let factor = e.pointerType === 'touch' ? 0.005 : 0.0034;
  camera.rotation.y -= dx * factor;
  camera.rotation.x = clamp(camera.rotation.x - dy * factor, -1.48, 1.48);
});
view.addEventListener('pointercancel', () => {
  drag = null;
  hideAimPad();
});
view.addEventListener('pointerup', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  hideAimPad();
  let click = drag.dist < 7;
  drag = null;
  if (!click || trip) return;
  if (
    touchObject(
      pointer.isLocked ? 0 : (e.clientX / innerWidth) * 2 - 1,
      pointer.isLocked ? 0 : 1 - (e.clientY / innerHeight) * 2,
    )
  )
    return;
  let hit = pointer.isLocked
    ? selection()
    : selection((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
  if (hit?.id != null) collect(hit);
  else if (hit?.item) cast(1, hit);
  else cast(lastSpell);
});
function stickMove(e) {
  let p = $('pad').getBoundingClientRect(),
    x = e.clientX - p.x - p.width / 2,
    y = e.clientY - p.y - p.height / 2,
    k = max(31, hypot(x, y));
  joystick.x = x / k;
  joystick.y = y / k;
  $('stick').style.transform = 'translate(' + (31 * x) / k + 'px,' + (31 * y) / k + 'px)';
}
$('pad').onpointerdown = (e) => {
  $('pad').setPointerCapture(e.pointerId);
  stickMove(e);
};
$('pad').onpointermove = (e) => {
  if ($('pad').hasPointerCapture(e.pointerId)) stickMove(e);
};
$('pad').onlostpointercapture = () => {
  joystick.x = joystick.y = 0;
  $('stick').style.transform = 'none';
};
$$('#lift button').forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys.add(b.dataset.key);
  };
  b.onlostpointercapture = () => keys.delete(b.dataset.key);
});
addEventListener('resize', () => {
  resize();
  if (!area && mode === 0 && !trip && orbit.getDistance() > 125) {
    camera.position.copy(home());
    orbit.update();
  }
});
view.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  tell('图形上下文暂停，正在恢复', 4500);
});
view.addEventListener('webglcontextrestored', () => location.reload());
$('system').textContent = gpu
  ? 'WebGL 2 · 实时水面倒影' + (bloom ? ' · 泛光' : '')
  : '兼容渲染模式 · 开启浏览器硬件加速可使用实时泛光与水面反射。';

let lastCamera = new T.Matrix4(),
  still = 0;
function adaptSoftware() {
  if (!tick) {
    lastCamera.copy(camera.matrixWorld);
    return;
  }
  let delta = 0;
  for (let i = 0; i < 16; i++) delta += abs(lastCamera.elements[i] - camera.matrixWorld.elements[i]);
  lastCamera.copy(camera.matrixWorld);
  if (delta > 0.001 || trip) still = 0;
  else still += dt;
  if (still === 0 && quality === 1) {
    quality = coarse ? 0.74 : 0.62;
    resize();
  } else if (still > 0.21 && quality < 1) {
    quality = 1;
    resize();
  }
}
let frameDelta = 0.016,
  tick = 0,
  last = performance.now(),
  meanTime = 0;
let needsFrame=true,pausedWidth=0,pausedHeight=0;
function loop(stamp) {
  if(galleryOpen){last=stamp;renderGallery(stamp);requestAnimationFrame(loop);return}
  if (document.hidden || ((editingFile || document.querySelector('.panel.open')) && tick && !trip && !inTransit && W===pausedWidth && H===pausedHeight && !needsFrame)) {
    last=stamp;
    requestAnimationFrame(loop);
    return;
  }
  needsFrame=false;pausedWidth=W;pausedHeight=H;
  let elapsed = (stamp - last) / 1000;
  last = stamp;
  frameDelta = elapsed;
  dt = clamp(elapsed, 0.001, 0.115);
  time += dt;
  control();
  camera.updateMatrixWorld();
  animateWorld();
  if (gpu) graphics();
  else {
    adaptSoftware();
    software();
  }
  if (tick % 3 === 0 && !editingFile) drawCompass();
  updateHints();
  eventsLoop();
  if (tick === 0) $('load').style.display = 'none';
  if (!editingFile && !document.querySelector('.panel.open')) meanTime = meanTime * 0.92 + elapsed * 0.08;
  if (!editingFile && tick > 40 && tick % 90 === 0 && gpu) {
    let old = quality;
    if (meanTime > 0.036) quality = max(0.63, quality - 0.09);
    else if (meanTime < 0.02) quality = min(1, quality + 0.045);
    if (old !== quality) resize();
  }
  tick++;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
