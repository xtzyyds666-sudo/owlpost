// 三条世界线各自保存身份、物品、旅途、事件和徽章。仅本机存储。
const editions = ['特快奇遇', '自定义巫师', '马尔福大小姐'];
const robeColors = { 格兰芬多: '#a12832', 赫奇帕奇: '#9f6a14', 拉文克劳: '#204c93', 斯莱特林: '#185a43' };
const defaults = [
  {
    given: '诺亚',
    family: '雾桥',
    blood: '混血',
    house: '格兰芬多',
    timber: '白蜡木',
    core: '凤凰羽毛',
    father: '路易·雾桥',
    mother: '艾拉·雾桥',
    bio: '母亲在伦敦修复古籍，父亲曾为猫头鹰邮局绘制航线。',
    bond: 'solo',
  },
  {
    given: '星澜',
    family: '温特',
    blood: '纯血',
    house: '斯莱特林',
    timber: '黑檀木',
    core: '龙心弦',
    father: '尤安·温特',
    mother: '诺拉·温特',
    bio: '父母在北方经营一家魔法地图铺，偶尔会收到来自未来的明信片。',
    bond: 'solo',
  },
  {
    given: '薇蕾塔',
    family: '马尔福',
    blood: '纯血',
    house: '斯莱特林',
    timber: '山楂木',
    core: '独角兽毛',
    father: '莱昂·马尔福',
    mother: '西尔维娅·马尔福',
    bio: '来自马尔福家族旁支，在银杉庄园长大。家传银印在伦敦失去了光芒。',
    bond: 'self',
  },
];
const dataFields = ['given', 'family', 'house', 'blood', 'timber', 'core', 'father', 'mother', 'bio'];
const storeKey = 'owlpost-journeys-v2';
let persist = true,
  activeSlot = 1,
  editingFile = true,
  hasEntered = false,
  onForm = false,
  openPanel = '',
  followerTick = 0;
let files = { active: 1, slots: {}, hd: false };
try {
  const raw = JSON.parse(localStorage.getItem(storeKey) || 'null');
  if (raw && raw.slots && Number.isInteger(raw.active) && raw.active >= 0 && raw.active <= 2) files = raw;
} catch {
  persist = false;
}
let currentLine = files.active,
  person = { ...defaults[currentLine] },
  saveGame = null,
  economy = !files.hd;
function fullName(p = person) {
  return p.given + '·' + p.family;
}
function emptySlot(i) {
  return {
    person: { ...defaults[i] },
    bag: [],
    flags: [],
    relations: 0,
    coins: 24,
    badges: i === 1 ? [...legacyBadges] : [],
    events: [],
    area: 1,
    spot: 0,
    gate: false,
    weather: 0,
    checkpoint: null,
  };
}
const legacyBadges = new Set([...collected].filter((i) => Number.isInteger(i) && i >= 0 && i < 5));
function remember() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(files));
    persist = true;
  } catch {
    persist = false;
  }
}
function saveState() {
  if (!saveGame || editingFile) return;
  Object.assign(saveGame, {
    person: { ...person },
    area,
    spot: area ? 0 : loc,
    gate: gateway,
    weather,
    badges: [...collected],
  });
  if (!trip && !inTransit)
    saveGame.checkpoint = {
      area,
      mode,
      p: camera.position.toArray(),
      q: camera.quaternion.toArray(),
      base: walkY,
    };
  files.active = currentLine;
  files.slots[currentLine] = saveGame;
  remember();
}
function stamp(key) {
  if (!flagged(key)) {
    saveGame.flags.push(key);
    saveState();
  }
}
function flagged(key) {
  return saveGame?.flags.includes(key);
}
function updateChoice() {
  $$('#lines button').forEach((b, i) => b.setAttribute('aria-pressed', i === activeSlot));
  const s = files.slots[activeSlot];
  $('enter').querySelector('span').textContent = onForm
    ? '签署档案，出发'
    : activeSlot === 0
      ? s
        ? '继续旅程'
        : '接受邀请'
      : s
        ? '查看档案，继续'
        : '填写入学档案';
  $('savedLine').textContent = !persist
    ? '当前浏览器仅保留本次进度'
    : s
      ? fullName(s.person) + '　·　' + ['霍格沃茨', '伦敦', '对角巷'][s.area] + '　·　' + s.coins + ' 加隆'
      : '档案与探索进度将保存在本机';
}
function pickLine(i) {
  activeSlot = i;
  onForm = false;
  $('document').classList.remove('editing');
  $('identity').hidden = true;
  $('intro').hidden = false;
  updateChoice();
}
function showFiles() {
  saveState();
  closePanels();
  if (pointer.isLocked) pointer.unlock();
  clearInputs();
  editingFile = true;
  document.body.classList.add('enrolling');
  document.body.classList.toggle('resume', hasEntered);
  $('enroll').scrollTop = 0;
  pickLine(currentLine);
  orbit.enabled = false;
}
function stopEditing() {
  editingFile = false;
  document.body.classList.remove('enrolling');
  orbit.enabled = !mode && !trip;
}
function renderLook() {
  const heir = activeSlot === 2 && $('bond').value === 'self';
  $('look').style.color = robeColors[$('house').value];
  $('mini').innerHTML = miniature($('house').value, heir);
  $('look').textContent =
    (heir ? '银金长发 · 银线刺绣 · ' : '') +
    $('house').value +
    '长袍　·　' +
    $('timber').value +
    ' / ' +
    $('core').value;
}
function loadDraft(data) {
  for (let k of dataFields) {
    $(k).value = data[k] || '';
    $(k).disabled = activeSlot === 2 && $('bond').value === 'self' && !['timber', 'core'].includes(k);
  }
  renderLook();
}
let tempDraft = null;
function readDraft() {
  let p = { bond: activeSlot === 2 ? $('bond').value : 'solo' };
  for (let k of dataFields) p[k] = $(k).value.trim();
  return p;
}
function editDraft() {
  const d = files.slots[activeSlot]?.person || defaults[activeSlot];
  tempDraft = activeSlot === 2 && d.bond !== 'self' ? d : null;
  $('intro').hidden = true;
  $('document').classList.add('editing');
  $('identity').hidden = false;
  $('bondField').hidden = activeSlot !== 2;
  $('bond').value = activeSlot === 2 ? d.bond : 'self';
  $('editing').textContent = editions[activeSlot];
  onForm = true;
  loadDraft(d);
  updateChoice();
  $('enroll').scrollTop = 0;
}
$('bond').onchange = () => {
  if ($('bond').value === 'self') {
    tempDraft = readDraft();
    loadDraft(defaults[2]);
  } else if ($('family').disabled) loadDraft(tempDraft || files.slots[1]?.person || defaults[1]);
  renderLook();
};
$('identity').oninput = renderLook;
$('identity').onsubmit = (e) => {
  e.preventDefault();
  beginJourney();
};
$('backLines').onclick = () => pickLine(activeSlot);
$('backGame').onclick = () => {
  if (hasEntered) stopEditing();
};
$$('#lines button').forEach((b, i) => (b.onclick = () => pickLine(i)));
$('enter').onclick = () => {
  if (!onForm && activeSlot !== 0) {
    editDraft();
    return;
  }
  if (onForm && !$('identity').reportValidity()) return;
  beginJourney();
};
function beginJourney() {
  if (onForm && (!$('given').value.trim() || !$('family').value.trim())) {
    $('savedLine').textContent = '请写下名字和姓氏。';
    $('given').focus();
    return;
  }
  const last = files.slots[activeSlot],
    draft = activeSlot === 0 ? defaults[0] : readDraft();
  const changed = last && last.person.bond !== draft.bond;
  currentLine = activeSlot;
  saveGame = last || emptySlot(activeSlot);
  person = { ...draft };
  for (let k of ['father', 'mother', 'bio']) if (!person[k]) person[k] = '未登记';
  if (changed) {
    saveGame.flags = saveGame.flags.filter((k) => !k.startsWith('seal-') && !k.startsWith('bond-'));
    saveGame.relations = 0;
  }
  hasEntered = true;
  stopEditing();needsFrame=true;
  keys.clear();
  wave = null;
  waveMesh.visible = false;
  lumos = false;
  lastSpell = 0;
  bursts.length = 0;
  jumpHeight = vertical = 0;
  lastAside = time - 19;
  followerTick = 0;
  $$('.spell').forEach((b) => b.setAttribute('aria-pressed', false));
  document.body.classList.toggle('heir', currentLine === 2);
  setCostume();
  collected = new Set(saveGame.badges);
  badges.forEach((b, i) => (b.visible = !collected.has(i)));
  badgeUI();
  walkingIn = false;
  gateway = !!saveGame.gate;
  portalStart = -100;
  phase = gateway ? 1 : 0;
  setWeather(saveGame.weather || 0, false);
  const checkpoint = saveGame.checkpoint;
  area = saveGame.area;
  refreshZone();
  trip = null;
  if (
    checkpoint &&
    checkpoint.area === area &&
    checkpoint.p?.length === 3 &&
    checkpoint.q?.length === 4 &&
    checkpoint.mode
  ) {
    setMode(checkpoint.mode);
    camera.position.fromArray(checkpoint.p);
    camera.quaternion.fromArray(checkpoint.q);
    walkY = checkpoint.base;
    platform = area === 1 && camera.position.z < 0;
    if (area) districtName();
    else placeName(saveGame.spot || 0);
  } else if (!area) travel(saveGame.spot || 0, saveGame.spot ? 2 : 0, true);
  else if (checkpoint?.mode === 0) overview();
  else arrive(area);
  camera.updateMatrixWorld();
  news(last ? '新一封家书已收入个人档案。' : '新生 ' + fullName() + ' 已办理入学登记。');
  saveState();
  if (!last || changed) letter(true);
  else tell('欢迎回来，' + person.given);
}
function bloodReply() {
  return {
    纯血: '我认得你们家的封蜡，' + person.family + '家的礼数一向周全。',
    混血: '你在两个世界都生活过？那就由你来看懂这张双面车票吧。',
    麻瓜出身: '别怕，站台上没有电子闸机。我会教你看魔法路牌。',
  }[person.blood];
}
function letter(arrival = false) {
  const tasks =
    currentLine === 2
      ? '银印的线索藏在古灵阁。带着印记去天文塔，让星光照亮它。'
      : currentLine === 0
        ? '你的旧邮袋里多出一张空白车票。先去找车站接引员，再去列车旁听听它的来历。'
        : '请收好这封信，在大礼堂找到记录员，签下你入学的第一笔。';
  book(
    '入学通知书',
    [
      '亲爱的' + fullName() + '同学，',
      '校方已登记你的' +
        person.blood +
        '出身。' +
        person.house +
        '为你留了一席，携带的魔杖是' +
        person.timber +
        '配' +
        person.core +
        '。',
      '家书抄送给 ' + person.father + ' 与 ' + person.mother + '。家庭档案记载，' + person.bio,
      tasks,
    ],
    arrival
      ? [
          ['前往国王十字车站', () => transfer(1, 'bus')],
          ['先去对角巷采购', () => transfer(2, 'fire')],
          ['直接漫游霍格沃茨', () => transfer(0, 'fire', 0)],
        ]
      : [['收起信件', profilePanel]],
    'HOGWARTS　·　1991 年 9 月 1 日',
  );
}
function goal() {
  if (currentLine === 2)
    return flagged('seal-star')
      ? '家传银印已复明'
      : flagged('seal-gold')
        ? '到天文塔与星象仪互动'
        : '去古灵阁领取失落银印';
  if (currentLine === 0)
    return flagged('post-done')
      ? '无字车票已归还'
      : flagged('ticket')
        ? '到大礼堂交还无字车票'
        : flagged('guide')
          ? '穿过砖墙，找列车旁的乘务员'
          : '在伦敦与接引员交谈';
  return flagged('enrolled') ? '学籍登记完成，寻找五枚飞贼徽章' : '到大礼堂与记录员交谈';
}
// 原创档案小像。只接受预设颜色，避免插入用户输入。
function miniature(house, silver) {
  const hair = silver ? '#f3dfb2' : '#522b28',
    robe = robeColors[house] || '#185a43';
  return `<svg class="portrait" viewBox="0 0 80 94" aria-label="巫师档案像">
 <ellipse cx="40" cy="47" rx="38" ry="45" fill="#a07a41"/>
 <ellipse cx="40" cy="47" rx="35" ry="42" fill="#193342" stroke="#f6d394" stroke-width="2"/>
 <path fill="#edc77d" d="M14 25l1 5 5 1-5 2-1 5-2-5-5-2 5-1zM65 39l2 5 4 1-4 1-2 5-1-5-5-1 5-1z"/>
 <path fill="${hair}" stroke="#a17141" d="M19 65Q22 48 21 35Q19 12 40 12Q61 11 59 38L63 65Z"/>
 <path fill="${robe}" stroke="#dfbd77" d="M14 73Q17 54 40 54T66 73Q40 105 14 73Z"/>
 <path fill="#fcf1d1" d="M29 56L40 76L52 56Z"/>
 <path fill="#d1a155" d="M36 58h8l-2 4 1 7-3 8-3-8 1-7z"/>
 <path fill="#f5c298" d="M25 37Q27 22 40 23T55 37Q54 55 40 57Q25 54 25 37Z"/>
 <path fill="${hair}" d="M22 39Q20 16 39 16Q59 14 57 44Q51 37 45 24Q38 34 22 39Z"/>
 <path fill="#2c2224" d="M31 40q2-4 4 0q-2 6-4 0M45 40q2-4 4 0q-2 6-4 0"/>
 <path d="M37 48q3 3 6 0" fill="none" stroke="#974c42" stroke-width="1.4"/>
 <path d="M22 63L40 79 58 63M24 72l14 11 15-10" fill="none" stroke="#e6c374" stroke-width="1.5"/>
 ${silver ? '<path d="M24 32Q30 49 23 72Q30 69 31 61L27 32M54 33Q48 49 57 72Q50 67 49 56L51 29" fill="#ffedc5"/>' : ''}
 </svg>`;
}
function profilePanel() {
  book(
    '个人档案',
    [
      fullName() + '　·　' + person.house + '　·　' + person.blood,
      '父亲 ' + person.father + '　母亲 ' + person.mother,
      person.bio,
      person.timber + '魔杖，' + person.core + '杖芯。',
      (currentLine === 2
        ? { self: '银金长发 · 贵族长袍 · 精灵随行', friend: '薇蕾塔 · 同伴', rival: '薇蕾塔 · 宿敌' }[
            person.bond
          ] +
          '　关系 ' +
          saveGame.relations
        : currentLine === 0
          ? '声望 · 失信寻回者'
          : '身份 · 新生') +
        '　｜　' +
        saveGame.coins +
        ' 加隆',
      '行囊 · ' + (saveGame.bag.join('、') || '尚未购买道具'),
      '当前目标 · ' + goal(),
    ],
    [
      ['阅读入学信', () => letter()],
      ['角色图鉴', openGallery],
      ['查看行囊', inventory],
      ['切换世界线', showFiles],
    ],
    editions[currentLine] + '　·　' + (persist ? '已在本机保存' : '本次会话存档'),
  );
  const portrait = document.createElement('div');
  portrait.className = 'portraitFrame';
  portrait.innerHTML = miniature(person.house, person.bond === 'self');
  $('bodyText').prepend(portrait);
}
function inventory() {
  let items = saveGame.bag.map((n) => [
    '使用' + n,
    () => {
      closePanels();
      if (n === '银星杖饰') {
        lumos = false;
        cast(0);
      }
      if (n === '星砂烟花') {
        burst(camera.position.clone().add(camera.getWorldDirection(V()).multiplyScalar(5)), 154, 0xff6fdc, 5);
        chime(3);
      }
      if (n === '雾灯') {
        setWeather(0);
        tell('雾灯燃起，夜空重新显现。');
      }
    },
  ]);
  book(
    '随身行囊',
    [saveGame.bag.length ? '道具可以重复使用。' : '到对角巷的店铺挑些旅途用品吧。'],
    [...items, ['前往对角巷', () => transfer(2, 'fire')], ['回到档案', profilePanel]],
    saveGame.coins + ' 加隆',
  );
}
