// WebGL2 路径。镜像机位与水面斜裁剪，使山体不会从水下遮住倒影。
let renderer,
  composer,
  bloom,
  mirrorRT,
  mirrorCam = new T.PerspectiveCamera(),
  mirrorVP = new T.Matrix4(),
  lastReflection = -10;
let W = 0,
  H = 0,
  quality = 1,
  water;
let handGroup = groupAt(0, 0, 0),
  broomGroup = groupAt(0, 0, 0);
inside(handGroup, () => {
  let start = V(0.367, -0.34, -0.507),
    tip = V(0.22, -0.14, -0.63);
  rod(start, tip, 0.015, 0x95552e, plain, 0.005);
  for (let j = 1; j < 4; j++)
    rod(start.clone().lerp(tip, j * 0.1), start.clone().lerp(tip, j * 0.1 + 0.025), 0.017, gold, banner);
  sphere(tip.x, tip.y, tip.z, 0.008, 0xbdefff, lit);
});
inside(broomGroup, () => {
  rod(V(0, -0.36, -0.36), V(0, -0.29, -1.42), 0.035, 0x915331, plain, 0.027);
  for (let i = 0; i < 4; i++) {
    let z = -0.76 - 0.146 * i;
    rod(
      V(0, -0.36 + (-z - 0.36) * 0.066, z),
      V(0, -0.36 + (-z - 0.36) * 0.066, z - 0.036),
      0.037,
      gold,
      banner,
    );
  }
});
flush();
camera.add(handGroup, broomGroup);
if (gpu) {
  renderer = new T.WebGLRenderer({ canvas: view, context: gl, antialias: false });
  renderer.setClearColor(0x16294a);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(coarse ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -112, right: 112, bottom: -108, top: 108, near: 0.2, far: 450 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00024;
  sun.shadow.normalBias = 0.09;
  mirrorRT = new T.WebGLRenderTarget(800, 450);
  let waterMat = new T.ShaderMaterial({
    uniforms: {
      reflection: { value: mirrorRT.texture },
      mirrorVP: { value: mirrorVP },
      t: clockU,
      w: weatherU,
      flash: boltU,
    },
    vertexShader: `varying vec3 world; varying vec4 ref; uniform mat4 mirrorVP;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;ref=mirrorVP*vec4(world,1.);gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader: `varying vec3 world; varying vec4 ref;uniform sampler2D reflection;uniform float t,w,flash;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 p=world.xz; vec3 eye=normalize(cameraPosition-world);
 float a=noise(p*vec2(.34,1.4)+t*.5)+.5*noise(p*vec2(1.63,4.7)-t*.79)-.75;
 float b=noise(p*vec2(.28,2.2)-t*.4)+.45*noise(p*vec2(.59,5.)+t*.78)-.725;
 vec2 s=vec2(a,b)*(w>1.5?1.8:1.);
 vec3 normal=normalize(vec3(s.x*.175,1.,s.y*.132));
 float fresnel=.22+.76*pow(1.-clamp(dot(eye,normal),0.,1.),2.7);
 vec2 uv=.5+ref.xy/ref.w*.5;
 vec3 refl=texture2D(reflection,clamp(uv+s*vec2(.014,.039),.002,.998)).rgb;
 vec3 base=w==1.?vec3(.093,.047,.065):vec3(.003,.027,.054);
 vec3 col=mix(base,refl*vec3(.8,.92,1.),fresnel);
 vec3 moon=normalize(vec3(${portraitSky ? '-0.228,w==1.?0.2:0.28' : '-0.012,w==1.?0.072:0.13'},-1.));
 float shine=pow(max(dot(normalize(reflect(-eye,normal)),moon),0.),440.);
 col+=(w==1.?vec3(1.,.38,.09):vec3(.4,.68,.94))*shine*(w>1.5?.06:1.4);
 col+=vec3(.025,.041,.059)*pow(max(0.,a+b),2.)+vec3(.055,.095,.16)*flash;
 if(length(p-vec2(43.,66.))<16.){
  for(int i=0;i<8;i++){
   float j=float(i);vec2 q=vec2(43.+sin(j*7.+t*.49)*6.,66.+3.*cos(j*13.+t*.36)+j*.54);
   float dist=length(p-q+s*.25);col+=vec3(.01,.8,.94)*(.026/(.038+dist*dist))*(.75+.25*sin(j+t));
  }
 }
 gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  water = new T.Mesh(new T.PlaneGeometry(1150, 1150), waterMat);
  water.rotation.x = -Math.PI / 2;
  scene.add(water);
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    samples: coarse ? 0 : 2,
  });
  composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  if (hdr) {
    bloom = new UnrealBloomPass(new T.Vector2(800, 450), 0.45, 0.39, 0.82);
    composer.addPass(bloom);
  }
  composer.addPass(new OutputPass());
}
function reflectLake() {
  const p = camera.position,
    mc = mirrorCam,
    dir = camera.getWorldDirection(V());
  mc.position.set(p.x, -p.y, p.z);
  dir.y *= -1;
  mc.up.set(0, 1, 0);
  mc.lookAt(dir.add(mc.position));
  mc.updateMatrixWorld();
  mc.projectionMatrix.copy(camera.projectionMatrix);
  mirrorVP.multiplyMatrices(mc.projectionMatrix, mc.matrixWorldInverse);
  let pl = new T.Plane(V(0, 1, 0), 0).applyMatrix4(mc.matrixWorldInverse);
  let cp = new T.Vector4(...pl.normal.toArray(), pl.constant),
    m = mc.projectionMatrix.elements;
  let q = new T.Vector4(Math.sign(cp.x) / m[0], Math.sign(cp.y) / m[5], -1, (1 + m[10]) / m[14]);
  cp.multiplyScalar(2 / cp.dot(q));
  m[2] = cp.x;
  m[6] = cp.y;
  m[10] = cp.z + 1;
  m[14] = cp.w;
  water.visible = false;
  sky.position.copy(mc.position);
  rush.visible = rainLines.visible = false;
  renderer.setRenderTarget(mirrorRT);
  renderer.render(scene, mc);
  renderer.setRenderTarget(null);
  rush.visible = mode === 1 && moving > 0.12;
  rainLines.visible = weather === 2 && !indoors();
  water.visible = true;
  lastReflection = time;
}
const hiddenOutside=[];
function graphics() {
  if (bloom) {
    let interior = indoors();
    bloom.strength = interior ? 0.28 : mode ? 0.38 : 0.46;
    bloom.threshold = interior ? 1.04 : 0.82;
    renderer.toneMappingExposure = interior ? 0.88 : 1.03;
  }
  if (area !== 2 && time - lastReflection > (economy ? 0.64 : mode || coarse ? 0.11 : 0.065) && !indoors())
    reflectLake();
  sky.position.copy(camera.position);
  clockU.value = time;
  sparkMat.uniforms.scale.value = H * 0.5 * camera.projectionMatrix.elements[5];
  const insideHall=indoors() && camera.position.x>10.5 && camera.position.z<22.4 && camera.getWorldDirection(look).z<-.82;
  if(insideHall){
    hiddenOutside.length=0;
    for(const o of campus.children)if(o.visible&&o!==hall&&o!==badges[0]&&!o.rig&&!o.isLight){
      o.visible=false;hiddenOutside.push(o)
    }
  }
  if(economy)renderer.render(scene,camera);else composer.render();
  if(insideHall)for(const o of hiddenOutside)o.visible=true;
}
function indoors() {
  if (area) return false;
  let { x, y, z } = camera.position;
  return (
    (x > 10.5 && x < 27.5 && z > -13 && z < 23 && y < 39) || (x > -13 && x < 5 && z < 4 && z > -14 && y < 60)
  );
}
function setWeather(i, notify = true) {
  weather = i;
  let preset = temps[i];
  weatherU.value = i;
  skyMat.uniforms.env.value = skyMap(i);
  flash = 0;
  nextBolt = time + 1.45;
  sun.color.setHex(preset.sun);
  sun.position
    .set(...preset.dir)
    .normalize()
    .multiplyScalar(192);
  sun.intensity = preset.power;
  hemi.color.setHex(preset.sky);
  hemi.groundColor.setHex(preset.earth);
  hemi.intensity = i === 1 ? 1.91 : 1.48;
  scene.fog.color.setHex(preset.fog);
  scene.fog.density = [0.00208, 0.00216, 0.0029][i];
  if (renderer) {
    renderer.shadowMap.needsUpdate = true;
    lastReflection = -1;
  }
  $$('#weather button').forEach((b, j) => b.setAttribute('aria-pressed', i === j));
  if (notify) {
    tell($$('#weather button')[i].title, 1400);
    news('天气预报 · ' + $$('#weather button')[i].title);
  }
}
