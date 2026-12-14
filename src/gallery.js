// 与场景共用角色几何、材质和渲染上下文。独立布光，查看时暂停地图。
const roster = [
  ['heiress', '薇蕾塔·马尔福', '银杉庄园 · 家族继承人'],
  ['guide', '米拉·温特', '国王十字车站 · 新生接引员'],
  ['elf', '提尔', '银杉庄园 · 随行精灵'],
  ['scribe', '艾松', '大礼堂 · 校史社记录员'],
  ['porter', '特快乘务员', '九又四分之三站台 · 验票员'],
  ['keeper', '林地管理员', '禁林边缘 · 南瓜园看守'],
  ['student', '学院巫师', '通用学员 · 学院长袍'],
];
const showroom = new T.Scene(),
  portraitEye = new T.PerspectiveCamera(36, 1, 0.03, 20);
const keyLamp = new T.DirectionalLight(0xffeaca, 2.36),
  rimLamp = new T.DirectionalLight(0x8adfff, 2.4);
keyLamp.position.set(-4, 6, 4);
rimLamp.position.set(3, 4, -4);
showroom.add(keyLamp, rimLamp, new T.HemisphereLight(0xfffff9, 0xffb293, 1.61));
showroom.background = C(0x132c3a);
let galleryOpen = false,
  faceView = false,
  subject,
  roleIndex = 0,
  spinDrag = null,
  lastPortrait = -999;
function pickRole(i) {
  roleIndex = (i + roster.length) % roster.length;
  if (subject) showroom.remove(subject);
  const [role, name, title] = roster[roleIndex];
  subject = makeWizard(role, role === 'student' ? C(robeColors[person.house]).getHex() : 0x327378);
  subject.scale.setScalar(1);
  subject.rotation.y = 0.16;
  showroom.add(subject);
  $('castName').textContent = name;
  $('castTitle').textContent = title;
  $('castPage').textContent = '0' + (roleIndex + 1) + '  /  07';
  lastPortrait = -999;
}
function openGallery() {
  clearInputs();
  closePanels();
  if (pointer.isLocked) pointer.unlock();
  orbit.enabled = false;
  galleryOpen = true;
  document.body.classList.add('viewing');
  pickRole(roleIndex);
}
function shutGallery() {
  galleryOpen = false;
  spinDrag = null;
  document.body.classList.remove('viewing');
  orbit.enabled = !editingFile && !mode && !trip;
  needsFrame = true;
}
$('openCast').onclick = openGallery;
$('exitCast').onclick = shutGallery;
$('prevCast').onclick = () => pickRole(roleIndex - 1);
$('nextCast').onclick = () => pickRole(roleIndex + 1);
$('waveCast').onclick = () => gesture(subject, roleIndex === 0 ? 'bow' : 'wave', performance.now() / 1000);
$('zoomCast').onclick = () => {
  faceView = !faceView;
  $('zoomCast').textContent = faceView ? '看全身' : '看近景';
};
$('gallery').onpointerdown = (e) => {
  if (e.target.closest('button')) return;
  spinDrag = { id: e.pointerId, x: e.clientX, y: subject.rotation.y };
  $('gallery').setPointerCapture(e.pointerId);
};
$('gallery').onpointermove = (e) => {
  if (spinDrag?.id === e.pointerId) subject.rotation.y = spinDrag.y + (e.clientX - spinDrag.x) * 0.014;
};
$('gallery').onlostpointercapture = () => (spinDrag = null);
function renderGallery(stamp) {
  if (stamp - lastPortrait < (gpu ? 31 : 59)) return;
  lastPortrait = stamp;
  const t = stamp / 1000,
    a = W / H,
    landscape = a > 1.4;
  const y = faceView ? 1.71 : 1.26;
  portraitEye.aspect = a;
  const z = faceView ? max(2.18, 1.59 / a) : max(landscape ? 4.92 : 5.68, 2.42 / a);
  portraitEye.position.set(0, y + 0.12, z);
  portraitEye.lookAt(V(0, y, 0));
  portraitEye.updateProjectionMatrix();
  pose(subject, t);
  if (gpu) {
    renderer.render(showroom, portraitEye);
    return;
  }
  const old = camera;
  try {
    camera = portraitEye;
    camera.updateMatrixWorld();
    showroom.updateMatrixWorld();
    focal = H * 0.5 * camera.projectionMatrix.elements[5];
    pixels.fill(0xff3a2c13);
    depth.fill(0);
    viewLight.copy(keyLamp.position).normalize();
    for (const m of subject.rig.parts) softBatch(m);
    ctx.putImageData(frame, 0, 0);
  } finally {
    camera = old;
  }
}
window.owlBack = () => {
  if (galleryOpen) {
    shutGallery();
    return true;
  }
  if (document.querySelector('.panel.open')) {
    closePanels();
    return true;
  }
  if (editingFile && onForm) {
    pickLine(activeSlot);
    return true;
  }
  if (editingFile && hasEntered) {
    stopEditing();
    return true;
  }
  if (!editingFile) {
    showFiles();
    return true;
  }
  return false;
};
