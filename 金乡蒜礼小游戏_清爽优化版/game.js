'use strict';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* ==================== 舒缓纯音乐 BGM + 交互音效 ==================== */
let bgmEnabled = true;
let sfxEnabled = true;
let audioCtx = null;
let bgmTimer = null;
let bgmStep = 0;
let bgmMasterGain = null;

function ensureAudio() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      bgmMasterGain = audioCtx.createGain();
      bgmMasterGain.gain.value = bgmEnabled ? 0.22 : 0;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1900;
      bgmMasterGain.connect(filter);
      filter.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  } catch {}
}

const BGM_CHORDS = [
  [174.61, 220.0, 261.63, 329.63],
  [196.0, 246.94, 293.66, 392.0],
  [164.81, 196.0, 246.94, 329.63],
  [146.83, 220.0, 261.63, 349.23],
  [233.08, 293.66, 349.23, 440.0],
  [174.61, 220.0, 261.63, 349.23],
  [196.0, 233.08, 293.66, 349.23],
  [196.0, 261.63, 293.66, 329.63],
];

const BGM_MELODY = [
  523.25, 0, 587.33, 659.25, 523.25, 0, 440.0, 0,
  587.33, 0, 659.25, 783.99, 659.25, 0, 523.25, 0,
  440.0, 523.25, 587.33, 0, 523.25, 0, 392.0, 0,
  440.0, 0, 523.25, 587.33, 523.25, 0, 0, 0,
];

function playBgmNote(freq, startTime, duration, vol = 0.15, type = 'sine') {
  if (!audioCtx || !bgmMasterGain || !freq) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(vol, startTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  osc.connect(gain);
  gain.connect(bgmMasterGain);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.05);
}

function tickBgm() {
  if (!bgmEnabled || !audioCtx || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  if (bgmStep % 4 === 0) {
    const chord = BGM_CHORDS[(bgmStep / 4) % BGM_CHORDS.length];
    chord.forEach((f, idx) => playBgmNote(f, now + idx * 0.05, 2.35, 0.08, 'sine'));
  }
  const mel = BGM_MELODY[bgmStep % BGM_MELODY.length];
  if (mel) {
    playBgmNote(mel, now, 1.05, 0.11, 'triangle');
    playBgmNote(mel * 2, now + 0.02, 0.55, 0.026, 'sine');
  }
  bgmStep = (bgmStep + 1) % BGM_MELODY.length;
}

function startBgm() {
  ensureAudio();
  if (bgmMasterGain && audioCtx) {
    bgmMasterGain.gain.setTargetAtTime(bgmEnabled ? 0.22 : 0, audioCtx.currentTime, 0.12);
  }
  if (!bgmTimer) {
    tickBgm();
    bgmTimer = setInterval(tickBgm, 540);
  }
}

function syncAudioButtons() {
  $('#bgmToggle').textContent = bgmEnabled ? '🎵 背景音乐：开' : '🔇 背景音乐：关';
  $('#sfxToggle').textContent = sfxEnabled ? '🔔 互动音效：开' : '🔕 互动音效：关';
  const quickBtn = $('#quickBgmBtn');
  if (quickBtn) quickBtn.textContent = bgmEnabled ? '🎵 音乐' : '🔇 静音';
  const coverBtn = $('#coverBgmBtn');
  if (coverBtn) coverBtn.textContent = bgmEnabled ? '🎵 音乐：开' : '🔇 音乐：关';
  if (bgmMasterGain && audioCtx) {
    bgmMasterGain.gain.setTargetAtTime(bgmEnabled ? 0.22 : 0, audioCtx.currentTime, 0.12);
  }
}

function playTone(freq, duration = 0.14, type = 'sine', volume = 0.08, delay = 0) {
  if (!sfxEnabled) return;
  try {
    ensureAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const start = audioCtx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {}
}

const sfx = {
  click: () => playTone(540, 0.07, 'triangle', 0.055),
  pluck: (n = 0) => {
    playTone(460 + n * 70, 0.14, 'triangle', 0.085);
    playTone(690 + n * 80, 0.16, 'sine', 0.055, 0.045);
  },
  rub: () => playTone(340 + Math.random() * 140, 0.05, 'sine', 0.028),
  clear: () => {
    playTone(523.25, 0.15, 'triangle', 0.08, 0);
    playTone(659.25, 0.15, 'triangle', 0.08, 0.085);
    playTone(783.99, 0.26, 'triangle', 0.09, 0.17);
  },
  fanfare: () => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.3, 'triangle', 0.08, i * 0.085));
  },
};

/* ==================== 2.5D 空间阳光微尘与轻视差系统 ==================== */
function initSpatialAtmosphere() {
  const motesWrap = $('#dustMotes');
  if (motesWrap) {
    for (let i = 0; i < 14; i++) {
      const m = document.createElement('span');
      m.className = 'mote';
      const sz = 3 + (i % 4) * 1.4;
      const left = 12 + ((i * 23) % 76);
      const top = 14 + ((i * 19) % 62);
      const dur = 4.6 + (i % 5) * 0.9;
      const delay = -(i * 0.7);
      m.style.cssText = `width:${sz}px;height:${sz}px;left:${left}%;top:${top}%;--mdur:${dur}s;--mdelay:${delay}s`;
      motesWrap.append(m);
    }
  }

  const shell = $('#appShell');
  const layers = $$('.parallax-item');
  if (shell && layers.length) {
    shell.addEventListener('pointermove', (e) => {
      const r = shell.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      layers.forEach((el) => {
        const d = Number(el.dataset.depth || 0.5);
        el.style.transform = `translate3d(${(-nx * d * 8).toFixed(1)}px, ${(-ny * d * 4).toFixed(1)}px, 0)`;
      });
    });
  }
}

/* ==================== 轻提示、星光粒子与通关礼花纸屑 ==================== */
let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
}

const SPARK_COLORS = ['#f0b43a', '#8ec23e', '#9a63cf', '#ec7590'];
function sparkle(parent, x, y, count = 9) {
  for (let i = 0; i < count; i++) {
    const s = document.createElement('i');
    s.className = 'spark';
    s.textContent = ['✦', '✧', '·'][i % 3];
    const angle = (Math.PI * 2 * i) / count;
    const dist = 36 + Math.random() * 28;
    const col = SPARK_COLORS[i % SPARK_COLORS.length];
    s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(angle) * dist}px;--dy:${Math.sin(angle) * dist - 18}px;--delay:${i * 0.022}s;--spark-color:${col}`;
    parent.append(s);
    setTimeout(() => s.remove(), 900);
  }
}

function launchConfetti(count = 40) {
  const layer = $('#confettiLayer');
  if (!layer) return;
  const colors = ['#9a62d4', '#94c944', '#f8c346', '#f2829c', '#c8a4f0', '#bce378'];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    const left = 4 + Math.random() * 92;
    const drift = (Math.random() - 0.5) * 130;
    const dur = 1.75 + Math.random() * 1.15;
    const delay = Math.random() * 0.42;
    const rot = (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 380);
    const w = 7 + Math.random() * 5;
    const h = 10 + Math.random() * 7;
    piece.style.cssText = `left:${left}%;width:${w}px;height:${h}px;background:${colors[i % colors.length]};--drift:${drift}px;--dur:${dur}s;--delay:${delay}s;--rot:${rot}deg`;
    layer.append(piece);
    setTimeout(() => piece.remove(), (dur + delay + 0.2) * 1000);
  }
}

/* ==================== 清透节庆色盘 ==================== */
const FLOWER_NAMES = ['金乡好蒜', '紫瓣蒜苞', '绒线蒜花', '毛线蒜薹', '丰收蒜辫', '青绿蒜叶'];
const PALETTES = {
  paper: ['#dfc8f7', '#fbe39e', '#cde6a3', '#f9ced8', '#f5efe6'],
  ribbon: ['#683096', '#88b63e', '#e06884', '#eba934'],
  bg: ['#faf5ff', '#f4faea', '#fff9ec', '#fff3f6'],
};
const HEADLINES = [
  '祝你，胜蒜在握！',
  '送你一束，蒜你有福！',
  '好蒜成双，好事成双！',
  '快乐，蒜你一个！',
];
const QUOTES = [
  '送你一束亲手扎的金乡蒜花，愿你所求皆如愿，胜蒜在握！',
  '好蒜成双，愿你接下来的每一天都好事成双、蒜你有福！',
  '把金乡的丰收与好运扎进花里，快乐，蒜你一个！',
];

function resolveAsset(src) {
  return (window.ASSET_DATA && window.ASSET_DATA[src]) || src;
}

const flowerImgs = FLOWER_NAMES.map((_, i) => {
  const im = new Image();
  im.src = resolveAsset(`assets/flower-${i}.png`);
  return im;
});
const festivalLogo = new Image();
festivalLogo.src = resolveAsset('assets/festival-logo.png');
const fieldArt = new Image();
fieldArt.src = resolveAsset('assets/garlic-fields.png');
const landmarkImages = ['assets/landmark-0.png', 'assets/landmark-3.png', 'assets/garlic-fields.png'].map((src) => {
  const im = new Image();
  im.src = resolveAsset(src);
  return im;
});

/* 确定性金乡紫二维码矩阵（用于海报右下角扫码互动角标） */
const QR_SIZE = 17;
const QR_MATRIX = (() => {
  const m = Array.from({ length: QR_SIZE }, () => Array(QR_SIZE).fill(0));
  const putFinder = (ox, oy) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const border = x === 0 || x === 6 || y === 0 || y === 6;
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        m[oy + y][ox + x] = border || inner ? 1 : 0;
      }
    }
  };
  putFinder(0, 0);
  putFinder(QR_SIZE - 7, 0);
  putFinder(0, QR_SIZE - 7);

  let seed = 202605;
  const nextBit = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed & 3) !== 0 ? 1 : 0;
  };
  for (let y = 0; y < QR_SIZE; y++) {
    for (let x = 0; x < QR_SIZE; x++) {
      const inTL = x < 8 && y < 8;
      const inTR = x >= QR_SIZE - 8 && y < 8;
      const inBL = x < 8 && y >= QR_SIZE - 8;
      const inCenterLogo = x >= 6 && x <= 10 && y >= 6 && y <= 10;
      if (inTL || inTR || inBL || inCenterLogo) continue;
      if (x === 6 || y === 6) {
        m[y][x] = (x + y) % 2 === 0 ? 1 : 0;
      } else {
        m[y][x] = nextBit();
      }
    }
  }
  return m;
})();

let assetsReady = false;
let currentStep = 1;
let maxPhaseUnlocked = 1;

function createInitialState() {
  return {
    flowers: [],
    customYarn: null,
    customYarnColor: '#96c246',
    paper: PALETTES.paper[0],
    ribbon: PALETTES.ribbon[0],
    bg: PALETTES.bg[0],
    pattern: true,
    landmark: 0,
    headline: HEADLINES[0],
    recipient: '正在努力的你',
    message: QUOTES[0],
    sender: '',
  };
}

let state = createInitialState();

function stepToPhase(step) {
  if (step <= 3) return 1;
  if (step <= 5) return 2;
  if (step <= 7) return 3;
  return 4;
}

/* 根据当前所在界面切换 2.5D 空间场景，并在封面打开时隐藏底层游戏UI防穿透 */
function syncSpatialEnv() {
  const coverOpen = !$('#welcomeOverlay').hidden;
  const shell = $('#appShell');
  shell.classList.toggle('cover-open', coverOpen);
  shell.dataset.env = !coverOpen && currentStep >= 1 && currentStep <= 3 ? 'field' : 'studio';
}

function goToStep(step) {
  currentStep = step;
  const phase = stepToPhase(step);
  if (phase > maxPhaseUnlocked) maxPhaseUnlocked = phase;

  $$('#phaseList li').forEach((li) => {
    const p = Number(li.dataset.phase);
    li.classList.toggle('active', p === phase);
    li.classList.toggle('done', p < phase);
    li.querySelector('.phase-num').textContent = p < phase ? '✓' : String(p);
  });

  $$('.scene').forEach((sec) => sec.classList.remove('active'));
  syncSpatialEnv();

  if (step >= 1 && step <= 3) {
    $('#scene-harvest').classList.add('active');
    setupHarvest(step - 1);
  } else if (step === 4) {
    $('#scene-4').classList.add('active');
    setupCraftScene();
  } else if (step === 5) {
    $('#scene-5').classList.add('active');
    setupArrangeScene();
  } else if (step === 6) {
    $('#scene-6').classList.add('active');
    setupWrapScene();
  } else if (step === 7) {
    $('#scene-7').classList.add('active');
    setupNoteScene();
  } else if (step === 8) {
    $('#scene-8').classList.add('active');
    setupRitualScene();
  } else if (step === 9) {
    $('#scene-9').classList.add('active');
    setupResultScene();
  }
}

$$('#phaseList li').forEach((li) => {
  li.onclick = () => {
    const targetPhase = Number(li.dataset.phase);
    if (targetPhase > maxPhaseUnlocked) {
      toast('完成当前步骤即可解锁下一阶段哦');
      return;
    }
    sfx.click();
    if (targetPhase === 1) goToStep(1);
    else if (targetPhase === 2) goToStep(state.flowers.length || state.customYarn ? 5 : 4);
    else if (targetPhase === 3) goToStep(6);
    else if (targetPhase === 4) goToStep(currentStep === 9 ? 9 : 8);
  };
});

/* ==================== 阶段 1（步骤 1~3）：户外蒜田实景采收 ==================== */
const HARVEST_CONFIG = [
  {
    subPill: '采收 1 / 3 · 抽蒜薹',
    title: '从蒜梗里抽青绿蒜薹',
    farmerImg: 'assets/farmer-1.svg',
    farmerCaption: '蒜梗抽薹啦',
    materialSrc: 'assets/flower-3.png',
    gesture: '握住蒜薹从蒜梗里向上抽 ↑',
    initFeedback: '蒜薹长在大蒜上方的蒜梗芯里，向上提（或轻点）抽满 3 把',
    clearBanner: '✦ 从蒜梗里抽齐 3 把青绿蒜薹！接下来把地里的好蒜拔出来吧。',
    nextBtnText: '去拔好蒜 ▸',
    lockedBtnText: '🔒 需 3 把',
  },
  {
    subPill: '采收 2 / 3 · 拔好蒜',
    title: '拔一头金乡好蒜',
    farmerImg: 'assets/farmer-2.svg',
    farmerCaption: '好蒜出土',
    materialSrc: 'assets/garlic-bulb.png',
    gesture: '先左右晃一晃松土 ↔',
    initFeedback: '左右晃动 2 次松开泥土，把饱满的金乡大蒜拔出来',
    clearBanner: '✦ 饱满金乡好蒜出土！丰收好彩头到手啦。',
    nextBtnText: '去扒蒜皮 ▸',
    lockedBtnText: '🔒 待拔出',
  },
  {
    subPill: '采收 3 / 3 · 扒蒜皮',
    title: '亲手扒开紫白蒜皮',
    farmerImg: 'assets/farmer-4.svg',
    farmerCaption: '来扒蒜皮',
    materialSrc: 'assets/garlic-peeled.png',
    gesture: '按住来回搓一搓 ✦',
    initFeedback: '手指按住蒜头来回轻搓，剥出洁白干净的毛绒大蒜',
    clearBanner: '✦ 洁白好蒜剥好啦！带着收获回紫韵花房扎花束吧！',
    nextBtnText: '回花房绕线 ▸',
    lockedBtnText: '🔒 待剥皮',
  },
];

let hStep = 0;
let hProgress = 0;
let hDone = false;
let scapeCount = 0;
let wiggles = 0;
let lastSide = 0;
let hStart = null;
let hLastRub = null;
let hRubSfxTick = 0;

const harvestAction = $('#harvestAction');
const harvestNextBtn = $('#harvestNextBtn');

function updateHarvestMeter(v, labelText) {
  hProgress = Math.max(0, Math.min(1, v));
  $('#harvestMeter').style.width = `${Math.round(hProgress * 100)}%`;
  if (labelText !== undefined) $('#harvestProgressVal').textContent = labelText;
}

function setupHarvest(stepIdx) {
  hStep = stepIdx;
  const cfg = HARVEST_CONFIG[hStep];
  hDone = false;
  scapeCount = 0;
  wiggles = 0;
  lastSide = 0;
  hStart = null;
  hLastRub = null;

  $('#harvestSubPill').textContent = cfg.subPill;
  $('#harvestTitle').textContent = cfg.title;
  $('#farmerArt').src = cfg.farmerImg;
  $('#farmerCaption').textContent = cfg.farmerCaption;
  $('#harvestMaterial').src = resolveAsset(cfg.materialSrc);
  $('#gestureHint').textContent = cfg.gesture;
  $('#gestureHint').hidden = false;
  $('#harvestFeedback').textContent = cfg.initFeedback;
  $('#harvestClearBanner').hidden = true;
  $('#harvestStage').dataset.step = String(hStep);

  harvestAction.className = `harvest-action stage-${hStep}`;
  harvestAction.style.transform = '';

  $('#harvestMaterial').hidden = false;
  $('#garlicBackLeaves').style.display = hStep === 0 ? 'block' : 'none';
  $('#garlicSheath').style.display = hStep === 0 ? 'block' : 'none';
  $('#peelTray').hidden = hStep !== 2;
  $('#peelOverlay').style.display = hStep === 2 ? 'block' : 'none';

  ['#peelCenter', '#peelLeft', '#peelRight'].forEach((id) => {
    const el = $(id);
    if (el) {
      el.src = resolveAsset('assets/garlic-bulb.png');
      el.style.opacity = '1';
      el.style.transform = '';
    }
  });

  updateHarvestMeter(0, hStep === 0 ? '0 / 3 把' : '0%');
  harvestNextBtn.disabled = true;
  harvestNextBtn.classList.remove('pulse');
  harvestNextBtn.textContent = cfg.lockedBtnText;
}

function completeHarvestStep() {
  if (hDone) return;
  hDone = true;
  const cfg = HARVEST_CONFIG[hStep];
  updateHarvestMeter(1, hStep === 0 ? '3 / 3 把' : '100%');
  harvestAction.classList.add('harvested');
  if (hStep === 0) {
    harvestAction.style.transform = 'translate(-50%, -64px) scale(1.04)';
  } else if (hStep === 1) {
    harvestAction.style.transform = 'translate(-50%, -162px) scale(1.04)';
  } else {
    harvestAction.style.transform = 'translate(-50%, -54%) scale(1.05)';
  }

  $('#gestureHint').hidden = true;
  $('#harvestClearBanner').textContent = cfg.clearBanner;
  $('#harvestClearBanner').hidden = false;
  $('#harvestFeedback').textContent = '太棒啦！点击右侧金色按钮继续';
  harvestNextBtn.disabled = false;
  harvestNextBtn.classList.add('pulse');
  harvestNextBtn.textContent = cfg.nextBtnText;

  const r = $('#harvestStage').getBoundingClientRect();
  sparkle($('#harvestStage'), r.width / 2, r.height / 2 - 20, 12);
  sfx.clear();
}

function doRubPeel(dist) {
  const nextVal = hProgress + dist / 400;
  updateHarvestMeter(nextVal, `${Math.min(100, Math.round(nextVal * 100))}%`);

  const p = hProgress;
  const center = $('#peelCenter');
  const left = $('#peelLeft');
  const right = $('#peelRight');
  if (center) {
    const c = Math.min(1, p * 1.8);
    center.style.opacity = String(Math.max(0, 1 - c));
    center.style.transform = `translateY(${-c * 22}px) scale(${1 - c * 0.15})`;
  }
  if (left) {
    const l = Math.max(0, Math.min(1, (p - 0.18) * 1.45));
    left.style.opacity = String(Math.max(0, 1 - l));
    left.style.transform = `translateX(${-l * 28}px) rotate(${-l * 34}deg)`;
  }
  if (right) {
    const r = Math.max(0, Math.min(1, (p - 0.3) * 1.55));
    right.style.opacity = String(Math.max(0, 1 - r));
    right.style.transform = `translateX(${r * 28}px) rotate(${r * 34}deg)`;
  }

  hRubSfxTick += dist;
  if (hRubSfxTick > 45) {
    hRubSfxTick = 0;
    sfx.rub();
  }
  $('#harvestFeedback').textContent = hProgress < 0.5 ? '紫白蒜衣正在松开，继续来回轻搓…' : '洁白饱满的毛绒蒜瓣露出来啦！';
  if (hProgress >= 1) completeHarvestStep();
}

harvestAction.ondragstart = (e) => e.preventDefault();

harvestAction.onpointerdown = (e) => {
  if (hDone) return;
  hStart = { x: e.clientX, y: e.clientY };
  hLastRub = { x: e.clientX, y: e.clientY };
  harvestAction.setPointerCapture(e.pointerId);
};

harvestAction.onpointermove = (e) => {
  if (!hStart || hDone) return;
  const dx = e.clientX - hStart.x;
  const dy = e.clientY - hStart.y;

  if (hStep === 0) {
    // 蒜薹沿着下方蒜梗套筒向上抽出，根部始终包裹在蒜梗芯内不悬空
    const pullY = Math.max(-52, Math.min(0, dy));
    harvestAction.style.transform = `translate(-50%, ${pullY}px)`;
  } else if (hStep === 1) {
    const side = dx > 14 ? 1 : dx < -14 ? -1 : 0;
    if (side && side !== lastSide) {
      wiggles++;
      lastSide = side;
      sfx.pluck(wiggles);
      const pct = Math.min(0.6, wiggles * 0.3);
      updateHarvestMeter(pct, `${Math.round(pct * 100)}%`);
      if (wiggles >= 2) {
        $('#gestureHint').textContent = '松开了！向上用力拔 ↑';
        $('#harvestFeedback').textContent = '蒜根松了！保持握住向上拔起！';
      } else {
        $('#harvestFeedback').textContent = '很好，再往另一边晃一下松松土';
      }
    }
    const moveX = Math.max(-26, Math.min(26, dx));
    const moveY = wiggles >= 2 ? Math.max(-80, Math.min(0, dy)) : 0;
    harvestAction.style.transform = `translate(calc(-50% + ${moveX}px), ${moveY}px) rotate(${dx / 7}deg)`;
    if (wiggles >= 2 && dy < -48) completeHarvestStep();
  } else if (hStep === 2) {
    const dist = Math.hypot(e.clientX - hLastRub.x, e.clientY - hLastRub.y);
    hLastRub = { x: e.clientX, y: e.clientY };
    if (dist > 2) doRubPeel(dist);
  }
};

harvestAction.onpointerup = (e) => {
  if (!hStart || hDone) return;
  const dx = e.clientX - hStart.x;
  const dy = e.clientY - hStart.y;
  const moved = Math.hypot(dx, dy);

  if (hStep === 0) {
    if (dy < -30 || moved < 10) {
      scapeCount++;
      sfx.pluck(scapeCount);
      updateHarvestMeter(scapeCount / 3, `${scapeCount} / 3 把`);
      // 蒜梗轻微回弹动效
      const sheath = $('#garlicSheath');
      sheath.animate(
        [
          { transform: 'translateX(-50%) scale(1, 1)' },
          { transform: 'translateX(-50%) scale(0.97, 1.04)' },
          { transform: 'translateX(-50%) scale(1, 1)' },
        ],
        { duration: 240, easing: 'ease-out' }
      );
      const r = $('#harvestStage').getBoundingClientRect();
      sparkle($('#harvestStage'), r.width / 2, r.height / 2 - 20, 8);
      if (scapeCount >= 3) completeHarvestStep();
      else $('#harvestFeedback').textContent = `从蒜梗抽出第 ${scapeCount} 把蒜薹，再抽 ${3 - scapeCount} 把！`;
    } else {
      toast('顺着蒜梗向上提一点，或直接轻点');
    }
  } else if (hStep === 1 && moved < 10) {
    wiggles++;
    sfx.pluck(wiggles);
    if (wiggles < 3) {
      updateHarvestMeter(wiggles * 0.3, `${wiggles * 30}%`);
      $('#harvestFeedback').textContent = wiggles === 1 ? '土松了一点，再晃一晃！' : '蒜根松了！往上拔或再点一次拔出！';
    } else {
      completeHarvestStep();
    }
  } else if (hStep === 2 && moved < 10) {
    doRubPeel(120);
  }

  hStart = null;
  hLastRub = null;
  if (!hDone) harvestAction.style.transform = '';
};

harvestAction.onpointercancel = () => {
  hStart = null;
  hLastRub = null;
  if (!hDone) harvestAction.style.transform = '';
};

harvestNextBtn.onclick = () => {
  if (harvestNextBtn.disabled) return;
  sfx.click();
  goToStep(currentStep + 1);
};

/* ==================== 阶段 2A（步骤 4）：阳光木桌上的手作绕毛线垫 ==================== */
const craftCanvas = $('#craftCanvas');
const cx = craftCanvas.getContext('2d');
const CRAFT_W = 340;
const CRAFT_H = 340;
const CRAFT_COLORS = ['#96c246', '#74a338', '#9c68d4', '#efb43a'];
const MIN_YARN_LEN = 115;

let craftYarn = [];
let craftHistory = [];
let craftDrawing = false;
let craftColor = CRAFT_COLORS[0];

function initCraftPalette() {
  const wrap = $('#craftColors');
  wrap.replaceChildren();
  CRAFT_COLORS.forEach((col) => {
    const b = document.createElement('button');
    b.style.background = col;
    b.className = col === craftColor ? 'active' : '';
    b.onclick = () => {
      sfx.click();
      craftColor = col;
      $$('#craftColors button').forEach((v) => v.classList.toggle('active', v === b));
      renderCraft();
    };
    wrap.append(b);
  });
}

function yarnLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

function setupCraftScene() {
  craftYarn = state.customYarn ? structuredClone(state.customYarn) : [];
  craftColor = state.customYarnColor || CRAFT_COLORS[0];
  craftHistory = [];
  initCraftPalette();
  renderCraft();
}

function renderCraft() {
  cx.save();
  cx.setTransform(craftCanvas.width / CRAFT_W, 0, 0, craftCanvas.height / CRAFT_H, 0, 0);
  cx.clearRect(0, 0, CRAFT_W, CRAFT_H);

  const bgGrad = cx.createLinearGradient(0, 0, CRAFT_W, CRAFT_H);
  bgGrad.addColorStop(0, '#fffefb');
  bgGrad.addColorStop(0.55, '#fcf8ff');
  bgGrad.addColorStop(1, '#f5faec');
  cx.fillStyle = bgGrad;
  cx.fillRect(0, 0, CRAFT_W, CRAFT_H);

  // 手作切割垫柔和网格点
  cx.fillStyle = 'rgba(138, 96, 178, 0.13)';
  for (let gx = 22; gx < CRAFT_W; gx += 20) {
    for (let gy = 40; gy < CRAFT_H - 16; gy += 20) {
      cx.beginPath();
      cx.arc(gx, gy, 1.1, 0, Math.PI * 2);
      cx.fill();
    }
  }

  const len = yarnLength(craftYarn);
  const radius = Math.max(15, 29 - len / 32);

  cx.save();
  cx.translate(68, 270);
  const ball = cx.createRadialGradient(-8, -10, 2, 0, 0, radius);
  ball.addColorStop(0, '#ffffff');
  ball.addColorStop(0.45, craftColor);
  ball.addColorStop(1, '#58742c');
  cx.fillStyle = ball;
  cx.shadowColor = 'rgba(86, 112, 42, 0.22)';
  cx.shadowBlur = 9;
  cx.shadowOffsetY = 4;
  cx.beginPath();
  cx.arc(0, 0, radius, 0, Math.PI * 2);
  cx.fill();
  cx.shadowColor = 'transparent';
  cx.beginPath();
  cx.arc(0, 0, radius, 0, Math.PI * 2);
  cx.clip();
  for (let i = -28; i < 36; i += 3.5) {
    cx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.55)' : 'rgba(62,84,32,0.28)';
    cx.lineWidth = 1.1;
    cx.beginPath();
    cx.ellipse(i * 0.4, 0, radius * 0.7, radius * 1.2, 0.6, 0, Math.PI * 2);
    cx.stroke();
  }
  cx.restore();

  cx.save();
  cx.strokeStyle = craftColor;
  cx.lineWidth = 2.2;
  cx.beginPath();
  cx.moveTo(94, 276);
  cx.quadraticCurveTo(116, 294, 146, 286);
  cx.stroke();

  cx.strokeStyle = 'rgba(122, 72, 168, 0.36)';
  cx.lineWidth = 1.8;
  cx.setLineDash([5, 5]);
  cx.beginPath();
  cx.moveTo(146, 286);
  cx.bezierCurveTo(145, 204, 148, 122, 198, 94);
  cx.bezierCurveTo(260, 58, 288, 144, 228, 170);
  cx.stroke();
  cx.setLineDash([]);
  cx.fillStyle = '#7e6694';
  cx.textAlign = 'center';
  cx.font = '600 10.5px "PingFang SC", sans-serif';
  cx.fillText('手指按住手作垫，顺着虚线牵出毛绒蒜薹', CRAFT_W / 2 + 12, 322);
  cx.restore();

  if (craftYarn.length > 1) {
    cx.save();
    cx.lineCap = 'round';
    cx.lineJoin = 'round';
    cx.beginPath();
    craftYarn.forEach((p, i) => (i ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y)));
    cx.shadowColor = 'rgba(72, 92, 36, 0.2)';
    cx.shadowBlur = 6;
    cx.shadowOffsetY = 3;
    cx.strokeStyle = 'rgba(72, 92, 42, 0.55)';
    cx.lineWidth = 10.5;
    cx.stroke();
    cx.shadowColor = 'transparent';
    cx.strokeStyle = craftColor;
    cx.lineWidth = 8;
    cx.stroke();
    cx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    cx.setLineDash([2, 3.5]);
    cx.lineWidth = 1.2;
    cx.stroke();
    cx.setLineDash([]);

    const tip = craftYarn[craftYarn.length - 1];
    const prev = craftYarn[Math.max(0, craftYarn.length - 4)];
    cx.translate(tip.x, tip.y);
    cx.rotate(Math.atan2(tip.y - prev.y, tip.x - prev.x) + Math.PI / 2);
    cx.fillStyle = '#e7f2c4';
    cx.strokeStyle = craftColor;
    cx.lineWidth = 1.2;
    cx.beginPath();
    cx.moveTo(0, -18);
    cx.bezierCurveTo(14, 3, 7, 12, 0, 13);
    cx.bezierCurveTo(-7, 12, -14, 3, 0, -18);
    cx.fill();
    cx.stroke();
    cx.restore();
  }

  cx.restore();

  const pct = Math.min(1, len / MIN_YARN_LEN);
  $('#craftMeter').style.width = `${Math.round(pct * 100)}%`;
  $('#undoCraft').disabled = !craftHistory.length;

  const done = len >= MIN_YARN_LEN;
  $('#craftProgressVal').textContent = done ? '完成 ✓' : `${Math.round(pct * 100)}%`;

  const nextBtn = $('#craftNextBtn');
  const wasDisabled = nextBtn.disabled;
  nextBtn.disabled = !done;
  nextBtn.classList.toggle('pulse', done);
  nextBtn.textContent = done ? '去扎花束 ▸' : '🔒 绕好解锁';
  if (done && wasDisabled) sfx.clear();
}

function getCraftPoint(e) {
  const r = craftCanvas.getBoundingClientRect();
  return {
    x: Math.max(16, Math.min(CRAFT_W - 16, ((e.clientX - r.left) * CRAFT_W) / r.width)),
    y: Math.max(32, Math.min(CRAFT_H - 18, ((e.clientY - r.top) * CRAFT_H) / r.height)),
  };
}

function moveNeedle(e) {
  const r = $('.craft-frame').getBoundingClientRect();
  $('#craftNeedle').style.left = `${e.clientX - r.left}px`;
  $('#craftNeedle').style.top = `${e.clientY - r.top}px`;
}

craftCanvas.onpointerdown = (e) => {
  craftHistory.push(structuredClone(craftYarn));
  if (craftHistory.length > 15) craftHistory.shift();
  craftDrawing = true;
  craftCanvas.setPointerCapture(e.pointerId);
  craftYarn = [getCraftPoint(e)];
  $('#craftNeedle').hidden = false;
  moveNeedle(e);
  renderCraft();
};

craftCanvas.onpointermove = (e) => {
  if (!craftDrawing) return;
  const p = getCraftPoint(e);
  const prev = craftYarn[craftYarn.length - 1];
  if (Math.hypot(p.x - prev.x, p.y - prev.y) > 2) craftYarn.push(p);
  moveNeedle(e);
  renderCraft();
};

function stopCraftDraw() {
  if (!craftDrawing) return;
  craftDrawing = false;
  $('#craftNeedle').hidden = true;
  renderCraft();
}
craftCanvas.onpointerup = stopCraftDraw;
craftCanvas.onpointercancel = stopCraftDraw;

$('#undoCraft').onclick = () => {
  if (!craftHistory.length) return;
  sfx.click();
  craftYarn = craftHistory.pop();
  renderCraft();
};

$('#clearCraft').onclick = () => {
  sfx.click();
  craftHistory.push(structuredClone(craftYarn));
  craftYarn = [];
  renderCraft();
};

$('#skipCraftBtn').onclick = () => {
  sfx.click();
  goToStep(5);
};

$('#craftNextBtn').onclick = () => {
  if ($('#craftNextBtn').disabled) return;
  sfx.click();
  state.customYarn = structuredClone(craftYarn);
  state.customYarnColor = craftColor;
  const existing = state.flowers.find((f) => f.yarn);
  if (existing) {
    existing.yarn = structuredClone(craftYarn);
    existing.yarnColor = craftColor;
  }
  rebuildCustomYarnAssetCard();
  goToStep(5);
};

/* ==================== 花束与海报渲染引擎（支持开放花房工作台透明模式 + 海报成礼模式） ==================== */
const BW = 600;
const BH = 800;
const STUDIO_LIFT_Y = -42;

function drawPath(c, fn, fill, stroke) {
  c.beginPath();
  fn(c);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.stroke();
  }
}

function wrapText(c, text, x, y, max, lineH, maxLines = 3) {
  const lines = [''];
  for (const ch of text) {
    const n = lines.length - 1;
    if (c.measureText(lines[n] + ch).width > max && lines[n]) {
      if (lines.length >= maxLines) {
        lines[n] = lines[n].slice(0, -1) + '…';
        break;
      }
      lines.push(ch);
    } else {
      lines[n] += ch;
    }
  }
  lines.forEach((l, i) => c.fillText(l, x, y + i * lineH));
}

function flowerBox(f) {
  const scale = f.s * (f._popScale || 1);
  const w = 290 * scale;
  return { w, h: w, x: -w / 2, y: -w / 2 };
}

function getHandleWorldPositions(f) {
  const w = 290 * f.s;
  const hx = Math.max(46, w / 2 - 26);
  const hy = Math.max(46, w / 2 - 20);
  const rad = (f.r * Math.PI) / 180;
  const toWorld = (lx, ly) => ({
    x: f.x + lx * Math.cos(rad) - ly * Math.sin(rad),
    y: f.y + lx * Math.sin(rad) + ly * Math.cos(rad),
  });
  return {
    hx,
    hy,
    top: toWorld(-hx, -hy),
    del: toWorld(hx, -hy),
    rot: toWorld(hx, hy),
  };
}

function drawCustomYarnStem(c, f) {
  const pts = f.yarn;
  if (!pts || pts.length < 2) return;
  const scale = f.s * (f._popScale || 1);
  const sz = 285 * scale;
  c.save();
  c.translate(-sz / 2, -sz / 2);
  c.scale(sz / CRAFT_W, sz / CRAFT_H);
  const p = new Path2D();
  pts.forEach((v, i) => (i ? p.lineTo(v.x, v.y) : p.moveTo(v.x, v.y)));
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.shadowColor = 'rgba(64, 86, 32, 0.22)';
  c.shadowBlur = 5;
  c.shadowOffsetY = 3;
  c.strokeStyle = 'rgba(72, 94, 40, 0.55)';
  c.lineWidth = 11;
  c.stroke(p);
  c.shadowColor = 'transparent';
  c.strokeStyle = f.yarnColor || '#96c246';
  c.lineWidth = 8.2;
  c.stroke(p);
  c.strokeStyle = 'rgba(255, 255, 255, 0.58)';
  c.lineWidth = 1.2;
  c.setLineDash([2, 3.5]);
  c.stroke(p);
  c.setLineDash([]);

  const tip = pts[pts.length - 1];
  const prev = pts[Math.max(0, pts.length - 4)];
  c.translate(tip.x, tip.y);
  c.rotate(Math.atan2(tip.y - prev.y, tip.x - prev.x) + Math.PI / 2);
  drawPath(
    c,
    (ctx2) => {
      ctx2.moveTo(0, -20);
      ctx2.bezierCurveTo(16, 4, 8, 13, 0, 14);
      ctx2.bezierCurveTo(-8, 13, -16, 4, 0, -20);
    },
    '#e6f3c2'
  );
  c.restore();
}

function drawFlowerStem(c, f) {
  c.save();
  c.translate(f.x, f.y);
  c.rotate((f.r * Math.PI) / 180);
  if (f.yarn?.length) {
    drawCustomYarnStem(c, f);
    c.restore();
    return;
  }
  const b = flowerBox(f);
  c.shadowColor = 'rgba(74, 42, 104, 0.15)';
  c.shadowBlur = 10;
  c.shadowOffsetY = 5;
  const img = flowerImgs[f.t];
  if (img && img.complete) c.drawImage(img, b.x, b.y, b.w, b.h);
  c.restore();
}

function drawPaper(c, front = false) {
  c.save();
  c.shadowColor = 'rgba(84, 46, 122, 0.14)';
  c.shadowBlur = 14;
  c.shadowOffsetY = 6;
  if (!front) {
    drawPath(
      c,
      (p) => {
        p.moveTo(134, 437);
        p.bezierCurveTo(180, 430, 222, 439, 290, 481);
        p.lineTo(405, 427);
        p.lineTo(459, 463);
        p.lineTo(354, 665);
        p.lineTo(274, 701);
        p.lineTo(224, 641);
        p.closePath();
      },
      state.paper
    );
    drawPath(
      c,
      (p) => {
        p.moveTo(138, 448);
        p.lineTo(202, 433);
        p.lineTo(329, 608);
        p.lineTo(261, 673);
        p.closePath();
      },
      'rgba(255, 255, 255, 0.8)'
    );
  } else {
    drawPath(
      c,
      (p) => {
        p.moveTo(151, 485);
        p.bezierCurveTo(210, 496, 255, 538, 303, 570);
        p.bezierCurveTo(350, 524, 396, 496, 446, 484);
        p.lineTo(355, 678);
        p.bezierCurveTo(327, 688, 302, 704, 276, 710);
        p.lineTo(232, 644);
        p.closePath();
      },
      state.paper
    );
    c.shadowColor = 'transparent';
    drawPath(
      c,
      (p) => {
        p.moveTo(151, 485);
        p.bezierCurveTo(204, 512, 247, 560, 303, 595);
        p.lineTo(276, 710);
        p.lineTo(232, 644);
        p.closePath();
      },
      'rgba(255, 255, 255, 0.34)'
    );
    drawPath(
      c,
      (p) => {
        p.moveTo(446, 484);
        p.bezierCurveTo(405, 535, 367, 602, 355, 678);
        p.lineTo(326, 688);
        p.lineTo(303, 595);
        p.closePath();
      },
      'rgba(92, 46, 132, 0.06)'
    );
    if (state.pattern) {
      c.save();
      drawPath(c, (p) => {
        p.moveTo(151, 485);
        p.lineTo(303, 570);
        p.lineTo(446, 484);
        p.lineTo(355, 678);
        p.lineTo(276, 710);
        p.lineTo(232, 644);
        p.closePath();
      });
      c.clip();
      c.lineWidth = 1.2;
      for (let i = 0; i < 7; i++) {
        drawPath(
          c,
          (p) => {
            p.moveTo(125, 547 + i * 17);
            p.bezierCurveTo(225, 499 + i * 17, 299, 615 + i * 17, 410, 548 + i * 17);
          },
          null,
          'rgba(255, 255, 255, 0.56)'
        );
      }
      c.restore();
    }
    drawPath(
      c,
      (p) => {
        p.moveTo(303, 570);
        p.lineTo(276, 710);
      },
      null,
      'rgba(255, 255, 255, 0.62)'
    );
  }
  c.restore();
}

function drawRibbon(c) {
  c.save();
  c.translate(303, 616);
  c.rotate(-0.1);
  c.shadowColor = 'rgba(72, 36, 108, 0.18)';
  c.shadowBlur = 6;
  c.shadowOffsetY = 3;
  drawPath(
    c,
    (p) => {
      p.moveTo(-30, 0);
      p.lineTo(-55, 77);
      p.lineTo(-30, 65);
      p.lineTo(-17, 82);
      p.lineTo(8, 5);
      p.closePath();
    },
    state.ribbon
  );
  drawPath(
    c,
    (p) => {
      p.moveTo(5, 0);
      p.lineTo(29, 70);
      p.lineTo(40, 53);
      p.lineTo(61, 61);
      p.lineTo(28, -4);
      p.closePath();
    },
    state.ribbon
  );
  drawPath(
    c,
    (p) => {
      p.moveTo(0, 0);
      p.bezierCurveTo(-105, -79, -103, 24, -4, 12);
      p.bezierCurveTo(95, 38, 113, -63, 0, 0);
    },
    state.ribbon
  );
  c.shadowColor = 'transparent';
  drawPath(c, (p) => p.roundRect(-12, -7, 27, 24, 7), state.ribbon);
  c.restore();
}

function drawGiftTag(c) {
  const tag = state.landmark || 0;
  c.save();
  c.translate(368, 636);
  c.rotate(0.11);
  c.shadowColor = 'rgba(74, 36, 110, 0.14)';
  c.shadowBlur = 7;
  drawPath(c, (p) => p.roundRect(-30, -14, 65, 88, 6), '#ffffff');
  c.shadowColor = 'transparent';
  c.strokeStyle = '#d7c4eb';
  c.lineWidth = 1;
  c.stroke();

  c.strokeStyle = '#b49bc9';
  c.beginPath();
  c.moveTo(-20, -13);
  c.quadraticCurveTo(-25, -46, -62, -26);
  c.stroke();

  const im = landmarkImages[tag];
  if (im && im.complete && im.naturalHeight) {
    const h = tag === 1 ? 44 : 34;
    const w = (h * im.naturalWidth) / im.naturalHeight;
    c.drawImage(im, -w / 2 + 3, 2, w, h);
  }
  c.fillStyle = '#5c2b86';
  c.textAlign = 'center';
  c.font = '600 7.5px "PingFang SC", sans-serif';
  c.fillText(['蒜都相聚', '古塔寄福', '蒜田丰收'][tag], 3, 57);
  c.fillStyle = '#9a84b2';
  c.font = '5.5px Georgia';
  c.fillText('JINXIANG', 3, 66);
  c.restore();
}

function drawPosterFooterWithQR(c) {
  c.save();
  c.shadowColor = 'rgba(84, 44, 122, 0.08)';
  c.shadowBlur = 12;
  c.shadowOffsetY = 3;
  drawPath(c, (p) => p.roundRect(28, 718, 544, 66, 14), 'rgba(255, 255, 255, 0.92)');
  c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(150, 108, 192, 0.2)';
  c.lineWidth = 1;
  c.stroke();

  const senderLabel = state.sender ? `来自 ${state.sender} 的亲手定制` : '来自好友亲手定制的金乡蒜礼';
  c.textAlign = 'left';
  c.fillStyle = '#522178';
  c.font = '600 12px "PingFang SC", sans-serif';
  c.fillText(`${senderLabel}  ·  祝你胜蒜在握`, 44, 742);

  c.fillStyle = '#7d6694';
  c.font = '9.5px "PingFang SC", sans-serif';
  c.fillText('金乡大蒜节线上送福小程序 · 微信扫码拆开蒜礼或亲手回赠一束', 44, 761);

  c.fillStyle = '#82ad34';
  c.font = '700 8.5px Georgia, "PingFang SC", sans-serif';
  c.fillText('JINXIANG GARLIC FESTIVAL · PARTICIPATORY SOCIAL GIFT', 44, 775);

  const qx = 504;
  const qy = 722;
  const qSize = 58;
  drawPath(c, (p) => p.roundRect(qx, qy, qSize, qSize, 8), '#ffffff', '#e6d8f4');

  const pad = 5;
  const cell = (qSize - pad * 2) / QR_SIZE;
  c.fillStyle = '#8b54c2';
  for (let r = 0; r < QR_SIZE; r++) {
    for (let col = 0; col < QR_SIZE; col++) {
      if (QR_MATRIX[r][col]) {
        c.fillRect(qx + pad + col * cell, qy + pad + r * cell, cell + 0.25, cell + 0.25);
      }
    }
  }

  drawPath(c, (p) => p.roundRect(qx + 20, qy + 20, 18, 18, 4), '#ffffff');
  if (festivalLogo.complete && festivalLogo.naturalWidth) {
    c.drawImage(festivalLogo, 0, 0, 66, 69, qx + 21.5, qy + 21.5, 15, 15);
  }
  c.restore();
}

function drawSelectionHandles(c, f) {
  const h = getHandleWorldPositions(f);

  c.save();
  c.translate(f.x, f.y);
  c.rotate((f.r * Math.PI) / 180);
  c.strokeStyle = 'rgba(110, 56, 157, 0.78)';
  c.lineWidth = 2.2;
  c.setLineDash([6, 5]);
  c.beginPath();
  c.roundRect(-h.hx, -h.hy, h.hx * 2, h.hy * 2, 14);
  c.stroke();
  c.setLineDash([]);
  c.restore();

  const drawBadge = (pt, bg, symbol) => {
    c.save();
    c.translate(pt.x, pt.y);
    c.shadowColor = 'rgba(64, 28, 98, 0.24)';
    c.shadowBlur = 7;
    c.shadowOffsetY = 2;
    c.fillStyle = bg;
    c.beginPath();
    c.arc(0, 0, 17, 0, Math.PI * 2);
    c.fill();
    c.shadowColor = 'transparent';
    c.lineWidth = 2.4;
    c.strokeStyle = '#ffffff';
    c.stroke();
    c.fillStyle = '#ffffff';
    c.font = '700 15px "PingFang SC", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(symbol, 0, 0.5);
    c.restore();
  };

  drawBadge(h.top, '#7c42af', '↑');
  drawBadge(h.del, '#e45d7b', '×');
  drawBadge(h.rot, '#8cbe3f', '↻');
}

function renderBouquetToCanvas(targetCanvas, opts = {}) {
  if (!assetsReady) return;
  const { showSelection = false, showFooter = true, studioTransparent = false } = opts;

  const c = targetCanvas.getContext('2d');
  c.save();
  c.setTransform(targetCanvas.width / BW, 0, 0, targetCanvas.height / BH, 0, 0);
  c.clearRect(0, 0, BW, BH);

  // 开放工作台模式（第5关扎花束 & 第8关包扎）：背景完全透明，花束带木桌接触投影直接立在阳光花房里！
  if (studioTransparent) {
    c.save();
    c.translate(0, STUDIO_LIFT_Y);
    // 紫韵工作台柔和接触阴影
    c.fillStyle = 'rgba(104, 62, 152, 0.13)';
    c.beginPath();
    c.ellipse(298, 704, 132, 24, 0, 0, Math.PI * 2);
    c.fill();

    drawPaper(c, false);
    state.flowers.forEach((f) => drawFlowerStem(c, f));
    drawPaper(c, true);
    drawRibbon(c);
    drawGiftTag(c);

    if (showSelection && selectedStem >= 0 && state.flowers[selectedStem]) {
      drawSelectionHandles(c, state.flowers[selectedStem]);
    }
    c.restore();
    c.restore();
    return;
  }

  // 海报卡片模式（第6、7、9关及灵感缩略图）
  c.fillStyle = state.bg;
  c.fillRect(0, 0, BW, BH);

  const centerGlow = c.createRadialGradient(300, 390, 10, 300, 390, 390);
  centerGlow.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  centerGlow.addColorStop(0.65, 'rgba(255, 255, 255, 0.35)');
  centerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  c.fillStyle = centerGlow;
  c.fillRect(0, 0, BW, BH);

  c.save();
  c.fillStyle = 'rgba(205, 174, 245, 0.2)';
  c.beginPath();
  c.ellipse(555, 310, 200, 300, 0.32, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = 'rgba(196, 232, 138, 0.24)';
  c.beginPath();
  c.ellipse(65, 675, 250, 145, -0.28, 0, Math.PI * 2);
  c.fill();

  c.globalAlpha = 0.18;
  if (fieldArt.complete) c.drawImage(fieldArt, 382, 560, 198, 200);
  c.restore();

  if (festivalLogo.complete) c.drawImage(festivalLogo, 32, 24, 140, 35);
  c.textAlign = 'right';
  c.fillStyle = '#8b73a3';
  c.font = '600 8.5px Georgia';
  c.fillText('GARLIC BLOOM · HANDCRAFTED BLESSING', 568, 44);

  c.textAlign = 'center';
  c.fillStyle = '#4e1f76';
  c.font = '700 30px "Noto Serif SC", "Songti SC", serif';
  c.fillText(state.headline || HEADLINES[0], 300, 100);

  const toStr = `To：${state.recipient || '正在努力的你'}`;
  c.font = '600 12px "PingFang SC", sans-serif';
  const pillW = Math.max(126, c.measureText(toStr).width + 28);
  drawPath(c, (p) => p.roundRect(300 - pillW / 2, 115, pillW, 24, 12), 'rgba(241, 231, 252, 0.9)');
  c.fillStyle = '#683494';
  c.fillText(toStr, 300, 131);

  c.fillStyle = '#6d5782';
  c.font = '13.5px "PingFang SC", sans-serif';
  wrapText(c, state.message, 300, 163, 436, 21, 3);

  const bouquetLiftY = showFooter ? -8 : 8;
  c.save();
  c.translate(0, bouquetLiftY);
  drawPaper(c, false);
  state.flowers.forEach((f) => drawFlowerStem(c, f));
  drawPaper(c, true);
  drawRibbon(c);
  drawGiftTag(c);
  c.restore();

  if (showFooter) {
    drawPosterFooterWithQR(c);
  }

  c.restore();
}

function renderStandaloneBouquet(targetCanvas) {
  if (!assetsReady || !targetCanvas) return;
  const c = targetCanvas.getContext('2d');
  const W = 520;
  const H = 520;
  c.save();
  c.setTransform(targetCanvas.width / W, 0, 0, targetCanvas.height / H, 0, 0);
  c.clearRect(0, 0, W, H);

  const savedFlowers = state.flowers;
  if (!savedFlowers.length) {
    state.flowers = BOUQUET_PRESETS[0].flowers;
  }
  c.translate(-40, -235);
  drawPaper(c, false);
  state.flowers.forEach((f) => drawFlowerStem(c, f));
  drawPaper(c, true);
  drawRibbon(c);
  drawGiftTag(c);
  state.flowers = savedFlowers;

  c.restore();
}

/* ==================== 阶段 2B & 3：花房木工作台扎花束 / 选包装 / 写祝福 ==================== */
const bouquetCanvas = $('#bouquetCanvas');
let selectedStem = -1;
let arrangeHistory = [];
let stemDrag = null;
let stemTransform = null;
let arrangeUIInited = false;

const BOUQUET_PRESETS = [
  {
    name: '胜蒜在握',
    paper: PALETTES.paper[0],
    ribbon: PALETTES.ribbon[0],
    bg: PALETTES.bg[0],
    landmark: 0,
    flowers: [
      { t: 5, x: 224, y: 458, s: 1.16, r: -34 },
      { t: 5, x: 374, y: 462, s: 1.12, r: 35 },
      { t: 2, x: 320, y: 406, s: 1.08, r: 12 },
      { t: 1, x: 236, y: 448, s: 0.96, r: -22 },
      { t: 1, x: 364, y: 468, s: 0.9, r: 26 },
      { t: 0, x: 294, y: 492, s: 1.12, r: -5 },
    ],
  },
  {
    name: '春芽丰收',
    paper: PALETTES.paper[2],
    ribbon: PALETTES.ribbon[1],
    bg: PALETTES.bg[1],
    landmark: 2,
    flowers: [
      { t: 5, x: 218, y: 460, s: 1.16, r: -36 },
      { t: 5, x: 380, y: 465, s: 1.12, r: 36 },
      { t: 3, x: 256, y: 418, s: 1.08, r: -16 },
      { t: 2, x: 340, y: 424, s: 1.02, r: 18 },
      { t: 0, x: 266, y: 495, s: 1.08, r: -12 },
      { t: 0, x: 334, y: 504, s: 0.96, r: 13 },
    ],
  },
  {
    name: '金榜好蒜',
    paper: PALETTES.paper[1],
    ribbon: PALETTES.ribbon[3],
    bg: PALETTES.bg[2],
    landmark: 1,
    flowers: [
      { t: 5, x: 220, y: 458, s: 1.14, r: -35 },
      { t: 3, x: 362, y: 432, s: 1.08, r: 24 },
      { t: 1, x: 288, y: 412, s: 1.15, r: -6 },
      { t: 1, x: 234, y: 486, s: 0.92, r: -26 },
      { t: 0, x: 312, y: 498, s: 1.1, r: 8 },
      { t: 1, x: 368, y: 494, s: 0.88, r: 32 },
    ],
  },
  {
    name: '蜜桃福礼',
    paper: PALETTES.paper[3],
    ribbon: PALETTES.ribbon[2],
    bg: PALETTES.bg[3],
    landmark: 0,
    flowers: [
      { t: 5, x: 224, y: 462, s: 1.14, r: -32 },
      { t: 4, x: 374, y: 456, s: 1.04, r: 22 },
      { t: 2, x: 294, y: 404, s: 1.15, r: 4 },
      { t: 2, x: 236, y: 444, s: 0.96, r: -22 },
      { t: 3, x: 348, y: 416, s: 1.02, r: 20 },
      { t: 0, x: 302, y: 496, s: 1.12, r: -4 },
    ],
  },
];

function switchArrangePane(name) {
  $$('#arrangeDockTabs button').forEach((b) => b.classList.toggle('active', b.dataset.pane === name));
  $$('#scene-5 .dock-pane').forEach((p) => (p.hidden = p.id !== `pane-${name}`));
}

function pushArrangeHistory() {
  arrangeHistory.push(JSON.stringify(state));
  if (arrangeHistory.length > 25) arrangeHistory.shift();
  $('#undoArrangeBtn').disabled = false;
}

function animateNewStemPop(stemObj) {
  const start = performance.now();
  const dur = 240;
  function frame(now) {
    const t = Math.min(1, (now - start) / dur);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    stemObj._popScale = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    if (currentStep === 5) {
      renderBouquetToCanvas(bouquetCanvas, { showSelection: true, showFooter: false, studioTransparent: true });
    }
    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      delete stemObj._popScale;
      if (currentStep === 5) {
        renderBouquetToCanvas(bouquetCanvas, { showSelection: true, showFooter: false, studioTransparent: true });
      }
    }
  }
  requestAnimationFrame(frame);
}

function rebuildCustomYarnAssetCard() {
  const grid = $('#assetGrid');
  if (!grid) return;
  const old = grid.querySelector('.custom-yarn-card');
  if (old) old.remove();
  if (!state.customYarn?.length) return;

  const btn = document.createElement('button');
  btn.className = 'asset-card custom-yarn-card';
  btn.innerHTML = `<div class="yarn-mini-icon">🧶</div><span>我的绕线</span><i>+</i>`;
  btn.onclick = () => {
    if (state.flowers.length >= 18) return toast('花束已经很丰盛啦，拖动微调位置吧');
    pushArrangeHistory();
    const newStem = {
      t: 3,
      x: 250 + Math.random() * 100,
      y: 410 + Math.random() * 70,
      s: 1.0,
      r: Math.round(Math.random() * 28 - 14),
      yarn: structuredClone(state.customYarn),
      yarnColor: state.customYarnColor,
    };
    state.flowers.push(newStem);
    selectedStem = state.flowers.length - 1;
    sfx.pluck(1);
    refreshArrange();
    animateNewStemPop(newStem);
  };
  grid.prepend(btn);
}

function initArrangeControls() {
  if (arrangeUIInited) return;
  arrangeUIInited = true;

  $$('#arrangeDockTabs button').forEach((btn) => {
    btn.onclick = () => {
      sfx.click();
      switchArrangePane(btn.dataset.pane);
    };
  });

  const grid = $('#assetGrid');
  FLOWER_NAMES.forEach((name, i) => {
    const btn = document.createElement('button');
    btn.className = 'asset-card';
    btn.innerHTML = `<img src="${resolveAsset(`assets/flower-${i}.png`)}" alt=""><span>${name}</span><i>+</i>`;
    btn.onclick = () => {
      if (state.flowers.length >= 18) return toast('花束已经很丰盛啦，拖动微调位置吧');
      pushArrangeHistory();
      const newStem = {
        t: i,
        x: 245 + Math.random() * 110,
        y: 410 + Math.random() * 80,
        s: 0.98,
        r: Math.round(Math.random() * 34 - 17),
      };
      state.flowers.push(newStem);
      selectedStem = state.flowers.length - 1;
      sfx.pluck(1);
      refreshArrange();
      animateNewStemPop(newStem);
    };
    grid.append(btn);
  });
  rebuildCustomYarnAssetCard();

  Object.entries(PALETTES).forEach(([key, colors]) => {
    const targetId = key === 'paper' ? '#paperColors' : key === 'ribbon' ? '#ribbonColors' : '#bgColors';
    colors.forEach((color) => {
      const b = document.createElement('button');
      b.className = 'swatch';
      b.style.setProperty('--color', color);
      b.dataset.color = color;
      b.onclick = () => {
        sfx.click();
        state[key] = color;
        syncArrangeSwatches();
        renderBouquetToCanvas($('#wrapPreviewCanvas'), { showSelection: false, showFooter: true });
      };
      $(targetId).append(b);
    });
  });

  ['蒜都相聚', '古塔寄福', '蒜田丰收'].forEach((name, i) => {
    const b = document.createElement('button');
    b.className = 'landmark-btn';
    b.innerHTML = `<img src="${landmarkImages[i].src}" alt=""><span>${name}</span>`;
    b.onclick = () => {
      sfx.click();
      state.landmark = i;
      syncArrangeSwatches();
      renderBouquetToCanvas($('#wrapPreviewCanvas'), { showSelection: false, showFooter: true });
      toast(`已挂上「${name}」金乡礼签`);
    };
    $('#landmarkChoices').append(b);
  });

  $('#patternToggle').onchange = (e) => {
    sfx.click();
    state.pattern = e.target.checked;
    renderBouquetToCanvas($('#wrapPreviewCanvas'), { showSelection: false, showFooter: true });
  };

  $('#wrapNextBtn').onclick = () => {
    sfx.click();
    goToStep(7);
  };
  $('#jumpToNoteTab').onclick = () => {
    sfx.click();
    goToStep(7);
  };
  $('#backToWrapTab').onclick = () => {
    sfx.click();
    goToStep(6);
  };

  HEADLINES.forEach((hl) => {
    const b = document.createElement('button');
    b.textContent = hl;
    b.className = state.headline === hl ? 'active' : '';
    b.onclick = () => {
      sfx.click();
      state.headline = hl;
      $$('#headlineChips button').forEach((v) => v.classList.toggle('active', v === b));
      renderBouquetToCanvas($('#notePreviewCanvas'), { showSelection: false, showFooter: true });
    };
    $('#headlineChips').append(b);
  });

  QUOTES.forEach((q, idx) => {
    const b = document.createElement('button');
    b.textContent = `✦ 金句${idx + 1}：${q.slice(0, 14)}…`;
    b.onclick = () => {
      sfx.click();
      state.message = q;
      $('#messageInput').value = q;
      renderBouquetToCanvas($('#notePreviewCanvas'), { showSelection: false, showFooter: true });
    };
    $('#quoteChips').append(b);
  });

  $('#recipientInput').oninput = (e) => {
    state.recipient = e.target.value;
    renderBouquetToCanvas($('#notePreviewCanvas'), { showSelection: false, showFooter: true });
  };
  $('#messageInput').oninput = (e) => {
    state.message = e.target.value;
    renderBouquetToCanvas($('#notePreviewCanvas'), { showSelection: false, showFooter: true });
  };
  $('#senderInput').oninput = (e) => {
    state.sender = e.target.value;
    renderBouquetToCanvas($('#notePreviewCanvas'), { showSelection: false, showFooter: true });
  };

  $('#noteNextBtn').onclick = () => {
    sfx.click();
    goToStep(8);
  };

  $('#sizeRange').oninput = (e) => {
    if (selectedStem < 0) return;
    state.flowers[selectedStem].s = Number(e.target.value);
    renderBouquetToCanvas(bouquetCanvas, { showSelection: true, showFooter: false, studioTransparent: true });
  };
  $('#angleRange').oninput = (e) => {
    if (selectedStem < 0) return;
    state.flowers[selectedStem].r = Number(e.target.value);
    renderBouquetToCanvas(bouquetCanvas, { showSelection: true, showFooter: false, studioTransparent: true });
  };

  $('#layerTopBtn').onclick = () => {
    if (selectedStem < 0 || selectedStem >= state.flowers.length - 1) return;
    sfx.click();
    pushArrangeHistory();
    state.flowers.push(state.flowers.splice(selectedStem, 1)[0]);
    selectedStem = state.flowers.length - 1;
    refreshArrange();
  };
  $('#layerUpBtn').onclick = () => {
    if (selectedStem < 0 || selectedStem >= state.flowers.length - 1) return;
    sfx.click();
    pushArrangeHistory();
    [state.flowers[selectedStem], state.flowers[selectedStem + 1]] = [
      state.flowers[selectedStem + 1],
      state.flowers[selectedStem],
    ];
    selectedStem += 1;
    refreshArrange();
  };
  $('#layerDownBtn').onclick = () => {
    if (selectedStem <= 0) return;
    sfx.click();
    pushArrangeHistory();
    [state.flowers[selectedStem], state.flowers[selectedStem - 1]] = [
      state.flowers[selectedStem - 1],
      state.flowers[selectedStem],
    ];
    selectedStem -= 1;
    refreshArrange();
  };
  $('#layerBottomBtn').onclick = () => {
    if (selectedStem <= 0) return;
    sfx.click();
    pushArrangeHistory();
    state.flowers.unshift(state.flowers.splice(selectedStem, 1)[0]);
    selectedStem = 0;
    refreshArrange();
  };

  $('#rewireYarnBtn').onclick = () => {
    sfx.click();
    goToStep(4);
  };

  $('#removeStemBtn').onclick = () => {
    if (selectedStem < 0) return;
    sfx.click();
    pushArrangeHistory();
    state.flowers.splice(selectedStem, 1);
    selectedStem = -1;
    refreshArrange();
  };

  $('#undoArrangeBtn').onclick = () => {
    if (!arrangeHistory.length) return;
    sfx.click();
    state = JSON.parse(arrangeHistory.pop());
    selectedStem = -1;
    rebuildCustomYarnAssetCard();
    syncArrangeSwatches();
    refreshArrange();
  };

  $('#arrangeNextBtn').onclick = () => {
    if ($('#arrangeNextBtn').disabled) return;
    sfx.click();
    selectedStem = -1;
    goToStep(6);
  };
}

let presetsBuilt = false;
function renderPresetGallery() {
  const grid = $('#presetGrid');
  if (!grid || !assetsReady) return;
  if (!presetsBuilt) {
    presetsBuilt = true;
    grid.replaceChildren();
    BOUQUET_PRESETS.forEach((preset) => {
      const btn = document.createElement('button');
      btn.className = 'preset-card';
      const cv = document.createElement('canvas');
      cv.width = 240;
      cv.height = 200;
      const label = document.createElement('span');
      label.textContent = preset.name;
      btn.append(cv, label);
      btn.onclick = () => {
        sfx.pluck(2);
        pushArrangeHistory();
        state.flowers = structuredClone(preset.flowers);
        if (state.customYarn?.length) {
          state.flowers.push({
            t: 3,
            x: 340,
            y: 418,
            s: 0.98,
            r: 14,
            yarn: structuredClone(state.customYarn),
            yarnColor: state.customYarnColor,
          });
        }
        state.paper = preset.paper;
        state.ribbon = preset.ribbon;
        state.bg = preset.bg;
        state.landmark = preset.landmark;
        selectedStem = state.flowers.length - 1;
        syncArrangeSwatches();
        refreshArrange();
        toast(`已套用「${preset.name}」灵感搭配！`);
      };
      grid.append(btn);
    });
  }

  const temp = document.createElement('canvas');
  temp.width = BW;
  temp.height = BH;
  const savedState = state;
  const cards = $$('#presetGrid .preset-card canvas');
  BOUQUET_PRESETS.forEach((preset, idx) => {
    const cv = cards[idx];
    if (!cv) return;
    state = {
      ...savedState,
      flowers: preset.flowers,
      paper: preset.paper,
      ribbon: preset.ribbon,
      bg: preset.bg,
      landmark: preset.landmark,
      pattern: true,
    };
    renderBouquetToCanvas(temp, { showSelection: false, showFooter: false });
    const tctx = cv.getContext('2d');
    tctx.clearRect(0, 0, cv.width, cv.height);
    tctx.drawImage(temp, 60, 265, 480, 410, 0, 0, cv.width, cv.height);
  });
  state = savedState;
}

function syncArrangeSwatches() {
  $$('.swatch').forEach((b) => {
    const pid = b.parentElement.id;
    const key = pid === 'paperColors' ? 'paper' : pid === 'ribbonColors' ? 'ribbon' : 'bg';
    b.classList.toggle('active', state[key] === b.dataset.color);
  });
  $$('.landmark-btn').forEach((b, i) => b.classList.toggle('active', state.landmark === i));
  $$('#headlineChips button').forEach((b) => b.classList.toggle('active', b.textContent === state.headline));
  $('#patternToggle').checked = state.pattern;
  $('#recipientInput').value = state.recipient;
  $('#messageInput').value = state.message;
  $('#senderInput').value = state.sender;
}

function setupArrangeScene() {
  initArrangeControls();
  rebuildCustomYarnAssetCard();
  if (state.flowers.length === 0) {
    state.flowers = [
      { t: 0, x: 286, y: 488, s: 1.08, r: -6 },
      {
        t: 3,
        x: 342,
        y: 422,
        s: 1.0,
        r: 12,
        yarn: state.customYarn ? structuredClone(state.customYarn) : null,
        yarnColor: state.customYarnColor,
      },
    ];
    selectedStem = 1;
  }
  arrangeHistory = [];
  switchArrangePane('materials');
  syncArrangeSwatches();
  renderPresetGallery();
  refreshArrange();
}

function setupWrapScene() {
  initArrangeControls();
  syncArrangeSwatches();
  renderBouquetToCanvas($('#wrapPreviewCanvas'), { showSelection: false, showFooter: true });
}

function setupNoteScene() {
  initArrangeControls();
  syncArrangeSwatches();
  renderBouquetToCanvas($('#notePreviewCanvas'), { showSelection: false, showFooter: true });
}

function refreshArrange() {
  renderBouquetToCanvas(bouquetCanvas, { showSelection: true, showFooter: false, studioTransparent: true });
  const f = state.flowers[selectedStem];
  $('#stemControls').hidden = !f;
  $('#noStemTip').hidden = !!f;
  $('#selectedName').textContent = f
    ? `选中：${f.yarn ? '手绕毛线蒜薹' : FLOWER_NAMES[f.t]}（拖右下 ↻ 旋转缩放，点 × 删除）`
    : '点下方卡片添花材放到木桌上，满 4 枝解锁礼签';

  if (f) {
    $('#sizeRange').value = f.s;
    $('#angleRange').value = f.r;
    const isTop = selectedStem >= state.flowers.length - 1;
    const isBottom = selectedStem <= 0;
    $('#layerTopBtn').disabled = isTop;
    $('#layerUpBtn').disabled = isTop;
    $('#layerDownBtn').disabled = isBottom;
    $('#layerBottomBtn').disabled = isBottom;
  }

  const count = state.flowers.length;
  const unlocked = count >= 4;
  $('#stemStatusLabel').textContent = unlocked ? `已扎 ${count} 枝花材 ✓` : `已放 ${count} / 4 枝花材`;
  $('#undoArrangeBtn').disabled = !arrangeHistory.length;

  const nextBtn = $('#arrangeNextBtn');
  const wasDisabled = nextBtn.disabled;
  nextBtn.disabled = !unlocked;
  nextBtn.classList.toggle('pulse', unlocked);
  nextBtn.textContent = unlocked ? '去定礼签 ▸' : `🔒 再添 ${4 - count} 枝`;
  if (unlocked && wasDisabled) sfx.clear();
}

function bouquetPoint(e) {
  const r = bouquetCanvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * BW) / r.width,
    y: ((e.clientY - r.top) * BH) / r.height - STUDIO_LIFT_Y,
  };
}

function hitStem(p, f) {
  const a = (-f.r * Math.PI) / 180;
  const dx = p.x - f.x;
  const dy = p.y - f.y;
  const x = dx * Math.cos(a) - dy * Math.sin(a);
  const y = dx * Math.sin(a) + dy * Math.cos(a);
  const w = 290 * f.s;
  return Math.abs(x) < w * 0.4 && Math.abs(y) < w * 0.46;
}

bouquetCanvas.onpointerdown = (e) => {
  const p = bouquetPoint(e);

  if (selectedStem >= 0 && state.flowers[selectedStem]) {
    const cur = state.flowers[selectedStem];
    const h = getHandleWorldPositions(cur);
    const hitR = 27;

    if (Math.hypot(p.x - h.del.x, p.y - h.del.y) <= hitR) {
      sfx.click();
      pushArrangeHistory();
      state.flowers.splice(selectedStem, 1);
      selectedStem = -1;
      refreshArrange();
      toast('已取下该花材');
      return;
    }

    if (Math.hypot(p.x - h.top.x, p.y - h.top.y) <= hitR) {
      sfx.click();
      if (selectedStem < state.flowers.length - 1) {
        pushArrangeHistory();
        state.flowers.push(state.flowers.splice(selectedStem, 1)[0]);
        selectedStem = state.flowers.length - 1;
        refreshArrange();
      }
      toast('已移到最上层');
      return;
    }

    if (Math.hypot(p.x - h.rot.x, p.y - h.rot.y) <= hitR + 4) {
      pushArrangeHistory();
      stemTransform = {
        startDist: Math.max(24, Math.hypot(p.x - cur.x, p.y - cur.y)),
        startAngle: Math.atan2(p.y - cur.y, p.x - cur.x),
        initS: cur.s,
        initR: cur.r,
      };
      bouquetCanvas.setPointerCapture(e.pointerId);
      return;
    }
  }

  selectedStem = -1;
  if (p.y < 710) {
    for (let i = state.flowers.length - 1; i >= 0; i--) {
      if (hitStem(p, state.flowers[i])) {
        selectedStem = i;
        break;
      }
    }
  }
  if (selectedStem >= 0) {
    pushArrangeHistory();
    const f = state.flowers[selectedStem];
    stemDrag = { dx: p.x - f.x, dy: p.y - f.y };
    bouquetCanvas.setPointerCapture(e.pointerId);
  }
  refreshArrange();
};

bouquetCanvas.onpointermove = (e) => {
  if (selectedStem < 0 || !state.flowers[selectedStem]) return;
  const p = bouquetPoint(e);
  const f = state.flowers[selectedStem];

  if (stemTransform) {
    const dist = Math.max(20, Math.hypot(p.x - f.x, p.y - f.y));
    const ang = Math.atan2(p.y - f.y, p.x - f.x);
    let deltaDeg = ((ang - stemTransform.startAngle) * 180) / Math.PI;
    while (deltaDeg > 180) deltaDeg -= 360;
    while (deltaDeg < -180) deltaDeg += 360;

    f.s = Math.max(0.55, Math.min(1.45, Number((stemTransform.initS * (dist / stemTransform.startDist)).toFixed(2))));
    f.r = Math.max(-75, Math.min(75, Math.round(stemTransform.initR + deltaDeg)));
    $('#sizeRange').value = f.s;
    $('#angleRange').value = f.r;
    renderBouquetToCanvas(bouquetCanvas, { showSelection: true, showFooter: false, studioTransparent: true });
    return;
  }

  if (stemDrag) {
    f.x = Math.max(85, Math.min(515, p.x - stemDrag.dx));
    f.y = Math.max(210, Math.min(565, p.y - stemDrag.dy));
    renderBouquetToCanvas(bouquetCanvas, { showSelection: true, showFooter: false, studioTransparent: true });
  }
};

function stopStemPointer() {
  stemDrag = null;
  stemTransform = null;
}
bouquetCanvas.onpointerup = stopStemPointer;
bouquetCanvas.onpointercancel = stopStemPointer;

/* ==================== 阶段 4A（步骤 8）：木桌开放包扎仪式 + 盖章与礼花 ==================== */
let foldedSides = new Set();
let tiedSides = new Set();

function setupRitualScene() {
  foldedSides.clear();
  tiedSides.clear();
  renderBouquetToCanvas($('#ritualCanvas'), { showSelection: false, showFooter: false, studioTransparent: true });

  $$('.fold-sheet').forEach((el) => {
    el.classList.remove('folded');
    el.style.transform = '';
    el.style.setProperty('--wrap-color', state.paper);
    el.querySelector('span').textContent = el.classList.contains('left') ? '拖向中间 →' : '← 拖向中间';
  });
  $$('.ribbon-handle').forEach((el) => {
    el.classList.remove('tied');
    el.style.transform = '';
  });
  $$('.loop-target').forEach((el) => el.classList.remove('done'));

  $('#foldTarget').hidden = false;
  $('#ribbonGame').hidden = true;
  $('#finishedBow').hidden = true;
  $('#ritualStamp').hidden = true;
  $('#ritualCard').hidden = true;

  $('#ritualTitle').textContent = '在手作台上折起包装纸';
  $('#ritualBadge').textContent = '0 / 2';
  $('#ritualHint').textContent = '把左右两片包装纸拖向中间（或直接轻点）';

  const nextBtn = $('#ritualNextBtn');
  nextBtn.disabled = true;
  nextBtn.classList.remove('pulse');
  nextBtn.textContent = '🔒 待包扎';
}

function doFold(side) {
  if (foldedSides.has(side)) return;
  foldedSides.add(side);
  sfx.pluck(foldedSides.size);
  const el = $(side === 'left' ? '#foldLeft' : '#foldRight');
  el.style.transform = '';
  el.classList.add('folded');
  $('#ritualBadge').textContent = `${foldedSides.size} / 2`;

  if (foldedSides.size === 2) {
    $('#ritualTitle').textContent = '拉起丝带系蝴蝶结';
    $('#ritualBadge').textContent = '0 / 2';
    $('#ritualHint').textContent = '把两端丝带拉到虚线圈里（或直接轻点）';
    setTimeout(() => {
      $('#foldTarget').hidden = true;
      $('#ribbonGame').hidden = false;
    }, 420);
  }
}

function doTie(side) {
  if (tiedSides.has(side)) return;
  tiedSides.add(side);
  sfx.pluck(tiedSides.size + 1);
  $(side === 'left' ? '#tieLeft' : '#tieRight').classList.add('tied');
  $(`.loop-target.${side}`).classList.add('done');
  $('#ritualBadge').textContent = `${tiedSides.size} / 2`;

  if (tiedSides.size === 2) {
    $('#ritualTitle').textContent = '胜蒜成礼，好事成双！';
    $('#ritualBadge').textContent = '完成 ✓';
    $('#ritualHint').textContent = '蝴蝶结系好了，点击右侧生成高清海报！';
    $('#finishedBow').hidden = false;
    $('#ritualStamp').hidden = false;
    $('#revealMessage').textContent = state.message || QUOTES[0];
    setTimeout(() => {
      $('#ritualCard').hidden = false;
      const r = $('#ritualStage').getBoundingClientRect();
      sparkle($('#ritualStage'), r.width / 2, r.height / 2, 14);
      launchConfetti(42);
      sfx.fanfare();
      const nextBtn = $('#ritualNextBtn');
      nextBtn.disabled = false;
      nextBtn.classList.add('pulse');
      nextBtn.textContent = '生成海报 ✧';
    }, 420);
  }
}

function bindRitualDrag(el, kind, side) {
  let start = null;
  let moved = false;
  el.onpointerdown = (e) => {
    start = { x: e.clientX, y: e.clientY };
    moved = false;
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove = (e) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) > 6) moved = true;
    if (kind === 'fold') {
      el.style.transform = `translateX(${Math.max(-90, Math.min(90, dx))}px) rotate(${side === 'left' ? -10 : 10}deg)`;
    } else {
      el.style.transform = `translate(${dx}px, ${dy}px)`;
    }
  };
  el.onpointerup = (e) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    if (kind === 'fold') {
      if (!moved || (side === 'left' ? dx > 30 : dx < -30)) doFold(side);
      else toast('再往中间拖一点，或直接轻点');
    } else {
      const targetRect = $(`.loop-target.${side}`).getBoundingClientRect();
      const near =
        Math.abs(e.clientX - (targetRect.left + targetRect.width / 2)) < 90 &&
        Math.abs(e.clientY - (targetRect.top + targetRect.height / 2)) < 90;
      if (!moved || near) doTie(side);
      else toast('把丝带拉进虚线圈，或直接轻点');
    }
    el.style.transform = '';
    start = null;
  };
  el.onpointercancel = () => {
    el.style.transform = '';
    start = null;
  };
}

bindRitualDrag($('#foldLeft'), 'fold', 'left');
bindRitualDrag($('#foldRight'), 'fold', 'right');
bindRitualDrag($('#tieLeft'), 'tie', 'left');
bindRitualDrag($('#tieRight'), 'tie', 'right');

$('#ritualNextBtn').onclick = () => {
  if ($('#ritualNextBtn').disabled) return;
  sfx.click();
  goToStep(9);
};

/* ==================== 阶段 4B（步骤 9）：成礼海报、分享弹层与「好友拆礼」社交闭环 ==================== */
let latestPosterUrl = '';
let latestPosterBlob = null;

function buildShareCaption() {
  return `送你一束我亲手扎的金乡好运蒜花，${state.headline || HEADLINES[0]}\n送给 ${state.recipient || '正在努力的你'}：「${state.message}」\n#胜蒜在握 #蒜你有福 #金乡大蒜节`;
}

function setupResultScene() {
  renderBouquetToCanvas($('#posterCanvas'), { showSelection: false, showFooter: true });
}

function preparePosterImage() {
  return new Promise((resolve) => {
    try {
      const out = document.createElement('canvas');
      out.width = 1500;
      out.height = 2000;
      renderBouquetToCanvas(out, { showSelection: false, showFooter: true });
      const dataUrl = out.toDataURL('image/png');
      latestPosterUrl = dataUrl;
      out.toBlob((blob) => {
        latestPosterBlob = blob;
        resolve(dataUrl);
      }, 'image/png');
    } catch {
      resolve('');
    }
  });
}

function openUnpackPreview() {
  sfx.click();
  const rec = state.recipient || '正在努力的你';
  const snd = state.sender || '关心你的好友';
  const hl = state.headline || HEADLINES[0];
  const msg = state.message || QUOTES[0];

  $('#unpackBubbleTitle').textContent = `${snd} 送你一束亲手扎的金乡蒜花：${hl}`;
  $('#unpackToLabel').textContent = `To：${rec}`;
  $('#unpackFromLabel').textContent = `来自 ${snd} 亲手为你扎的一束胜蒜花`;
  $('#unpackHeadlineText').textContent = hl;
  $('#unpackCardTo').textContent = `送给 ${rec}：`;
  $('#unpackCardMsg').textContent = msg;
  $('#unpackCardFrom').textContent = `—— 来自 ${snd} · 金乡大蒜节手作`;

  $('#unpackSealedView').hidden = false;
  $('#unpackOpenedView').hidden = true;
  $('#unpackOverlay').hidden = false;
}

function triggerUnpackGift() {
  sfx.fanfare();
  launchConfetti(44);
  $('#unpackSealedView').hidden = true;
  $('#unpackOpenedView').hidden = false;
  renderStandaloneBouquet($('#unpackBouquetCanvas'));
}

$('#openUnpackBtn').onclick = openUnpackPreview;
$('#triggerUnpackBtn').onclick = (e) => {
  e.stopPropagation();
  triggerUnpackGift();
};
$('#giftEnvelopeCard').onclick = triggerUnpackGift;

$('#closeUnpackBtn').onclick = () => {
  sfx.click();
  $('#unpackOverlay').hidden = true;
};
$('#backToPosterFromUnpack').onclick = () => {
  sfx.click();
  $('#unpackOverlay').hidden = true;
};
$('#viralMakeOwnBtn').onclick = () => {
  sfx.click();
  $('#unpackOverlay').hidden = true;
  state = createInitialState();
  maxPhaseUnlocked = 1;
  goToStep(1);
  toast('已开启新花束制作，亲手回赠好友一束胜蒜花吧！');
};

$('#openShareBtn').onclick = async () => {
  sfx.click();
  const url = await preparePosterImage();
  if (url) {
    $('#sharePosterImg').src = url;
    $('#shareThumbImg').src = url;
  }
  $('#shareOverlay').hidden = false;
};

$('#closeShareBtn').onclick = () => {
  sfx.click();
  $('#shareOverlay').hidden = true;
};

$('#shareOverlay').onclick = (e) => {
  if (e.target === $('#shareOverlay') || e.target === $('.share-poster-stage')) {
    $('#shareOverlay').hidden = true;
  }
};

async function handleChannelShare(channelName) {
  sfx.click();
  const caption = buildShareCaption();
  try {
    await navigator.clipboard.writeText(caption);
  } catch {}

  if (latestPosterBlob && navigator.canShare) {
    try {
      const file = new File([latestPosterBlob], '金乡丰收蒜礼海报.png', { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: '金乡蒜礼手作室',
          text: caption,
        });
        return;
      }
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }

  if (channelName === 'wechat') {
    toast('已复制祝福文案！长按上方海报即可转发微信好友');
  } else {
    toast('已复制朋友圈文案！长按上方海报保存后即可发圈');
  }
}

$('#shareWechatBtn').onclick = () => handleChannelShare('wechat');
$('#shareMomentsBtn').onclick = () => handleChannelShare('moments');

$('#downloadPosterBtn').onclick = async () => {
  sfx.click();
  const isInAppWebView = /MicroMessenger|QQ\/|MQQBrowser/i.test(navigator.userAgent);
  if (isInAppWebView) {
    toast('请直接长按上方高清海报，选择「保存到相册」');
    return;
  }
  try {
    if (!latestPosterBlob) await preparePosterImage();
    const blobUrl = latestPosterBlob ? URL.createObjectURL(latestPosterBlob) : latestPosterUrl;
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = '金乡丰收蒜礼海报.png';
    a.click();
    if (latestPosterBlob) setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
    toast('高清蒜礼海报已开始下载！');
  } catch {
    toast('长按或右键上方海报即可保存到相册');
  }
};

$('#copyCopyBtn').onclick = async () => {
  sfx.click();
  try {
    await navigator.clipboard.writeText(buildShareCaption());
    toast('走心分享文案已复制！');
  } catch {
    toast('复制失败，可手动截屏分享');
  }
};

/* ==================== 顶栏直白按钮：游戏说明 | 回到主页 & 音乐开关 ==================== */
function enterStudio() {
  syncAudioButtons();
  if (bgmEnabled) startBgm();
  sfx.click();
  const overlay = $('#welcomeOverlay');
  overlay.classList.add('closing');
  setTimeout(() => {
    overlay.hidden = true;
    overlay.classList.remove('closing');
    syncSpatialEnv();
  }, 300);
}

$('#enterWithMusicBtn').onclick = enterStudio;

function toggleBgm() {
  bgmEnabled = !bgmEnabled;
  if (bgmEnabled) startBgm();
  syncAudioButtons();
}

$('#bgmToggle').onclick = toggleBgm;
$('#quickBgmBtn').onclick = toggleBgm;
$('#coverBgmBtn').onclick = toggleBgm;

$('#sfxToggle').onclick = () => {
  sfxEnabled = !sfxEnabled;
  if (sfxEnabled) sfx.click();
  syncAudioButtons();
};

function openGuide() {
  sfx.click();
  $('#guideModal').hidden = false;
}

$('#guideBtn').onclick = openGuide;
$('#coverGuideBtn').onclick = openGuide;

$('#closeGuideBtn').onclick = () => {
  sfx.click();
  $('#guideModal').hidden = true;
};

$('#wxHomeBtn').onclick = () => {
  sfx.click();
  $('#welcomeOverlay').hidden = false;
  syncSpatialEnv();
};

function restartGame() {
  sfx.click();
  $('#guideModal').hidden = true;
  state = createInitialState();
  maxPhaseUnlocked = 1;
  rebuildCustomYarnAssetCard();
  $('#welcomeOverlay').hidden = false;
  goToStep(1);
  syncSpatialEnv();
}

$('#playAgainBtn').onclick = restartGame;
$('#restartBtn').onclick = restartGame;

/* ==================== 初始化 ==================== */
initSpatialAtmosphere();
goToStep(1);
syncAudioButtons();
syncSpatialEnv();

Promise.all([...flowerImgs, festivalLogo, fieldArt, ...landmarkImages].map((im) => im.decode().catch(() => {}))).then(() => {
  assetsReady = true;
  if (currentStep === 5) {
    renderPresetGallery();
    refreshArrange();
  } else if (currentStep === 6) {
    setupWrapScene();
  } else if (currentStep === 7) {
    setupNoteScene();
  } else if (currentStep === 9) {
    setupResultScene();
  }
});
