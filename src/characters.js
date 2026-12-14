// 人体按躯干、头部、左右臂和眼部分组。每组在建模时合并，仅通过关节变换播放动作。
const actors = [],
  castMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.05,
    side: T.DoubleSide,
  });
const castCache = new Map();
function sculpt(assemble) {
  const points = [],
    normals = [],
    colors = [],
    indices = [],
    v = V(),
    nm = new T.Matrix3();
  function attach(geo, color, matrix) {
    const p = geo.attributes.position,
      n = geo.attributes.normal,
      off = points.length / 3,
      c = C(color);
    nm.getNormalMatrix(matrix);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix);
      points.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyNormalMatrix(nm);
      normals.push(v.x, v.y, v.z);
      colors.push(c.r, c.g, c.b);
    }
    const a = geo.index?.array;
    for (let i = 0; i < (a ? a.length : p.count); i++) indices.push(off + (a ? a[i] : i));
  }
  function shape(geo, c, x, y, z, w, h, d, tilt = 0, rx = 0, ry = 0) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, tilt);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    attach(geo, c, dummy.matrix);
  }
  function oval(c, x, y, z, w, h, d, tilt = 0) {
    shape(ball, c, x, y, z, w, h, d, tilt);
  }
  function stroke(c, w, ...knots) {
    let path = new T.CatmullRomCurve3(knots.map((a) => V(...a)));
    attach(new T.TubeGeometry(path, Math.max(4, knots.length * 2), w, 5, false), c, new T.Matrix4());
  }
  // 轮廓环为 [高度, 横半径, 深半径, 横向偏移, 前后偏移]。
  function seam(c, rows, pleat = 0, count = 24) {
    let pts = [],
      tri = [];
    rows.forEach(([y, w, d, x = 0, z = 0], i) => {
      for (let j = 0; j < count; j++) {
        let a = (tau * j) / count,
          r = 1 + pleat * cos(a * 8),
          k = i * count + j,
          l = i * count + ((j + 1) % count);
        pts.push(x + w * sin(a) * r, y, z + d * cos(a) * r);
        if (i) tri.push(k - count, l - count, k, k, l - count, l);
      }
    });
    let b = new T.BufferGeometry();
    b.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    b.setIndex(tri);
    b.computeVertexNormals();
    attach(b, c, new T.Matrix4());
  }
  function ribbon(c, outline) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(outline.flat(), 3));
    let tri = [];
    for (let i = 2; i < outline.length; i++) tri.push(0, i - 1, i);
    geo.setIndex(tri);
    geo.computeVertexNormals();
    attach(geo, c, new T.Matrix4());
  }
  assemble({ shape, oval, stroke, seam, ribbon });
  let geo = new T.BufferGeometry();
  for (let [name, arr] of [
    ['position', points],
    ['normal', normals],
    ['color', colors],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(arr, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}
function tailor(role, houseColor) {
  let cacheKey = role + '-' + houseColor;
  if (castCache.has(cacheKey)) return castCache.get(cacheKey);
  let lady = role === 'heiress',
    elf = role === 'elf',
    prof = role === 'guide',
    scribe = role === 'scribe',
    forest = role === 'keeper',
    guard = role === 'porter',
    female = lady || prof;
  const black = 0x181827,
    cream = 0xffefd0,
    brass = 0xe3ae56,
    silver = 0xd3e9e4,
    trim = lady ? silver : brass;
  const skin = elf ? 0xb4cd94 : prof ? 0xcb8660 : forest ? 0xc58862 : 0xffc49c;
  const hair = lady
    ? 0xe4d8b2
    : prof
      ? 0x733527
      : scribe
        ? 0x482640
        : forest
          ? 0x542d21
          : guard
            ? 0x773e1d
            : 0x3e2a2d;
  const accent = lady
    ? 0x218573
    : elf
      ? 0xda9343
      : prof
        ? 0x1f828e
        : scribe
          ? 0x4557a1
          : forest
            ? 0x658553
            : guard
              ? 0xa33d43
              : houseColor;
  const cloth = elf
    ? 0x964b2d
    : lady
      ? 0x103b36
      : prof
        ? 0x152c41
        : forest
          ? 0x293f38
          : guard
            ? 0x592636
            : 0x1f223b;
  const jewel = lady ? 0x00c7a0 : 0x53cce8;
  const body = sculpt(({ seam, oval, stroke, shape, ribbon }) => {
    for (let s of [-1, 1]) {
      oval(black, s * 0.132, 0.129, 0.052, 0.115, 0.123, 0.172);
      oval(0x44292b, s * 0.132, 0.055, 0.052, 0.123, 0.048, 0.178);
      shape(cube, brass, s * 0.132, 0.159, 0.209, 0.068, 0.033, 0.018);
      oval(0x4a3542, s * 0.13, 0.32, 0, 0.09, 0.251, 0.094);
    }
    let h = elf ? 0.48 : 0.225;
    seam(
      cloth,
      [
        [h, 0.438, 0.318],
        [0.56, 0.35, 0.26],
        [0.97, 0.22, 0.167],
        [1.23, 0.251, 0.17],
        [1.356, 0.24, 0.159],
        [1.425, 0.104, 0.107],
      ],
      0.041,
      32,
    );
    seam(
      trim,
      [
        [h + 0.022, 0.442, 0.322],
        [h + 0.044, 0.435, 0.317],
      ],
      0.041,
      32,
    );
    seam(
      accent,
      [
        [h + 0.05, 0.43, 0.315],
        [h + 0.087, 0.424, 0.31],
      ],
      0.041,
      32,
    );
    seam(skin, [
      [1.34, 0.1, 0.1],
      [1.61, 0.116, 0.117],
    ]);
    ribbon(cream, [
      [-0.127, 1.429, 0.135],
      [0, 1.095, 0.209],
      [0.127, 1.429, 0.135],
    ]);
    ribbon(accent, [
      [0, 1.412, 0.17],
      [-0.049, 1.208, 0.208],
      [0, 1.101, 0.219],
      [0.049, 1.208, 0.208],
    ]);
    for (let s of [-1, 1]) {
      ribbon(accent, [
        [s * 0.103, 1.429, 0.142],
        [s * 0.223, 1.343, 0.131],
        [s * 0.155, 1.264, 0.172],
        [0, 0.982, 0.206],
      ]);
      stroke(
        trim,
        0.009,
        [s * 0.175, 1.366, 0.155],
        [s * 0.104, 1.213, 0.184],
        [s * 0.042, 1.052, 0.2],
        [s * 0.041, 0.88, 0.204],
        [s * 0.055, 0.55, 0.281],
        [s * 0.081, h, 0.335],
      );
      ribbon(cream, [
        [0, 1.395, 0.184],
        [s * 0.129, 1.442, 0.142],
        [s * 0.083, 1.308, 0.207],
      ]);
      if (lady || prof)
        stroke(trim, 0.006, [s * 0.082, 1.339, 0.192], [s * 0.161, 1.289, 0.19], [s * 0.26, 1.32, 0.14]);
    }
    for (let y of [1.022, 0.945, 0.87]) oval(trim, 0, y, 0.212, 0.016, 0.016, 0.011);
    if (guard || elf || forest) {
      seam(0x4e2b21, [
        [0.883, 0.26, 0.199],
        [0.98, 0.244, 0.185],
      ]);
      shape(cube, trim, 0, 0.93, 0.214, 0.124, 0.069, 0.021);
      shape(cube, 0x553022, 0, 0.93, 0.232, 0.082, 0.038, 0.02);
    }
    oval(trim, 0, 1.373, 0.205, 0.047, 0.057, 0.02);
    oval(jewel, 0, 1.373, 0.223, 0.028, 0.039, 0.014);
    if (scribe || forest || elf) {
      stroke(0x86502e, 0.038, [-0.238, 1.365, 0.121], [0.008, 1.102, 0.218], [0.26, 0.851, 0.132]);
      shape(cube, 0x713723, 0.27, 0.744, 0.137, 0.242, 0.226, 0.141, -0.19);
      shape(cube, 0xaa5d34, 0.267, 0.782, 0.211, 0.25, 0.111, 0.032, -0.19);
      oval(brass, 0.269, 0.744, 0.238, 0.024, 0.024, 0.014);
    }
  });
  const head = sculpt(({ seam, oval, shape, stroke, ribbon }) => {
    seam(
      skin,
      [
        [-0.302, 0.035, 0.048, 0, 0.06],
        [-0.273, 0.133, 0.134, 0, 0.042],
        [-0.202, 0.206, 0.195, 0, 0.026],
        [-0.11, 0.268, 0.252, 0, 0.008],
        [0.036, 0.302, 0.281],
        [0.162, 0.275, 0.245],
        [0.253, 0.2, 0.175],
        [0.293, 0.01, 0.014],
      ],
      0,
      28,
    );
    for (let s of [-1, 1]) {
      if (elf) {
        seam(
          skin,
          [
            [-0.117, 0.036, 0.024, s * 0.296],
            [-0.015, 0.159, 0.071, s * 0.381],
            [0.135, 0.125, 0.044, s * 0.491],
            [0.262, 0.002, 0.003, s * 0.681],
          ],
          0,
          14,
        );
        ribbon(0xd09173, [
          [s * 0.302, -0.066, 0.079],
          [s * 0.597, 0.18, 0.039],
          [s * 0.386, 0.087, 0.081],
        ]);
      } else oval(skin, 0.274 * s, -0.046, 0.008, 0.049, 0.079, 0.048);
      stroke(
        hair,
        0.014,
        [s * 0.054, 0.061, 0.282],
        [s * 0.133, lady ? 0.111 : 0.093, 0.254],
        [s * 0.195, 0.076, 0.213],
      );
      oval(0xf29e83, s * 0.16, -0.113, 0.202, 0.046, 0.018, 0.011, -s * 0.26);
      if (lady || prof) {
        oval(trim, s * 0.291, -0.1, 0.077, 0.022, 0.024, 0.018);
        oval(jewel, s * 0.291, -0.158, 0.08, 0.018, 0.045, 0.018);
      }
      if (scribe) {
        shape(ringG, brass, s * 0.122, -0.02, 0.306, 0.112, 0.111, 0.139);
        stroke(brass, 0.008, [s * 0.231, -0.018, 0.297], [s * 0.265, 0.006, 0.174], [s * 0.293, 0.02, 0.05]);
      }
    }
    if (scribe) stroke(brass, 0.008, [-0.019, -0.004, 0.308], [0, 0.004, 0.316], [0.019, -0.004, 0.308]);
    oval(skin, 0, -0.086, 0.264, elf ? 0.047 : 0.027, elf ? 0.081 : 0.035, elf ? 0.073 : 0.031);
    stroke(0x9c4547, 0.008, [-0.065, -0.156, 0.239], [0, -0.173, 0.245], [0.064, -0.151, 0.237]);
    if (!elf) {
      oval(hair, 0, 0.155, -0.07, 0.32, 0.241, 0.302);
      oval(hair, 0, 0.009, -0.133, 0.298, 0.274, 0.195);
      for (let s of [-1, 1]) {
        oval(hair, s * 0.235, 0.129, 0.104, 0.086, 0.158, 0.143, 0.36 * s);
        if (female) {
          seam(
            hair,
            [
              [-0.745, 0.008, 0.012, s * 0.265, -0.195],
              [-0.48, 0.098, 0.14, s * 0.217, -0.168],
              [-0.25, 0.114, 0.17, s * 0.225, -0.152],
              [0.07, 0.106, 0.164, s * 0.222, -0.094],
              [0.231, 0.052, 0.096, s * 0.207, -0.042],
            ],
            0.044,
            16,
          );
          seam(
            hair,
            [
              [-0.551, 0.006, 0.007, s * 0.231, 0.151],
              [-0.357, 0.039, 0.038, s * 0.281, 0.138],
              [-0.178, 0.057, 0.061, s * 0.242, 0.15],
              [0.04, 0.062, 0.072, s * 0.257, 0.151],
              [0.193, 0.071, 0.105, s * 0.207, 0.142],
            ],
            0,
            14,
          );
          stroke(
            lady ? 0xffefc9 : 0xb36135,
            0.009,
            [s * 0.24, 0.14, 0.227],
            [s * 0.267, 0.008, 0.22],
            [s * 0.248, -0.187, 0.209],
            [s * 0.297, -0.37, 0.174],
            [s * 0.249, -0.51, 0.164],
          );
        }
      }
      for (let i = -2; i <= 2; i++)
        oval(hair, i * 0.085, 0.219 + abs(i) * 0.012, 0.217 - abs(i) * 0.023, 0.082, 0.147, 0.065, -0.8);
      if (lady) {
        stroke(
          silver,
          0.015,
          [-0.288, 0.193, 0.139],
          [-0.154, 0.279, 0.259],
          [0, 0.255, 0.308],
          [0.169, 0.288, 0.247],
          [0.301, 0.194, 0.12],
        );
        for (let i = -2; i <= 2; i++)
          oval(
            silver,
            i * 0.052,
            0.29,
            0.306 - abs(i) * 0.012,
            0.012,
            0.076 - 0.019 * abs(i),
            0.01,
            -0.16 * i,
          );
        oval(jewel, 0, 0.264, 0.333, 0.028, 0.043, 0.017);
      }
      if (forest) {
        seam(hair, [
          [-0.465, 0.003, 0.004, 0, 0.165],
          [-0.318, 0.158, 0.109, 0, 0.116],
          [-0.229, 0.23, 0.129, 0, 0.069],
          [-0.169, 0.229, 0.069, 0, 0.122],
        ]);
        for (let s of [-1, 1]) oval(hair, s * 0.076, -0.151, 0.244, 0.095, 0.024, 0.029, -0.23 * s);
      }
    }
    if (prof || (!lady && !elf && !guard && !forest && !scribe)) {
      seam(
        cloth,
        [
          [0.204, 0.104, 0.105],
          [0.217, 0.462, 0.407],
          [0.255, 0.464, 0.408],
          [0.276, 0.321, 0.306],
          [0.408, 0.224, 0.207],
          [0.573, 0.147, 0.15, 0.062],
          [0.701, 0.073, 0.091, 0.171],
          [0.719, 0.004, 0.008, 0.327],
        ],
        0,
        24,
      );
      seam(accent, [
        [0.28, 0.328, 0.309],
        [0.359, 0.273, 0.26],
      ]);
      seam(brass, [
        [0.289, 0.326, 0.31],
        [0.303, 0.323, 0.304],
      ]);
      oval(brass, 0.131, 0.331, 0.266, 0.044, 0.068, 0.026, -0.4);
      oval(jewel, 0.131, 0.332, 0.288, 0.029, 0.045, 0.018, -0.4);
    } else if (guard || elf) {
      seam(cloth, [
        [0.177, 0.322, 0.32],
        [0.263, 0.366, 0.363],
        [0.351, 0.311, 0.316],
        [0.395, 0.008, 0.008],
      ]);
      seam(brass, [
        [0.198, 0.347, 0.35],
        [0.225, 0.353, 0.351],
      ]);
      oval(black, 0, 0.19, 0.276, 0.258, 0.029, 0.164);
      oval(brass, 0, 0.268, 0.362, 0.046, 0.046, 0.013);
    }
  });
  const eyes = sculpt(({ oval, stroke }) => {
    for (let s of [-1, 1]) {
      let u = s * 0.119;
      oval(0x43202b, u, 0.008, 0.251, 0.078, 0.074, 0.034, -s * 0.14);
      oval(0xfff3e2, u, 0, 0.254, 0.075, 0.069, 0.033);
      oval(lady ? 0x227869 : elf ? 0x948345 : 0x603627, u, 0, 0.281, 0.046, 0.061, 0.017);
      oval(black, u, 0.01, 0.292, 0.035, 0.046, 0.014);
      oval(0xffffff, u - 0.017, 0.036, 0.306, 0.014, 0.016, 0.007);
      oval(cream, u + 0.02, -0.019, 0.308, 0.006, 0.007, 0.004);
      if (female)
        stroke(
          0x332331,
          0.009,
          [s * 0.156, 0.061, 0.269],
          [s * 0.181, 0.041, 0.252],
          [s * 0.21, 0.058, 0.238],
        );
    }
  });
  function arm(s) {
    return sculpt(({ oval, stroke, shape, seam }) => {
      oval(cloth, 0.012 * s, -0.077, 0, 0.115, 0.124, 0.141);
      seam(
        cloth,
        [
          [-0.468, 0.127, 0.118, 0.132 * s, 0.148],
          [-0.269, 0.091, 0.096, 0.091 * s, 0.024],
          [-0.056, 0.11, 0.113, 0.019 * s, 0.001],
        ],
        0,
        12,
      );
      seam(
        accent,
        [
          [-0.48, 0.13, 0.122, 0.132 * s, 0.157],
          [-0.392, 0.125, 0.118, 0.12 * s, 0.114],
        ],
        0,
        12,
      );
      seam(
        trim,
        [
          [-0.469, 0.132, 0.129, 0.132 * s, 0.156],
          [-0.448, 0.133, 0.127, 0.132 * s, 0.149],
        ],
        0,
        12,
      );
      oval(skin, 0.128 * s, -0.5, 0.183, 0.074, 0.083, 0.085);
      oval(skin, 0.081 * s, -0.479, 0.219, 0.038, 0.046, 0.037);
      if (s === 1) {
        stroke(0x593023, 0.018, [0.103, -0.61, 0.101], [0.173, -0.349, 0.305], [0.289, -0.021, 0.488]);
        oval(brass, 0.155, -0.398, 0.28, 0.029, 0.031, 0.029);
        oval(jewel, 0.289, -0.021, 0.488, 0.023, 0.023, 0.024);
      } else if (elf || scribe || guard) {
        shape(cube, elf ? 0xf5e0ba : 0x712442, -0.112, -0.545, 0.264, 0.3, 0.224, 0.053, -0.14);
        oval(brass, -0.112, -0.536, 0.298, 0.039, 0.039, 0.009);
      }
    });
  }
  const built = [body, head, eyes, arm(-1), arm(1)];
  castCache.set(cacheKey, built);
  return built;
}
function makeWizard(role, c = 0x327378) {
  const root = new T.Group(),
    parts = tailor(role, c).map((geo) => new T.Mesh(geo, castMaterial));
  const [torso, head, eyes, left, right] = parts;
  root.add(torso, head, left, right);
  head.add(eyes);
  head.position.y = 1.752;
  eyes.position.y = -0.022;
  left.position.set(-0.229, 1.335, 0);
  right.position.set(0.229, 1.335, 0);
  for (let part of parts) {
    part.userData.actor = true;
    part.castShadow = false;
  }
  if (role === 'elf') root.scale.setScalar(0.64);
  root.rig = { head, eyes, left, right, parts, role, phase: actors.length * 0.893, action: 'idle', until: 0 };
  return root;
}
function actor(root, x, y, z, role, c) {
  let g = makeWizard(role, c);
  root.add(g);
  g.position.set(x, y, z);
  actors.push(g);
  batches.push(...g.rig.parts);
  return g;
}
function gesture(g, move, now = time) {
  if (!g?.rig) return;
  g.rig.action = move;
  g.rig.until = now + 2;
}
function pose(g, t) {
  let b = g.rig,
    u = t + b.phase,
    k = b.until > t ? sin((b.until - t) * Math.PI * 0.5) : 0,
    action = b.action;
  b.eyes.scale.y = max(0.04, min(1, abs(((u + 1.45) % 4.42) - 0.17) * 13));
  b.head.rotation.y = 0.112 * sin(1.3 * u);
  b.head.rotation.z = 0.044 * sin(1.06 * u);
  b.head.rotation.x = 0.039 * cos(1.94 * u) + (action === 'bow' ? k * 0.46 : 0);
  b.head.position.y = 1.752 + 0.012 * sin(u * 2.2);
  b.right.rotation.x = -0.14 + 0.052 * sin(u * 2) - (action === 'wave' || action === 'spark' ? k * 1.68 : 0);
  b.right.rotation.z = 0.04 + (action === 'wave' ? k * (0.49 + 0.26 * sin(12 * u)) : 0);
  b.left.rotation.x = -0.11 + 0.039 * sin(u * 1.71) - (action === 'point' ? k * 1.25 : 0);
  b.left.rotation.z = -0.02 - (action === 'point' ? k * 0.95 : 0);
}
