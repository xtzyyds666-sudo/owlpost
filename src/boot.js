// 入口及矢量图标。所有游戏资源在本地生成，CDN 不可用时使用文末的同版模块。
const $ = (id) => document.getElementById(id),
  $$ = (s) => [...document.querySelectorAll(s)];
function errorMessage(msg) {
  $('loading').textContent = '打开场景失败，请使用新版浏览器。' + String(msg).slice(0, 160);
  $('load').style.display = 'grid';
}
window.addEventListener('error', (e) => errorMessage(e.message));
const paths = {
  ticket:
    'M4 10h32v6a4 4 0 0 0 0 8v6H4v-6a4 4 0 0 0 0-8ZM26 10v4m0 4v4m0 4v4M15 13l1.8 5.1 5.2 1-4 3 .9 5-4-3-4.4 3 1.4-5-4-3 5.2-1Z',
  snake:
    'M8 31q-3-7 9-8t10-7q-1-4-7-3l-5 3-5-1 1-5 6-5q10-3 16 5c9 21-27 12-19 21 3 4 10-2 18 3m-20-22h.5M5 14l4 2-4 2',
  quality: 'M5 10h30M5 20h30M5 30h30M12 6v8m15 2v8m-8 2v8',
  press: 'M6 6h24v26H8q-3 0-3-4Zm24 8h5v14q0 4-5 4M10 12h15M10 17h7v8h-7zm11 0h5m-5 5h5M10 29h15',
  fast: 'M3 11h10M3 20h7m-7 9h10M14 12l8 8-8 8m9-16 9 8-9 8',
  up: 'M20 34V6M9 17 20 6l11 11',
  down: 'M20 6v28M9 23l11 11 11-11',
  hand: 'M5 22q-2-5 3-4l6 6V7q2-5 5 0v12-6q2-4 5 0v7-4q3-4 5 1v4q3-4 5 1v6l-5 8H15Z',

  crest: [
    'M32 2l2.2 8 6 2-6 2-2.2 8-2-8-6-2 6-2ZM8 20l9-4 5 3m20 0 5-3 9 4M3 14l4 9v20q6 14 25 23 19-9 25-23V23l4-9-13 10-6-3M16 24l-7-4M13 45h38M18 44V31l-2 1 5-12 5 12-2-1v12m16 0V31l-2 1 5-12 5 12-2-1v13M27 43V29l5-9 5 9v14m-8 1v-7q3-6 6 0v7M13 43V33l-2 1 3-8 2 6m36 11V33l1 1-3-8-2 6M16 49l16 11 16-11M21 35v3m22-3v3M32 28v3M7 43l-5-6m55 6 5-6M4 47l8 6m48-6-8 6M26 50h12l-6 5Z',
    '0 0 64 70',
  ],
  orbit:
    'M20 6a14 14 0 1 1-1 0M7 20h26M20 6c-10 6-10 23 0 28 10-5 10-22 0-28M8 14q10 4 24 0M8 26q10-4 24 0M32 11q12-2-3 10T4 30q-3-1 2-6',
  broom:
    'M19 22 34 5q3-2 2 1L21 24m-4-3 5 5-3 3-6-6 3-3 1 1M14 24q-2 3-11 6 5 6 14 6l2-8m-3-1-8 5m9-3-4 5M9 4v8m-4-4h8m9 1v5m-2-2h4',
  walk: 'M12 24C8 24 4 22 5 16s4-9 8-7 3 8 2 10zm-1 3 4 1-1 6q-2 4-6 1l-1-2 1-6ZM26 18c-4-7-3-14 0-15s8 1 9 8-2 8-8 8zm1 5 6-1 1 6q-1 5-6 3l-2-5z',
  moon: 'M26 5A15 15 0 1 0 35 25 13 13 0 0 1 26 5ZM12 6v8M8 10h8m14-1 1.5 5 4.5 1.5-4.5 1.5-1.5 5-1.5-5-5-1.5 5-1.5Z',
  dusk: 'M3 25h34M7 30h26m-20 5h14M11 25a9 9 0 1 1 18 0M20 6v5M6 11l4 4m24-4-4 4M3 19l4 1m30-1-4 1',
  storm: 'M13 26H9a6 6 0 0 1 0-12A10 10 0 0 1 28 12a7 7 0 1 1 3 14h-5M21 16l-8 12h6l-2 9 10-14h-7l3-7',
  mute: 'M5 15h7l10-8v26l-10-8H5zm23 1 8 8m-8 0 8-8',
  audio: 'M5 15h7l10-8v26l-10-8H5zm23-2q6 7 0 14m4-19q10 12 0 24',
  help: 'M20 5a15 15 0 1 1-.1 0M14 15q2-7 9-4c6 4-3 9-3 11v1m0 5v1',
  wing: [
    'M24 16a8 8 0 1 0 16 0 8 8 0 1 0-16 0M27 18q4-9 10-5m-9 6q4-3 8-3M24 14Q21 7 2 3q2 6 17 10L6 10q3 4 14 6l-9-1q3 4 13 3m16-4Q43 7 62 3q-2 6-17 10l13-3q-3 4-14 6l9-1q-3 4-13 3',
    '0 0 64 28',
  ],
  lumos:
    'M6 34l14-17 2 2L8 36ZM25 3l1.7 8L34 13l-7.3 2L25 23l-2-8-7-2 7-2ZM9 10v9m-4-5h8m15 14v8m-4-4h8m2-11 2 2M13 5l3 3m-2 18-4-1m9 4-1 4',
  feather: 'M5 36Q14 22 30 9M11 28Q6 10 35 3l-2 11-7 3h6l-4 7-9 2 6 2Q20 32 11 28ZM16 22l1-8m3 6 7-1',
  stag: 'M16 18Q6 18 4 6m10 10Q9 11 12 3M9 14l-7-2m10-2 4-4m8 12Q34 18 36 6m-10 10q5-5 2-13m3 11 7-2m-10-2-4-4M13 23l-6-3 3 6 4 1 4 9h4l4-9 4-1 3-6-6 3-4-6h-6ZM16 26l2 2m6-2-2 2m-4 5h4M20 5v7m-3-3h6',
  map: 'M3 9l11-5 12 5 11-5v27l-11 5-12-5-11 5ZM14 4v27m12-22v27M7 22l4-5m7 0q2 0 4 6m8 0 4-8',
  mouse: 'M20 3c-8 0-11 6-11 12v9a11 11 0 1 0 22 0v-9c0-6-3-12-11-12ZM20 9v8',
  zoom: 'M17 5a12 12 0 1 0 .1 0M26 26l10 10M11 17h12m-6-6v12',
  filigree: [
    'M2 16h10l7-5 5 5-5 5-7-5m54 0H56l-7-5-5 5 5 5 7-5M34 1l3 11 9 4-9 4-3 11-3-11-9-4 9-4ZM34 11l3 5-3 5-3-5Z',
    '0 0 68 32',
  ],
  hut: 'M4 21 20 6l16 15M8 18v16h24V18M16 34V22h8v12m2-22V5h5v12',
  woods: 'M20 2 9 17h5L6 27h5l-6 6h30l-6-6h5l-8-10h5ZM20 33v5',
  pitch: 'M7 17a4 4 0 1 0 .1 0M20 6a5 5 0 1 0 .1 0M33 17a4 4 0 1 0 .1 0M7 25v10m13-19v19m13-10v10',
  lake: 'M3 26q4 4 8 0t9 0 9 0 8 0M3 33q4 4 8 0t9 0 9 0 8 0M9 20h22L21 5v15M7 20l10-9v9',
  stairs: 'M3 33h8v-8h8v-8h8V9h9M3 12h10l-3-4m3 4-3 4M6 37h30V14',
};
function ico(key) {
  let p = paths[key];
  if (!Array.isArray(p)) p = [p, '0 0 40 40'];
  return '<svg aria-hidden="true" viewBox="' + p[1] + '"><path d="' + p[0] + '"/></svg>';
}
$$('[data-ico]').forEach((i) => (i.outerHTML = ico(i.dataset.ico)));
$('modes').innerHTML = ['全景', '飞行', '步行']
  .map(
    (s, i) =>
      '<button aria-label="' +
      s +
      '">' +
      ico(['orbit', 'broom', 'walk'][i]) +
      s +
      '<kbd>' +
      (i + 1) +
      '</kbd></button>',
  )
  .join('');
$('weather').innerHTML = ['星夜极光', '黄昏暮色', '雷雨魔法夜']
  .map(
    (s, i) =>
      '<button title="' + s + '" aria-label="' + s + '">' + ico(['moon', 'dusk', 'storm'][i]) + '</button>',
  )
  .join('');
const spellNames = ['荧光闪烁', '悬浮咒', '呼神护卫'];
$('spells').innerHTML = spellNames
  .map(
    (n, i) =>
      '<button class="spell" style="--jewel:' +
      ['#34769b', '#694798', '#238d86'][i] +
      ';--light:' +
      ['#c6f9ff', '#f5d6ff', '#b1fff8'][i] +
      '"><span class="orb">' +
      ico(['lumos', 'feather', 'stag'][i]) +
      '<kbd>' +
      'QER'[i] +
      '</kbd></span>' +
      n +
      '</button>',
  )
  .join('');
async function getEngine() {
  if (
    location.search.includes('engine=cdn') &&
    /^https?:$/.test(location.protocol) &&
    !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) &&
    navigator.onLine
  ) {
    try {
      const modules = await Promise.race([
        Promise.all([
          import('three'),
          import('three/addons/controls/OrbitControls.js'),
          import('three/addons/controls/PointerLockControls.js'),
          import('three/addons/postprocessing/EffectComposer.js'),
          import('three/addons/postprocessing/RenderPass.js'),
          import('three/addons/postprocessing/UnrealBloomPass.js'),
          import('three/addons/postprocessing/OutputPass.js'),
        ]),
        new Promise((_, reject) => setTimeout(reject, 2800)),
      ]);
      return Object.assign({ THREE: modules[0] }, ...modules.slice(1));
    } catch {}
  }
  const url = URL.createObjectURL(new Blob([$('three-local').textContent], { type: 'text/javascript' }));
  try {
    return await import(url);
  } catch {
    // 部分本地文件查看器限制 blob 模块，仍可从同一份内嵌源码导入。
    return await import('data:text/javascript;charset=utf-8,' + encodeURIComponent($('three-local').textContent));
  } finally {
    URL.revokeObjectURL(url);
  }
}
const {
  THREE: T,
  OrbitControls,
  PointerLockControls,
  EffectComposer,
  RenderPass,
  UnrealBloomPass,
  OutputPass,
} = await getEngine().catch((e) => {
  errorMessage(e);
  throw e;
});
const V = (...a) => new T.Vector3(...a),
  C = (c) => new T.Color(c),
  tau = 2 * Math.PI,
  { sin, cos, pow, abs, hypot, max, min, floor, sqrt } = Math;
const clamp = (n, a = 0, b = 1) => max(a, min(b, n)),
  mix = (a, b, t) => a + (b - a) * t,
  smooth = (t) => t * t * (3 - 2 * t);
let seed = 67137;
function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function range(a, b) {
  return mix(a, b, rnd());
}
function canvas(w, h = w) {
  let c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d', { willReadFrequently: true });
}
const view = $('world'),
  gl = view.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }),
  coarse = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
let gpu = !!gl,
  weather = 0,
  mode = 0,
  time = 0,
  dt = 0,
  flash = 0,
  lumos = false,
  moving = 0,
  loc = 0,
  trip = null,
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(44, innerWidth / innerHeight, 0.08, 1100);
camera.rotation.order = 'YXZ';
scene.add(camera);
let timers = {};
function tell(msg, len = 2200) {
  $('message').textContent = msg;
  $('message').classList.add('show');
  clearTimeout(timers.msg);
  timers.msg = setTimeout(() => $('message').classList.remove('show'), len);
}
function orbitScale() {
  return clamp(0.78 / camera.aspect, 1, 1.58);
}
function viewFov() {
  return mode
    ? 66 + clamp((0.91 - camera.aspect) * 2.3) * 16
    : (Math.atan(0.404 * orbitScale()) * 360) / Math.PI;
}
const home = () => {
  let zoom = clamp(0.79 / (camera.aspect * orbitScale()), 1, 1.98);
  return V(68, 49, 171)
    .sub(V(-4, 34, 5))
    .multiplyScalar(zoom)
    .add(V(-4, 34, 5));
};
const temps = [
  { sky: 0xbedaff, earth: 0x7f83ac, sun: 0xc2dcff, fog: 0x6187b9, dir: [0.81, 0.61, -0.39], power: 2.05 },
  { sky: 0xffe4cc, earth: 0xb8867e, sun: 0xffad5d, fog: 0xef996e, dir: [0.75, 0.27, -0.58], power: 3.25 },
  { sky: 0x8099c1, earth: 0x695a82, sun: 0xadbfff, fog: 0x283d57, dir: [0.5, 0.82, -0.6], power: 1.1 },
];
const hemi = new T.HemisphereLight(0xffffff, 0x808080, 1.49),
  sun = new T.DirectionalLight(),
  wandLight = new T.PointLight(0xabeaff, 0, 19, 1.5),
  charmLight = new T.PointLight(0xbaffff, 0, 35, 1.4);
scene.add(hemi, sun, wandLight, charmLight);
scene.fog = new T.FogExp2(temps[0].fog, 0.00255);
