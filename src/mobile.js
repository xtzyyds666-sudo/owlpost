// 触摸输入与性能档位。每根手指由对应控件单独捕获。
let jumpHeight = 0,
  vertical = 0,
  followPointer = null;
function jumpNow() {
  if (
    mode === 2 &&
    !editingFile &&
    !trip &&
    !inTransit &&
    !jumpHeight &&
    !vertical &&
    !document.querySelector('.panel.open')
  )
    vertical = 6.15;
}
function clearInputs() {
  keys.clear();
  joystick.x = joystick.y = 0;
  drag = null;
  $('stick').style.transform = 'none';
  hideAimPad();
}
function hideAimPad() {
  $('lookpad').style.display = 'none';
  followPointer = null;
}
function showAimPad(e, dx, dy) {
  if (!followPointer) followPointer = { x: e.clientX - dx, y: e.clientY - dy };
  const o = $('lookpad');
  o.style.display = 'block';
  o.style.left = followPointer.x + 'px';
  o.style.top = followPointer.y + 'px';
  let x = e.clientX - followPointer.x,
    y = e.clientY - followPointer.y,
    r = max(1, hypot(x, y) / 28);
  followPointer.vx = x / r / 28;
  followPointer.vy = y / r / 28;
  o.firstElementChild.style.transform = 'translate(' + x / r + 'px,' + y / r + 'px)';
}
function applyQuality(hd) {
  economy = !hd;
  files.hd = hd;
  quality = 1;
  meanTime = 0;
  if (renderer) {
    if (bloom) bloom.enabled = hd;
    renderer.shadowMap.enabled = hd;
    sun.castShadow = hd;
    sun.shadow.mapSize.setScalar(hd ? (coarse ? 1024 : 2048) : 512);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
    renderer.shadowMap.needsUpdate = true;
    lastReflection = -12;
    scene.traverse((o) => {
      if (o.material) o.material.needsUpdate = true;
    });
  }
  $('fidelity').querySelector('span').textContent = hd ? '高清' : '省电';
  $('fidelity').title = '画质 · ' + (hd ? '高清魔法光影' : '流畅省电');
  $('fidelity').setAttribute('aria-label', $('fidelity').title);
  remember();
  resize();
}
function qualityPanel() {
  book(
    '画质档位',
    [
      gpu
        ? '流畅省电会关闭泛光和阴影，并降低黑湖倒影的更新频率。高清档位会随设备负载调整分辨率。'
        : '当前为兼容渲染。省电模式会减少绘制的像素。启用 WebGL 2 可使用额外光效。',
    ],
    [
      [
        '流畅省电' + (economy ? '　✓' : ''),
        () => {
          applyQuality(false);
          closePanels();
          tell('已切换至流畅省电');
        },
      ],
      [
        '高清魔法光影' + (!economy ? '　✓' : ''),
        () => {
          applyQuality(true);
          closePanels();
          tell('已切换至高清画质');
        },
      ],
    ],
    gpu ? 'WebGL 2 · ' + (bloom ? 'HDR' : 'SDR') : 'Canvas · 兼容模式',
  );
}
function districtChart() {
  const g = compass;
  g.clearRect(0, 0, 420, 420);
  g.drawImage(sheet.canvas, 0, 0);
  g.save();
  g.translate(210, 210);
  g.beginPath();
  g.arc(0, 0, 162, 0, tau);
  g.clip();
  g.fillStyle = g.createPattern(parchment.image, 'repeat');
  g.fillRect(-170, -170, 340, 340);
  g.scale(4, 4);
  g.translate(0, 11);
  g.lineWidth = 0.6;
  g.strokeStyle = '#78512c';
  g.fillStyle = '#b99a6c';
  if (area === 1) {
    g.fillStyle = '#75979a';
    g.fillRect(-42, -54, 14, 92);
    g.fillStyle = '#b9875a';
    for (let s of [-1, 1]) {
      g.fillRect(s * 12 - 9, -1, 18, 2);
      g.strokeRect(s * 12 - 9, -1, 18, 2);
    }
    g.fillStyle = '#852d29';
    g.fillRect(0.2, -48, 4.4, 37);
    g.fillRect(6, 1, 4, 9);
    g.fillRect(-7, 5, 1.5, 1.5);
  } else {
    for (let s of [-1, 1])
      for (let j = 0; j < 4; j++) {
        g.fillRect(11 * s - 5, -3 - 9 * j, 10, 8);
        g.strokeRect(11 * s - 5, -3 - 9 * j, 10, 8);
      }
    g.fillRect(-13, -38, 26, 8);
    g.strokeRect(-13, -38, 26, 8);
    if (!gateway) g.fillRect(-10, 7, 20, 2);
  }
  let p = mode ? camera.position : orbit.target;
  g.translate(p.x, p.z);
  let dir = camera.getWorldDirection(V());
  g.rotate(Math.atan2(dir.x, -dir.z));
  g.fillStyle = '#2bbdca';
  g.strokeStyle = '#172935';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, -5);
  g.lineTo(3, 4);
  g.lineTo(0, 2);
  g.lineTo(-3, 4);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}
$('jump').onclick = jumpNow;
$('touchAction').onclick = useAction;
$('profile').onclick = profilePanel;
$('way').onclick = travelPanel;
$('edition').onclick = showFiles;
$('gazette').onclick = paperPanel;
$('fidelity').onclick = qualityPanel;
for (let b of $$('[data-hold]')) {
  let release = () => keys.delete(b.dataset.hold);
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    keys.add(b.dataset.hold);
  };
  b.onlostpointercapture = release;
  b.onpointercancel = release;
  b.onpointerup = release;
}
document.addEventListener('contextmenu', (e) => {
  if (!e.target.matches('input,textarea')) e.preventDefault();
});
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
window.addEventListener('blur', clearInputs);
window.addEventListener('pagehide', saveState);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearInputs();
    saveState();
    ac?.suspend();
  } else if (enabled) ac?.resume();
});
function supportPWA() {
  if (location.hostname==='appassets.androidplatform.net'||location.hostname==='127.0.0.1'||location.hostname==='localhost')return;
  if (!/^https?:$/.test(location.protocol) || window.Capacitor?.isNativePlatform?.()) return;
  if (!window.isSecureContext) return;
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = './manifest.json';
  document.head.append(link);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
}
badgeUI();
drawChart();
applyQuality(files.hd);
setWeather(0, false);
travel(0, 0, true);
pickLine(currentLine);
orbit.enabled = false;
supportPWA();
