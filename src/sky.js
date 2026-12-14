// 柱面天幕的基础色、云层、极光与月面。方位角 0 朝世界 -Z。
const noiseData = Float32Array.from({ length: 65536 }, rnd);
function noise(x, y) {
  let i = floor(x),
    j = floor(y),
    a = smooth(x - i),
    b = smooth(y - j);
  i = (i + j * 256) & 65535;
  return mix(
    mix(noiseData[i], noiseData[(i + 1) & 65535], a),
    mix(noiseData[(i + 256) & 65535], noiseData[(i + 257) & 65535], a),
    b,
  );
}
function fb(x, y) {
  return (
    noise(x, y) * 0.47 +
    noise(x * 2.13, y * 2.13) * 0.26 +
    noise(x * 4.31, y * 4.31) * 0.155 +
    noise(x * 9, y * 9) * 0.075 +
    noise(x * 18, y * 18) * 0.04
  );
}
const portraitSky = camera.aspect < 0.95;
const skies = [],
  skyScale = !gpu || coarse || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 6144 ? 0.375 : 0.75,
  skyW = 6144 * skyScale,
  skyH = 1024 * skyScale,
  rad = skyW / tau;
function halo(g, x, y, r, c, alpha = 1) {
  let h = g.createRadialGradient(x, y, 0, x, y, r);
  h.addColorStop(0, c);
  h.addColorStop(0.26, c + '72');
  h.addColorStop(1, c + '00');
  g.globalAlpha = alpha;
  g.fillStyle = h;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
  g.globalAlpha = 1;
}
function skyMap(w) {
  if (skies[w]) return skies[w];
  const old = seed;
  seed = 71018;
  const g = canvas(skyW, skyH),
    s = rad * 0.75;
  let image = g.createImageData(skyW, skyH),
    arr = image.data;
  const day = w === 1,
    storm = w === 2,
    horizon = day ? [255, 164, 85] : storm ? [90, 107, 142] : [89, 150, 196],
    night = day ? [42, 45, 93] : storm ? [9, 14, 31] : [4, 9, 34];
  for (let x = 0; x < skyW; x++) {
    let a = (x - skyW * 0.5) / rad;
    let q = sin(a * 7 + 0.6) + 0.5 * sin(a * 13) + noise(a * 9, 50);
    let edge = 0.185 + 0.053 * q + 0.07 * cos(4 * a + 2.5),
      glint =
        (noise(x * 0.13, 7) * 0.21 + noise(x * 0.037, 9) * 0.24 + 0.55) * (0.65 + 0.35 * cos(9 * a + 0.4));
    for (let y = 0; y < skyH; y += 2) {
      let b = (s - y) / rad,
        t = Math.exp(-max(0, b) * (day ? 4 : 7.9));
      let cloud = fb(x * 0.0033 + 12, y * 0.013 + 2 * noise(x * 0.004, y * 0.005)),
        haze = clamp((cloud - (storm ? 0.32 : 0.47)) * 3) * clamp(1.1 - abs(b - 0.045) * (storm ? 1 : 4.7));
      let v = b - edge,
        light = !w && v > -0.04 ? glint * Math.exp(-max(0, v) * 12) * smooth(clamp((v + 0.04) * 22)) : 0;
      let f = !w
        ? pow(clamp(1 - abs(b - 0.29 - 0.17 * sin(a * 3 + 2.8)) * 4), 3) * cloud * noise(x * 0.016, y * 0.021)
        : 0;
      let tint = day ? 1 - abs(a) * 0.4 : 0,
        h = (storm ? -32 : day ? 44 : 15) * haze;
      let red = mix(night[0], horizon[0], t) + h + light * 7 + f * 60 + (day ? 50 * clamp(tint) * cloud : 0);
      let green = mix(night[1], horizon[1], t) + h + light * 144 + f * 44 + (day ? 22 * cloud : 0);
      let blue =
        mix(night[2], horizon[2], t) +
        1.7 * h +
        light * 115 +
        f * 91 +
        (day ? 43 * (1 - t) : 0) +
        (storm ? 32 * cloud : 16 * noise(x * 0.003, y * 0.005));
      if (storm) {
        red += cloud * 27;
        green += cloud * 31;
        blue += cloud * 23;
      }
      let j = (y * skyW + x) * 4;
      for (let k = 0; k < 2; k++, j += skyW * 4) {
        let n = range(-1.6, 1.6);
        arr[j] = red + n;
        arr[j + 1] = green + n;
        arr[j + 2] = blue + n;
        arr[j + 3] = 255;
      }
    }
  }
  g.putImageData(image, 0, 0);
  if (!storm) {
    g.globalCompositeOperation = 'lighter';
    if (!day)
      for (let i = 0; i < 13500 * skyScale * skyScale; i++) {
        let x = rnd() * skyW,
          y = rnd() * s,
          r = 0.25 + pow(rnd(), 5) * 1.1;
        if (r > 1) halo(g, x, y, 6, '#81c5ff', 0.42);
        g.fillStyle = 'rgba(230,244,255,' + range(0.28, 1) + ')';
        g.beginPath();
        g.arc(x, y, r, 0, tau);
        g.fill();
        if (r > 1.31) {
          g.fillRect(x - 0.4, y - 5, 0.8, 10);
          g.fillRect(x - 3, y - 0.4, 6, 0.8);
        }
      }
    const mx = skyW * 0.5 - skyScale * (portraitSky ? 219 : 12),
      my = s - skyScale * (portraitSky ? (day ? 193 : 268) : day ? 71 : 126),
      mr = Math.round(skyScale * (portraitSky ? 53 : day ? 40 : 39));
    for (let a of [5.5, 2.6, 1.35]) halo(g, mx, my, mr * a, day ? '#ff9031' : '#82cbff', a > 2 ? 0.42 : 0.7);
    g.globalCompositeOperation = 'source-over';
    g.save();
    g.beginPath();
    g.arc(mx, my, mr, 0, tau);
    g.clip();
    g.fillStyle = day ? '#fff6c0' : '#efffff';
    g.fill();
    if (!day)
      for (let y = -mr; y < mr; y++)
        for (let x = -mr; x < mr; x++) {
          let f = fb(x * 0.11, y * 0.11),
            j = clamp((f - 0.42) * 1.4) * 0.7;
          g.fillStyle = 'rgba(102,154,199,' + j + ')';
          g.fillRect(mx + x, my + y, 1, 1);
        }
    g.restore();
  }
  seed = old;
  const m = new T.CanvasTexture(g.canvas);
  m.colorSpace = T.SRGBColorSpace;
  m.wrapS = T.RepeatWrapping;
  m.generateMipmaps = false;
  m.minFilter = T.LinearFilter;
  return (skies[w] = m);
}
const clockU = { value: 0 },
  weatherU = { value: 0 },
  boltU = { value: 0 };
const skyMat = new T.ShaderMaterial({
  uniforms: { env: { value: skyMap(0) }, t: clockU, w: weatherU, flash: boltU },
  side: T.BackSide,
  depthWrite: false,
  vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 dir;uniform sampler2D env;uniform float t,w,flash;
 void main(){
 vec3 d=normalize(dir);float a=atan(d.x,-d.z),h=asin(d.y);
 float ripple=.002*sin(28.*a+t*.42)+.003*cos(a*18.-t*.3);
 vec2 uv=vec2(.5+a/6.2831853,1.-(.75-h)/1.04719755);
 uv.y+=ripple*smoothstep(.135,.28,h);
 vec3 c=texture2D(env,uv).rgb;
 if(w<.5){c+=vec3(.002,.031,.026)*(.6+.4*sin(a*120.+t*.72))*exp(-abs(h-.24-.06*sin(a*9.+t*.2))*14.);
 c+=step(.66,c.b)*.075*sin(2100.*a+t*2.)*smoothstep(.18,.27,h);}
 if(w>1.5)c+=flash*(.5+.45*sin(7.*a))*vec3(.45,.61,1.);
 gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
});
let sky = new T.Mesh(new T.SphereGeometry(800, 40, 24), skyMat);
sky.renderOrder = -100;
scene.add(sky);
