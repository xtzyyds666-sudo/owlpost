// 无 WebGL 2 的兼容渲染器。读取同一批 Three.js 实例，进行近面裁剪、深度测试与贴图采样。
let ctx,
  frame,
  pixels,
  depth,
  focal,
  heightWater,
  skyCache,
  skyKey = '',
  softTex = new Map();
function resize() {
  let a = innerWidth / innerHeight;
  camera.aspect = a;
  camera.fov = viewFov();
  camera.updateProjectionMatrix();
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const scale =
    min(
      dpr,
      gpu ? (economy ? 1 : 1.5) : 1.14,
      sqrt(
        (gpu ? (economy ? 640000 : coarse ? 1120000 : 2140000) : economy ? 324000 : 820000) /
          (innerWidth * innerHeight),
      ),
    ) * quality;
  W = Math.round(innerWidth * scale);
  H = Math.round(innerHeight * scale);
  if (gpu) {
    renderer.setSize(W, H, false);
    if (!economy) composer.setSize(W, H);
    mirrorRT.setSize(floor(W * (economy ? 0.27 : 0.53)), floor(H * (economy ? 0.27 : 0.53)));
  } else {
    view.width = W;
    view.height = H;
    ctx = view.getContext('2d', { alpha: false });
    frame = ctx.createImageData(W, H);
    pixels = new Uint32Array(frame.data.buffer);
    depth = new Float32Array(W * H);
    heightWater = new Float32Array(H);
    skyCache = new Uint32Array(W * H);
    skyKey = '';
  }
}
function readTex(map) {
  if (!map) return null;
  let r = softTex.get(map);
  if (!r) {
    let c = map.image;
    r = { a: c.getContext('2d').getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
    softTex.set(map, r);
  }
  return r;
}
function skyCPU() {
  const cam = camera.matrixWorld.elements,
    map = readTex(skies[weather]),
    q = camera.quaternion,
    key = [weather, focal, q.x.toFixed(5), q.y.toFixed(5), q.z.toFixed(5)].join('/');
  if (key !== skyKey) {
    let a = new Uint32Array(map.a.buffer);
    for (let y = 0; y < H; y += 2)
      for (let x = 0; x < W; x++) {
        let i = (x - W / 2) / focal,
          j = (H / 2 - y) / focal;
        let u = cam[0] * i + cam[4] * j - cam[8],
          v = cam[1] * i + cam[5] * j - cam[9],
          w = cam[2] * i + cam[6] * j - cam[10];
        let x0 = floor(rad * Math.atan2(u, -w) + skyW / 2) % skyW,
          y0 = clamp(floor(rad * (0.75 - Math.asin(clamp(v / sqrt(1 + i * i + j * j), -1, 1)))), 0, skyH - 1);
        let pos = y * W + x;
        skyCache[pos] = a[y0 * skyW + x0];
        skyCache[pos + W] = a[min(skyH - 1, y0 + 1) * skyW + x0];
      }
    skyKey = key;
  }
  pixels.set(skyCache);
  for (let y = 0; y < H; y++) {
    let d = max(0, (cam[9] + (cam[5] * (y - H * 0.5)) / focal) / camera.position.y);
    heightWater[y] = d;
    depth.fill(d, y * W, y * W + W);
  }
}
const packRGB = (r, g, b) =>
  (255 << 24) | (min(255, max(0, b)) << 16) | (min(255, max(0, g)) << 8) | min(255, max(0, r));
const vertexBuf = new Float32Array(6 * 200000);
function fillFace(A, B, C, r, g, b, tex) {
  let x0 = A[0],
    y0 = A[1],
    x1 = B[0],
    y1 = B[1],
    x2 = C[0],
    y2 = C[1],
    z0 = A[2],
    z1 = B[2],
    z2 = C[2];
  let xL = max(0, Math.ceil(min(x0, x1, x2))),
    xR = min(W - 1, floor(max(x0, x1, x2))),
    yT = max(0, Math.ceil(min(y0, y1, y2))),
    yB = min(H - 1, floor(max(y0, y1, y2)));
  if (xL > xR || yT > yB) return;
  let area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (abs(area) < 0.12) return;
  let ai = (y2 - y0) / area,
    aj = (x0 - x2) / area,
    bi = (y0 - y1) / area,
    bj = (x1 - x0) / area,
    k = packRGB(r, g, b);
  for (let y = yT; y <= yB; y++) {
    let a = (xL - x0) * ai + (y - y0) * aj,
      beta = (xL - x0) * bi + (y - y0) * bj;
    for (let x = xL, p = y * W + xL; x <= xR; x++, p++, a += ai, beta += bi) {
      if (a < -0.00001 || beta < -0.00001 || a + beta > 1.00001) continue;
      let z = z0 + (z1 - z0) * a + (z2 - z0) * beta;
      if (z <= depth[p]) continue;
      depth[p] = z;
      if (tex) {
        let u = (A[3] + (B[3] - A[3]) * a + (C[3] - A[3]) * beta) / z,
          v = (A[4] + (B[4] - A[4]) * a + (C[4] - A[4]) * beta) / z;
        let l = (floor(clamp(u) * (tex.w - 1)) + tex.w * floor((1 - clamp(v)) * (tex.h - 1))) * 4;
        pixels[p] = packRGB((tex.a[l] * r) / 255, (tex.a[l + 1] * g) / 255, (tex.a[l + 2] * b) / 255);
      } else pixels[p] = k;
    }
  }
}
function clipTri(vs, r, g, b, tex) {
  let out = [];
  for (let i = 0; i < 3; i++) {
    let a = vs[i],
      c = vs[(i + 1) % 3];
    if (a[2] >= 0.09) out.push(a);
    if (a[2] >= 0.09 !== c[2] >= 0.09) {
      let t = (0.09 - a[2]) / (c[2] - a[2]);
      out.push([mix(a[0], c[0], t), mix(a[1], c[1], t), 0.09, mix(a[3], c[3], t), mix(a[4], c[4], t)]);
    }
  }
  let proj = out.map(([x, y, z, u, v]) => [
    W * 0.5 + (focal * x) / z,
    H * 0.5 - (focal * y) / z,
    1 / z,
    u / z,
    v / z,
  ]);
  for (let j = 2; j < proj.length; j++) fillFace(proj[0], proj[j - 1], proj[j], r, g, b, tex);
}
const inst = new T.Matrix4(),
  mv = new T.Matrix4(),
  wm = new T.Matrix4(),
  normalMat = new T.Matrix3(),
  nt = V(),
  matrixP = V(),
  viewLight = V(),
  localColor = C(0xffffff);
const va = new Float64Array(5),
  vb = new Float64Array(5),
  vc = new Float64Array(5);
function vertices(a, j) {
  let i = j * 6;
  a[0] = vertexBuf[i];
  a[1] = vertexBuf[i + 1];
  a[2] = vertexBuf[i + 2];
  a[3] = vertexBuf[i + 3];
  a[4] = vertexBuf[i + 4];
}

function softBatch(mesh) {
  if (!visibleUp(mesh)) return;
  let geo = mesh.geometry,
    mat = mesh.material,
    arr = geo.attributes.position.array,
    norm = geo.attributes.normal.array,
    uv = geo.attributes.uv?.array,
    colors = geo.attributes.color?.array,
    face = geo.index?.array,
    n = arr.length / 3,
    count = face ? face.length : n;
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  let bound = geo.boundingSphere,
    tex = readTex(mat.map),
    em = mat.userData.em || 0,
    fog = temps[weather].fog;
  for (let k = 0; k < (mesh.isInstancedMesh ? mesh.count : 1); k++) {
    if (mesh.isInstancedMesh) {
      mesh.getMatrixAt(k, inst);
      wm.multiplyMatrices(mesh.matrixWorld, inst);
      mesh.getColorAt(k, localColor);
    } else {
      wm.copy(mesh.matrixWorld);
      localColor.setHex(0xffffff);
    }
    mv.multiplyMatrices(camera.matrixWorldInverse, wm);
    matrixP.copy(bound.center).applyMatrix4(mv);
    let R = bound.radius * wm.getMaxScaleOnAxis(),
      dist = -matrixP.z;
    if (
      dist + R < 0.09 ||
      abs(matrixP.x) > (W * 0.5 * dist) / focal + R * 1.86 ||
      abs(matrixP.y) > (H * 0.5 * dist) / focal + R * 1.65 ||
      R * focal < dist * 0.91
    )
      continue;
    let m = mv.elements;
    normalMat.getNormalMatrix(wm);
    for (let i = 0, q = 0; i < arr.length; i += 3, q += 6) {
      let x = arr[i],
        y = arr[i + 1],
        z = arr[i + 2],
        dz = -(x * m[2] + y * m[6] + z * m[10] + m[14]),
        dx = x * m[0] + y * m[4] + z * m[8] + m[12],
        dy = x * m[1] + y * m[5] + z * m[9] + m[13];
      let iz = dz > 0.09 ? 1 / dz : 0;
      vertexBuf[q] = W / 2 + dx * focal * iz;
      vertexBuf[q + 1] = H / 2 - dy * focal * iz;
      vertexBuf[q + 2] = iz;
      vertexBuf[q + 3] = uv ? uv[(i / 3) * 2] * iz : 0;
      vertexBuf[q + 4] = uv ? uv[(i / 3) * 2 + 1] * iz : 0;
      vertexBuf[q + 5] = dz;
    }
    let warm = 0,
      moonlight = 0,
      teal = 0;
    let world = wm.elements,
      wx = world[12],
      wy = world[13],
      wz = world[14];
    if (!em && !colors) {
      if (abs(wx - 19) < 11 && abs(wz - 5) < 21 && wy < 39) warm = 0.18 + 0.32 * clamp((35 - wy) / 10);
      if (abs(wx + 101) < 10 && abs(wz - 1) < 10) warm = 0.69;
      if (abs(wx + 117) < 8 && abs(wz + 46) < 10) teal = 0.74;
      if (lumos) moonlight = clamp(1.4 - dist * 0.11);
      if (wave) moonlight += clamp(2 - (time - wave.start)) * clamp(1.2 - dist * 0.043);
    }
    let colr = sqrt(localColor.r) * 255,
      colg = sqrt(localColor.g) * 255,
      colb = sqrt(localColor.b) * 255;
    if (em) {
      let gain = em >= 2 ? 1.34 : em > 0.9 ? 1.13 : 0.96;
      colr *= gain;
      colg *= gain;
      colb *= gain;
    }
    function raw(i) {
      let j = i * 6,
        d = vertexBuf[j + 5],
        a = i * 3,
        x = arr[a],
        y = arr[a + 1],
        z = arr[a + 2];
      return [
        x * m[0] + y * m[4] + z * m[8] + m[12],
        x * m[1] + y * m[5] + z * m[9] + m[13],
        d,
        uv ? uv[i * 2] : 0,
        uv ? uv[i * 2 + 1] : 0,
      ];
    }
    for (let q = 0; q < count; q += 3) {
      let ia = face ? face[q] : q,
        ib = face ? face[q + 1] : q + 1,
        ic = face ? face[q + 2] : q + 2,
        ta = ia * 6,
        tb = ib * 6,
        tc = ic * 6;
      let da = vertexBuf[ta + 5],
        db = vertexBuf[tb + 5],
        dc = vertexBuf[tc + 5];
      if (da <= 0.09 && db <= 0.09 && dc <= 0.09) continue;
      let clip = min(da, db, dc) <= 0.09;
      if (!clip) {
        let x0 = vertexBuf[ta],
          x1 = vertexBuf[tb],
          x2 = vertexBuf[tc],
          y0 = vertexBuf[ta + 1],
          y1 = vertexBuf[tb + 1],
          y2 = vertexBuf[tc + 1];
        if (max(x0, x1, x2) < 0 || min(x0, x1, x2) >= W || max(y0, y1, y2) < 0 || min(y0, y1, y2) >= H)
          continue;
        if (
          (geo === ball ||
            geo === cube ||
            geo.type === 'CylinderGeometry' ||
            geo === crag ||
            geo === ringG) &&
          (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0) > 0
        )
          continue;
      }
      let d = (da + db + dc) / 3,
        f = 1 - Math.exp(-pow(d * scene.fog.density, 2)),
        r = colr,
        g = colg,
        b = colb;
      if (!em) {
        let t = ia * 3;
        if (mesh.userData.actor) {
          let v=ib*3, w=ic*3;
          nt.set(norm[t]+norm[v]+norm[w],norm[t+1]+norm[v+1]+norm[w+1],norm[t+2]+norm[v+2]+norm[w+2]).applyNormalMatrix(normalMat)
        } else nt.fromArray(norm, t).applyNormalMatrix(normalMat);
        let brightness = max(0, nt.dot(viewLight)),
          up = nt.y * 0.13;
        if (colors) {
          r = sqrt(colors[t]) * 255;
          g = sqrt(colors[t + 1]) * 255;
          b = sqrt(colors[t + 2]) * 255;
        }
        if (mesh.userData.actor && galleryOpen) {
          r *= .77 + .36 * brightness + up;
          g *= .75 + .35 * brightness + up;
          b *= .76 + .29 * brightness + up;
          f=0;
        } else if (weather === 1) {
          r *= 0.74 + up + 0.82 * brightness;
          g *= 0.57 + up + 0.47 * brightness;
          b *= 0.55 + up + 0.14 * brightness;
        } else {
          let dim = weather === 2 ? 0.73 + flash : 0.97;
          r *= dim * (0.31 + up + 0.53 * brightness);
          g *= dim * (0.41 + up + 0.58 * brightness);
          b *= dim * (0.65 + up + 0.7 * brightness);
        }
        r += warm * 88 + moonlight * 58;
        g += warm * 39 + moonlight * 87 + teal * 35;
        b += moonlight * 114 + teal * 74;
      }
      if (em) f *= 0.3;
      r = mix(r, fog >> 16, f);
      g = mix(g, (fog >> 8) & 255, f);
      b = mix(b, fog & 255, f);
      if (clip) {
        clipTri([raw(ia), raw(ib), raw(ic)], r, g, b, tex);
        continue;
      }
      vertices(va, ia);
      vertices(vb, ib);
      vertices(vc, ic);
      fillFace(va, vb, vc, r, g, b, tex);
    }
  }
}
function waterCPU() {
  const cam = camera.matrixWorld.elements,
    px = camera.position.x,
    py = camera.position.y,
    pz = camera.position.z;
  let shore = new Int32Array(W);
  for (let x = 0; x < W; x++) {
    let y = H - 1;
    while (y > 0 && depth[y * W + x] === heightWater[y] && heightWater[y] > 0) y--;
    shore[x] = y;
  }
  for (let y = 1; y < H; y++) {
    let d = heightWater[y];
    if (d <= 0) continue;
    let shift = sin(y * 2.47 + time * 1.2) * 4 + rnd() * 3,
      step = sin(y * 0.7 + time) * 3;
    for (let x = 0, p = y * W; x < W; x++, p++) {
      if (depth[p] !== d) continue;
      let ripple = sin(x * 0.061 + time + y * 5) * 0.62 + 0.35 * sin(0.135 * x - 1.25 * time + 1.94 * y);
      let u = clamp(floor(x + shift + ripple * 4), 0, W - 1),
        v = clamp(floor(2 * shore[u] - y + step + ripple * 10), 0, H - 1),
        c = pixels[v * W + u];
      let light = (ripple + 0.14) * 9,
        t = weather === 1,
        wm = 0.46 + 0.095 * ripple;
      let r = (c & 255) * wm + light + (t ? 39 : 2),
        g = ((c >> 8) & 255) * wm + light + (t ? 16 : 15),
        b = ((c >> 16) & 255) * wm + light + 31;
      if (py >= 14 && weather === 0) {
        let t = clamp((y / H - 0.62) * 3);
        let band = Math.exp(-Math.pow((x - W * 0.54) / (0.17 * W), 2) * 2);
        let glint = pow(max(0, ripple * 0.83 + 0.18), 4) * band * t;
        r += glint * 126;
        g += glint * 65;
        b += glint * 13;
      }
      if (!area && py < 14) {
        let i = (x - W * 0.5) / focal,
          j = (H * 0.5 - y) / focal,
          wx = px + (cam[0] * i + cam[4] * j - cam[8]) / d,
          wz = pz + (cam[2] * i + cam[6] * j - cam[10]) / d;
        if (abs(wx - 43) < 10 && abs(wz - 66) < 10)
          for (let l = 0; l < 8; l++) {
            let qx = wx - 43 - 6 * sin(l * 7 + time * 0.49),
              qz = wz - 66 - 3 * cos(l * 13 + time * 0.36) - l * 0.54,
              k = 27 / (0.14 + qx * qx + qz * qz);
            g += k;
            b += k;
          }
      }
      pixels[p] = packRGB(r, g, b);
    }
  }
}
let bakedKey = '',
  bakedColor,
  bakedDepth;
const staticBatches = [],
  dynamicBatches = [];
if (!gpu) {
  const fixed = new Set([scene, campus, city, lane, hall, bridge, pitch]);
  for (let m of batches)
    (fixed.has(m.parent) && !candleMeshes.includes(m) && !flock.includes(m)
      ? staticBatches
      : dynamicBatches
    ).push(m);
}
function software() {
  focal = H * 0.5 * camera.projectionMatrix.elements[5];
  viewLight.copy(sun.position).normalize();
  const key = [
    W,
    H,
    area,
    weather,
    lumos,
    mode,
    Math.round(flash * 3),
    ...camera.matrixWorld.elements.map((n) => Math.round(n * 1e5)),
  ].join('_');
  let hallOnly = indoors() && camera.position.x > 10.5 && camera.getWorldDirection(look).z < -0.82;
  if (bakedKey !== key) {
    skyCPU();
    for (let b of staticBatches) if (!hallOnly || b.parent === hall) softBatch(b);
    if (!bakedColor || bakedColor.length !== pixels.length) {
      bakedColor = pixels.slice();
      bakedDepth = depth.slice();
    } else {
      bakedColor.set(pixels);
      bakedDepth.set(depth);
    }
    bakedKey = key;
  } else {
    pixels.set(bakedColor);
    depth.set(bakedDepth);
  }
  for (let b of dynamicBatches)
    if (
      !hallOnly || b.userData.actor ||
      b.parent === hall ||
      b.parent === cuff ||
      b.parent === scholar ||
      b.parent === escort ||
      b.parent === spriteElf ||
      b.parent === handGroup ||
      b.parent === broomGroup ||
      b.parent === badges[0]
    )
      softBatch(b);
  if (!hallOnly && area !== 2) waterCPU();
  ctx.putImageData(frame, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  const m = camera.matrixWorldInverse.elements;
  for (let [x, y, z, r, c, a] of dots) {
    let d = -(m[2] * x + m[6] * y + m[10] * z + m[14]);
    if (d <= 0.12) continue;
    let u = floor(W * 0.5 + ((m[0] * x + m[4] * y + m[8] * z + m[12]) * focal) / d),
      v = floor(H * 0.5 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) * focal) / d),
      rad = clamp((0.56 * r * focal) / d, 0.8, W);
    if (u < 0 || u >= W || v < 0 || v >= H || depth[u + v * W] > 1 / max(0.01, d - max(0.4, r * 0.18)))
      continue;
    halo(ctx, u, v, rad, '#' + c.getHexString(), min(1, a * 0.79));
  }
  ctx.globalCompositeOperation = 'source-over';
  if (lightning.visible) {
    ctx.beginPath();
    ctx.strokeStyle = '#e0ffff';
    ctx.lineWidth = 1.85;
    ctx.shadowColor = '#a6dfff';
    ctx.shadowBlur = 11;
    for (let i = 0; i < 29; i++) {
      let p = tmpVec.fromBufferAttribute(lightningXYZ, i).project(camera);
      if (p.z < 1) ctx.lineTo(W * 0.5 * (1 + p.x), H * 0.5 * (1 - p.y));
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  for (let obj of [rush, rainLines])
    if (obj.visible) {
      let a = obj.geometry.attributes.position;
      ctx.beginPath();
      ctx.strokeStyle = '#c4e3ff70';
      ctx.lineWidth = 1;
      for (let j = 0; j < a.count; j++) {
        let p = tmpVec.fromBufferAttribute(a, j).project(camera),
          u = W * 0.5 * (1 + p.x),
          v = H * 0.5 * (1 - p.y);
        if (p.z > 1 || p.z < 0 || j % 2 === 0) ctx.moveTo(u, v);
        else ctx.lineTo(u, v);
      }
      ctx.stroke();
    }
}
