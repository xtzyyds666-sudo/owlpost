// 对话在运行时用当前档案生成。所有输入只用 textContent 写入文档。
let newsTick = 0,
  savedTick = 0,
  nearestAction = null,
  lastAside = -60;
const newsList = [
  [
    '天文塔今晚开放，观星请佩戴围巾。',
    '黑湖有微光闪动，码头附近发现发光生物。',
    '魁地奇球场的金色飞贼又逃出了箱子。',
  ],
  [
    '伦敦河岸风急，猫头鹰邮路略有延误。',
    '国王十字车站提醒旅客收好车票。',
    '特快已升起白烟，请从九又四分之三站台登车。',
  ],
  ['把戏坊到货一批不会烫手的星砂。', '古灵阁开放新生零用金柜台。', '奥利凡德今日提供魔杖保养。'],
];
function news(s) {
  if (!saveGame) return;
  $('headline').textContent = s;
  const stampNow = new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  if (saveGame.events[0]?.line !== s) saveGame.events.unshift({ line: s, stamp: stampNow });
  saveGame.events.length = min(saveGame.events.length, 18);
  newsTick = time + 32;
  saveState();
}
function book(title, paras, options = [], seal = '') {
  clearInputs();
  closePanels();
  if (pointer.isLocked) pointer.unlock();
  $('bookTitle').textContent = title;
  $('bodyText').replaceChildren();
  $('options').replaceChildren();
  if (seal) {
    let s = document.createElement('div');
    s.className = 'stamp';
    s.textContent = seal;
    $('bodyText').append(s);
  }
  for (let p of paras) {
    let el = document.createElement('p');
    el.textContent = p;
    $('bodyText').append(el);
  }
  options.forEach(([name, fn], i) => {
    let b = document.createElement('button');
    b.textContent = name;
    if (i === 0) b.className = 'primary';
    b.onclick = fn;
    $('options').append(b);
  });
  $('book').classList.add('open');
  $('book').scrollTop = 0;
}
function reply(msg) {
  clearTimeout(timers.bubble);
  $('reply').textContent = msg;
  $('reply').classList.add('visible');
  timers.bubble = setTimeout(() => $('reply').classList.remove('visible'), 4300);
}
function paperPanel() {
  book(
    '预言家日报',
    saveGame.events.slice(0, 10).map((e) => e.stamp + '　' + e.line),
    [
      ['查看当前目标', profilePanel],
      ['收起日报', closePanels],
    ],
    '英国魔法界　·　旅途快讯',
  );
}
function districtName() {
  $('place').textContent = area === 1 ? (platform ? '九又四分之三站台' : '国王十字车站') : '对角巷';
  $('eng').textContent = area === 1 ? (platform ? 'PLATFORM 9¾' : 'KING’S CROSS') : 'DIAGON ALLEY';
}
function lookFrom(from, to) {
  setMode(2);
  trip = null;
  camera.position.set(...from);
  camera.lookAt(V(...to));
  walkY = from[1] - 1.8;
  camera.updateMatrixWorld();
  jumpHeight = vertical = 0;
}
function arrive(n) {
  area = n;
  platform = false;
  refreshZone();
  if (!n) {
    travel(0, 0, true);
    return;
  }
  if (n === 2 && gateway) {
    lookFrom([0, 3.8, 5.98], [0, 5.37, -7]);
    districtName();
    return;
  }
  lookFrom(landings[n], [0, n === 1 ? 5.8 : 4.41, n === 1 ? 0 : 7]);
  districtName();
}
function overview() {
  if (!area) {
    travel(0);
    return;
  }
  setMode(0);
  trip = null;
  camera.position.set(...(area === 1 ? [20, 21, 34] : [-6, 22, 27]));
  orbit.target.set(0, 4, area === 1 ? -7 : -10);
  orbit.minDistance = 12;
  orbit.enabled = true;
  orbit.update();
  districtName();
}
function transfer(n, transport = 'fire', stop = 0) {
  if (inTransit) return;
  closePanels();
  clearInputs();
  walkingIn = false;
  inTransit = true;
  trip = null;
  if (pointer.isLocked) pointer.unlock();
  const layer = $('voyage');
  layer.className = transport + ' on';
  layer.dataset.travel =
    { fire: '飞路网', rail: '霍格沃茨特快', bus: '骑士公共汽车' }[transport] +
    '　✦　' +
    ['霍格沃茨', '伦敦', '对角巷'][n];
  chime(4);
  setTimeout(() => {
    area = n;
    refreshZone();
    orbit.minDistance = 39;
    platform = false;
    jumpHeight = vertical = 0;
    if (area) arrive(area);
    else travel(stop, stop ? 2 : 0, true);
    inTransit = false;
    news(
      [
        '已抵达霍格沃茨，点开活点地图选择地标。',
        '九又四分之三站台就在车站正面的砖墙后。',
        gateway ? '对角巷后墙已打开，古灵阁位于街道尽头。' : '轻触金砖，听听墙后传来的声音。',
      ][area],
    );
    saveState();
    layer.className = '';
    tell(
      area === 1
        ? '往前走穿过砖墙，或点按站台标记'
        : area === 2
          ? gateway
            ? '走近店铺或点「旅行」选择店家'
            : '点击发光的金砖，打开巷门'
          : stop
            ? sites[stop][0]
            : '打开活点地图探索学院',
      3000,
    );
  }, 370);
}
function travelPanel() {
  book(
    '魔法交通网',
    ['选择目的地，行囊与当前世界线会随你一起抵达。'],
    [
      ...(area === 2 && gateway ? [['对角巷 · 选择店铺', browseShops]] : []),
      ['骑士公共汽车 · 伦敦车站', () => transfer(1, 'bus')],
      ['飞路网壁炉 · 对角巷', () => transfer(2, 'fire')],
      ['霍格沃茨特快 · 学院石桥', () => transfer(0, 'rail', 8)],
      ['飞路网壁炉 · 大礼堂', () => transfer(0, 'fire', 1)],
      [
        '霍格沃茨全景与地标',
        () => {
          closePanels();
          toggle('atlas');
        },
      ],
    ],
    '当前位置　·　' + ['霍格沃茨', '伦敦', '对角巷'][area],
  );
}
function goThrough() {
  if (area !== 1 || inTransit) return;
  glideTo([0, 3.8, -4.48], [1.1, 5.56, -12], 1.19);
}
function browseShops() {
  const stalls = [
    ['wand', [-4.8, 5.7, 1]],
    ['joke', [4.8, 5.7, 1]],
    ['bank', [0, 7.9, -29.2]],
  ];
  book(
    '对角巷店铺',
    ['选一处橱窗，抵达后点按金色标记或「交互」。'],
    stalls.map(([id, target]) => [
      merchantInfo[id][0],
      () => glideTo(id === 'bank' ? [0, 3.8, -19] : [0, 3.8, 3.2], target, 1.25),
    ]),
    '对角巷　·　沿街商铺',
  );
}
function glideTo(fromArray, targetArray, duration) {
  closePanels();
  setMode(2);
  jumpHeight = vertical = 0;
  let end = V(...fromArray),
    target = V(...targetArray),
    to = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(end, target, vert));
  trip = {
    old: camera.position.clone(),
    from: camera.quaternion.clone(),
    end,
    target,
    to,
    lift: 0,
    duration,
    age: 0,
  };
  chime(1);
}
function gateSpell() {
  if (gateway) {
    if (camera.position.z > 8) lookFrom([0, 3.8, 5], [0, 5, -8]);
    return;
  }
  walkingIn = true;
  gateway = true;
  portalStart = time;
  chime(1);
  burst(V(0, 4.98, 8.93), 63, 0x68ffcd, 2.54);
  news('破釜酒吧的后墙为' + person.given + '让开了一条路。');
  tell('砖墙正在打开，沿街走近商店即可交易。');
}
const merchantInfo = {
  wand: ['奥利凡德魔杖店', '银星杖饰', 7, '杖饰会回应荧光闪烁，在夜里替你点亮杖尖。'],
  bank: ['古灵阁', '雾灯', 5, '这盏旧矿灯一路照过地下金库。使用它可以唤回晴朗星夜。'],
  joke: ['韦斯莱魔法把戏坊', '星砂烟花', 3, '打开盒盖，粉色星砂就会在空中绽开。'],
};
function shop(kind) {
  let [title, goods, price, intro] = merchantInfo[kind],
    owned = saveGame.bag.includes(goods);
  const opts = [];
  if (kind === 'bank' && !flagged('vault'))
    opts.push([
      '领取新生津贴 · 12 加隆',
      () => {
        stamp('vault');
        saveGame.coins += 12;
        chime(3);
        news('古灵阁已发放一次性新生津贴。');
        shop(kind);
      },
    ]);
  if (kind === 'bank' && currentLine === 2 && !flagged('seal-gold'))
    opts.push([
      '验明家徽，领取银印',
      () => {
        stamp('seal-gold');
        news('银印已出库，请到天文塔的星象仪旁。');
        book(
          '失落的银印',
          ['钥匙比想象中轻。印面刻着一座塔和七颗星，得在天文塔上才能读懂余下的字。'],
          [
            ['用飞路网前往天文塔', () => transfer(0, 'fire', 2)],
            ['留在对角巷', closePanels],
          ],
        );
      },
    ]);
  if (!owned)
    opts.push([
      '购买' + goods + ' · ' + price + ' 加隆',
      () => {
        if (saveGame.bag.includes(goods) || saveGame.coins < price) return;
        saveGame.coins -= price;
        saveGame.bag.push(goods);
        chime(3);
        news(fullName() + '购买了' + goods + '。');
        shop(kind);
      },
    ]);
  else opts.push(['已购入 · 打开行囊', inventory]);
  opts.push(['继续逛街', closePanels]);
  book(
    title,
    [
      kind === 'wand'
        ? person.timber + '与' + person.core + '，很适合你。'
        : kind === 'bank'
          ? '已核对' + person.family + '家的授权信。'
          : '新生第一次进店？试试橱窗里的星砂。',
      intro,
    ],
    opts,
    '账户　·　' + saveGame.coins + ' 加隆',
  );
}
function talkLocal(id) {
  if (id === 'guide') {
    stamp('guide');
    let paras = [
      '你好，' +
        person.given +
        '。我是接引员米拉。' +
        person.father +
        '和' +
        person.mother +
        '已经收到回执。',
      '你的来信上写道，' + person.bio,
      '你能看见九号与十号之间那一排砖吗？直走过去就是站台。',
    ];
    let opts = [
      ['穿过砖墙', goThrough],
      ['先去对角巷', () => transfer(2, 'fire')],
    ];
    if (person.blood === '麻瓜出身' && !flagged('call')) {
      paras.push('你带来的硬币在这里用不上。红电话亭里还有一封没有寄出的家书。');
      opts.unshift([
        '走到红电话亭',
        () => {
          closePanels();
          lookFrom([-6.75, 3.8, 10], [-6.75, 4, 5.9]);
        },
      ]);
    }
    book('车站接引员', paras, opts, '米拉·温特 / 新生指南');
  } else if (id === 'phone') {
    if (person.blood === '麻瓜出身' && !flagged('call')) {
      stamp('call');
      saveGame.coins += 2;
      news('伦敦电话亭里，一封家书已送达。');
      book(
        '红电话亭',
        [
          '听筒里传来家人的声音。',
          '“' + person.given + '，你不必懂所有人的规矩，带着家里的勇气就够了。”',
          '退币口滚出两枚金加隆。',
        ],
        [['收起家书', closePanels]],
      );
    } else
      book(
        '红电话亭',
        ['黄铜听筒里只有泰晤士河的水声。墙上贴着一张骑士公共汽车的时刻表。'],
        [
          ['查看班次', travelPanel],
          ['离开', closePanels],
        ],
      );
  } else if (id === 'train' || id === 'porter') {
    stamp('ticket');
    book(
      '霍格沃茨特快',
      [
        person.given +
          '，把行李放在第三节车厢吧。' +
          (currentLine === 0
            ? '你的无字车票其实是一封丢失的信，请交给大礼堂的记录员。'
            : '今晚沿湖的第一扇窗，正好能看到天文塔。'),
        currentLine === 2
          ? person.bond === 'self'
            ? '提尔从行李里翻出一张银绿便笺，右下角画着古灵阁。'
            : '薇蕾塔在座位上留了一张银绿便笺，右下角画着古灵阁。'
          : '窗边的新同学把巧克力分给你一半。你们决定在开学宴上再见。',
      ],
      [
        ['登车前往霍格沃茨', () => transfer(0, 'rail', 8)],
        ['稍后出发', closePanels],
      ],
      '9 ¾　·　第三节车厢',
    );
  } else if (id === 'student') {
    const quest = currentLine === 0 && flagged('ticket') && !flagged('post-done');
    const options = [];
    if (quest)
      options.push([
        '交还无字车票',
        () => {
          stamp('post-done');
          saveGame.coins += 6;
          chime(3);
          news('遗失的车票找到了主人，你获得了 6 加隆。');
          talk('student');
        },
      ]);
    if (currentLine === 1 && !flagged('enrolled'))
      options.push([
        '签入学登记簿',
        () => {
          stamp('enrolled');
          news(fullName() + '在' + person.house + '完成入学登记。');
          talk('student');
        },
      ]);
    options.push(['查看我的档案', profilePanel], ['告别', closePanels]);
    book(
      '大礼堂记录员',
      [
        fullName() + '，' + bloodReply(),
        '父亲 ' + person.father + '，母亲 ' + person.mother + '。家庭档案写着，' + person.bio,
        goal(),
      ],
      options,
      '艾松 · 校史社',
    );
  } else if (id === 'ranger') {
    book(
      '林地管理员',
      [
        person.given + '，要是你愿意帮忙，就把南瓜轻轻浮起来。',
        '那些会飞的小金球时常躲在花圃里。今晚禁林边缘的蓝蘑菇也很亮。',
      ],
      [
        ['前往禁林边缘', () => travel(6)],
        [
          '试试悬浮咒',
          () => {
            closePanels();
            lastSpell = 1;
            tell('点击南瓜即可施法');
          },
        ],
      ],
    );
  } else if (id === 'star') {
    if (currentLine === 2 && flagged('seal-gold') && !flagged('seal-star')) {
      stamp('seal-star');
      cast(2);
      saveGame.relations += 3;
      news('七颗星依次点亮，银印重见月光。');
      book(
        '银印的继承人',
        [
          '银印投出一行字。',
          '“一家人的名誉，取决于它如何对待没有家徽的人。”',
          person.bond === 'self'
            ? '你把这行字抄进给庄园的回信。'
            : '薇蕾塔把银印分成两半，将其中一半郑重交给你。',
        ],
        [['珍藏此刻', closePanels]],
      );
    } else
      book(
        '天文塔星象仪',
        [currentLine === 2 ? goal() : '转动星环，你看见一只小小的金色翅膀掠过露台。'],
        [
          ['观星', closePanels],
          ['前往古灵阁所在街区', () => transfer(2, 'fire')],
        ],
      );
  } else if (id === 'companion') {
    let self = person.bond === 'self',
      rival = person.bond === 'rival';
    book(
      self ? '家养精灵 · 提尔' : '薇蕾塔·马尔福',
      [
        self ? '大小姐，您的长袍已经熨好。要让邮差先去银行看看吗？' : bloodReply(),
        self
          ? '我可不打算让一枚银印耽误晚宴。'
          : rival
            ? '敢和我比谁先找到银印吗？'
            : '一起去找那枚银印吧。你负责认路，我来应付柜员。',
        goal(),
      ],
      [
        [
          rival ? '接受挑战' : '邀请同行',
          () => {
            if (!flagged('bond-' + area)) {
              stamp('bond-' + area);
              saveGame.relations += rival ? 2 : 1;
              news('旅途关系已更新。');
            }
            closePanels();
            reply(rival ? '别掉队，我可不会等你。' : '好，走吧。');
          },
        ],
        ['问路', travelPanel],
        ['稍后再聊', closePanels],
      ],
    );
  } else if (merchantInfo[id]) shop(id);
  else if (id === 'wall') goThrough();
  else if (id === 'bricks') gateSpell();
  else if (id === 'bus') travelPanel();
}
const interactables = [
  [[20.1, 26.6, 16.37], '记录员', 'student', 7],
  [[-103, 17.5, 7.19], '管理员', 'ranger', 8],
  [[25, 68.5, -15.52], '星象仪', 'star', 9],
  [[-2.21, 4.6, 10], '接引员', 'guide', 9, 1],
  [[0, 6.53, 0.8], '穿过砖墙', 'wall', 18, 1],
  [[8, 6.8, 8], '骑士公交', 'bus', 16, 1],
  [[-6.75, 5.73, 6], '电话亭', 'phone', 13, 1],
  [[2.4, 7.16, -11], '登上特快', 'train', 18, 1],
  [[-2.41, 4.36, -8], '乘务员', 'porter', 8, 1],
  [[0, 6.04, 8.61], '轻触金砖', 'bricks', 14, 2],
  [[-4.8, 6.24, 1], '奥利凡德', 'wand', 12, 2],
  [[4.8, 6.26, 1], '把戏坊', 'joke', 12, 2],
  [[0, 7.86, -29.2], '古灵阁', 'bank', 15, 2],
].map(([p, name, id, r, zone = 0]) => ({ p: V(...p), name, id, r, zone }));
const movingFriend = { p: V(), name: '', id: 'companion', r: 7, zone: 0 };
interactables.push(movingFriend);
for (let a of interactables) {
  let b = document.createElement('button');
  b.className = 'marker';
  b.textContent = a.name;
  b.hidden = true;
  b.onclick = () => {
    if (!trip && !editingFile && a.active) talk(a.id);
  };
  $('aimHints').append(b);
  a.el = b;
}
function updateHints() {
  const p = camera.position;
  let best = Infinity;
  nearestAction = null;
  let companion = person.bond === 'self' ? spriteElf : escort;
  movingFriend.p.copy(companion.position).add(V(0, person.bond === 'self' ? 1.57 : 2.43, 0));
  movingFriend.zone = companion.visible ? area : -1;
  const cname = person.bond === 'self' ? '提尔' : '薇蕾塔';
  if (cname !== movingFriend.name) movingFriend.el.textContent = movingFriend.name = cname;
  let blockedUI = !!document.querySelector('.panel.open') || editingFile || !!trip || inTransit || !mode;
  let positions = [];
  for (let a of interactables) {
    a.active = false;
    if (
      blockedUI ||
      a.zone !== area ||
      (a.id === 'bricks' && gateway) ||
      (area === 1 && a.id !== 'companion' && p.z < -0.35 !== ['train', 'porter'].includes(a.id)) ||
      (area === 2 && !gateway && a.id !== 'bricks' && a.id !== 'companion')
    )
      continue;
    let d = p.distanceTo(a.p);
    if (d > a.r) continue;
    let v = a.p.clone().project(camera);
    if (v.z < 0 || v.z > 1 || abs(v.y) > 0.94 || abs(v.x) > 1.21) continue;
    a.active = true;
    let score = abs(v.x) * 3 + abs(v.y) * 2 + d * 0.09 + (a === movingFriend ? 2 : 0);
    if (score < best) {
      nearestAction = a;
      best = score;
    }
    let left = clamp((1 + v.x) * innerWidth * 0.5, 52, innerWidth - 52),
      top = clamp(
        (1 - v.y) * innerHeight * 0.5,
        min(innerHeight * 0.45, innerWidth < 780 && innerHeight > innerWidth ? 232 : 142),
        innerHeight - 86,
      );
    for (let [x, y] of positions) if (abs(left - x) < 98 && abs(top - y) < 38) top = y + 41;
    positions.push([left, top]);
    a.el.style.left = Math.round(left) + 'px';
    a.el.style.top = Math.round(top) + 'px';
  }
  for (let a of interactables) {
    if (a.el.hidden === a.active) a.el.hidden = !a.active;
    a.el.classList.toggle('near', a === nearestAction);
  }
}
function useAction() {
  if (trip || inTransit || editingFile) return;
  const pick = selection();
  if (pick?.id != null) {
    collect(pick);
    return;
  }
  if (nearestAction?.active && nearestAction.zone === area) {
    talk(nearestAction.id);
    return;
  }
  if (pick?.item) {
    cast(1, pick);
    return;
  }
  if (currentLine === 2 && area === 0) {
    talk('companion');
    return;
  }
  if (area === 1 && camera.position.z > 0) {
    goThrough();
    return;
  }
  if (area === 2) {
    if (!gateway) gateSpell();
    else browseShops();
    return;
  }
  if (area === 1 && platform) {
    talk('train');
    return;
  }
  tell('靠近金色标记，或点击旅行选择目的地');
}
function touchObject(u, v) {
  if (!mode || editingFile) return false;
  aim.setFromCamera(new T.Vector2(u, v), camera);
  let surfaces =
    area === 1
      ? camera.position.z > 0
        ? [
            ['wall', 0, 5.2, 0, 4.72, 6.51, 1.2],
            ['bus', 8, 4.5, 5.3, 4, 4.8, 9],
            ['phone', -6.75, 3.5, 5.92, 1.6, 3.5, 1.6],
          ]
        : [['train', 2.4, 4.5, -22, 4.62, 5.2, 23]]
      : area === 2 && !gateway
        ? [['bricks', 0, 5.1, 8, 6.3, 6.28, 1.42]]
        : [];
  for (let [id, x, y, z, a, b, c] of surfaces)
    if (
      aim.ray.intersectBox(rayBox.setFromCenterAndSize(V(x, y, z), V(a, b, c)), contact) &&
      camera.position.distanceTo(contact) < 22
    ) {
      talk(id);
      return true;
    }
  for (let a of interactables)
    if (a.active && !['wall', 'bricks', 'bus', 'train'].includes(a.id)) {
      pickBall.set(a.p.clone().add(V(0, -1.25, 0)), 0.75);
      if (aim.ray.intersectSphere(pickBall, contact)) {
        talk(a.id);
        return true;
      }
    }
  return false;
}
function eventsLoop() {
  if (!saveGame || editingFile || inTransit) return;
  if (time > newsTick) {
    const choices = newsList[area];
    news(choices[floor(time / 32) % choices.length]);
  }
  if (time > savedTick) {
    saveState();
    savedTick = time + 4;
  }
  if(autoRemaining)autoPen();
  if (!autoRemaining && currentLine === 2 && mode && time > lastAside + 24 && !document.querySelector('.panel.open') && !trip) {
    lastAside = time;
    const lines =
      person.bond === 'self'
        ? [
            '提尔，别让猫头鹰踩到我的袍角。',
            '家徽该在星光下看，别让它沾上灰。',
            '我从不迟到，迟到的是那班列车。',
          ]
        : [
            '薇蕾塔　·　' + bloodReply(),
            '薇蕾塔　·　' + goal(),
            '薇蕾塔　·　' + (person.bond === 'rival' ? '再慢一步，银印就归我了。' : '我给你留了靠窗的位置。'),
          ];
    reply(lines[followerTick++ % lines.length]);
  }
  if (
    area &&
    $('place').textContent !== (area === 2 ? '对角巷' : platform ? '九又四分之三站台' : '国王十字车站')
  )
    districtName();
}
