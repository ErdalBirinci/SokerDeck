/* ══════════════════════════════════════════════════════════════
   SokerDeck — a roguelike deckbuilder about glucose waves
   Vanilla JS · no dependencies · localStorage progress
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ───────────────────────── constants ───────────────────────── */
  const SAVE_RUN = 'sokerideck.run.v1';
  const SAVE_META = 'sokerideck.meta.v1';

  const BASE_HP = 72;
  const BASE_INSULIN = 3;
  const BASE_DRAW = 5;
  const HAND_LIMIT = 10;
  const HYPO_DAMAGE = 6;
  const WEAK_AMOUNT = 5;

  const RARITY_WEIGHT = { starter: 1.2, common: 2.1, uncommon: 1.15, rare: 0.6 };

  /* ───────────────────────── cards ───────────────────────── */
  const CARD_DEFS = {
    /* ── starter ── */
    rapidBolus: {
      name: 'Rapid-Acting Bolus', cost: 1, type: 'attack', rarity: 'starter', icon: '💉',
      desc: 'Deal 6 damage.',
      play() { attackEnemy(6); }
    },
    wait15: {
      name: '15-Minute Wait', cost: 1, type: 'skill', rarity: 'starter', icon: '⏳',
      desc: 'Gain 6 Buffer. Your next Attack this turn deals +5 damage.',
      play() { gainBlock(6); G.waitBonus += 5; }
    },
    juiceShield: {
      name: 'Fruit Juice Shield', cost: 1, type: 'skill', rarity: 'starter', icon: '🧃',
      desc: 'Gain 9 Buffer. Clear all Hypo Risk.',
      play() { gainBlock(9); clearHypo(); }
    },
    basalTemp: {
      name: 'Basal Temp Reduction', cost: 1, type: 'power', rarity: 'starter', icon: '🌡️',
      desc: 'Power — take 1 less damage from every source.',
      play() { G.basal += 1; }
    },

    /* ── common ── */
    correction: {
      name: 'Correction Dose', cost: 1, type: 'attack', rarity: 'common', icon: '🎯',
      desc: 'Deal 4 damage. Gain 1 Insulin Sensitivity.',
      play() { attackEnemy(4, { noSensitivity: true }); G.sensitivity += 1; }
    },
    sugarFree: {
      name: 'Sugar-Free Swap', cost: 1, type: 'attack', rarity: 'common', icon: '🥗',
      desc: 'Deal 5 damage. Gain 3 Buffer.',
      play() { attackEnemy(5); gainBlock(3); }
    },
    dessertRefusal: {
      name: 'Dessert Refusal', cost: 1, type: 'skill', rarity: 'common', icon: '🙅',
      desc: 'Gain 7 Buffer. Draw 1 card.',
      play() { gainBlock(7); drawCards(1); }
    },
    preBolus: {
      name: 'Pre-Bolus', cost: 0, type: 'skill', rarity: 'common', icon: '🕐',
      desc: 'Your next Attack this turn deals +4 damage.',
      play() { G.preBolus += 4; }
    },
    walkItOff: {
      name: 'Walk It Off', cost: 1, type: 'attack', rarity: 'common', icon: '🚶',
      desc: 'Deal 5 damage. Gain 4 Buffer.',
      play() { attackEnemy(5); gainBlock(4); }
    },
    waterFlush: {
      name: 'Water Flush', cost: 1, type: 'skill', rarity: 'common', icon: '💧',
      desc: 'Gain 4 Buffer. Draw 1 card.',
      play() { gainBlock(4); drawCards(1); }
    },
    glucoseTabs: {
      name: 'Glucose Tablets', cost: 1, type: 'skill', rarity: 'common', icon: '🍬',
      desc: 'Clear all Hypo Risk. Heal 6 Stability.',
      play() { clearHypo(); heal(6); }
    },

    /* ── uncommon ── */
    stackedBolus: {
      name: 'Stacked Bolus', cost: 2, type: 'attack', rarity: 'uncommon', icon: '🔥',
      desc: 'Deal 15 damage. Gain 1 Hypo Risk.', hypo: 1,
      play() { attackEnemy(15); }
    },
    pumpBurst: {
      name: 'Insulin Pump Burst', cost: 2, type: 'attack', rarity: 'uncommon', icon: '⚡',
      desc: 'Deal 7 damage twice.',
      play() { attackEnemy(7, { hits: 2 }); }
    },
    slowRelease: {
      name: 'Slow-Release Insulin', cost: 2, type: 'attack', rarity: 'uncommon', icon: '🐢',
      desc: 'Deal 8 damage. Weaken: the enemy\'s next attack deals 5 less.',
      play() { attackEnemy(8); weakenEnemy(); }
    },
    hypoGuard: {
      name: 'Hypo Guard', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🛡️',
      desc: 'Prevent the next 2 Hypo Risk.',
      play() { G.hypoShield += 2; }
    },
    cinnamon: {
      name: 'Cinnamon Trick', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🌿',
      desc: 'Gain 2 Insulin Sensitivity.',
      play() { G.sensitivity += 2; }
    },
    stressRelief: {
      name: 'Stress Relief', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🧘',
      desc: 'The enemy loses 3 Strength. Draw 1 card.',
      play() { drainEnemyStrength(3); drawCards(1); }
    },
    sleepIn: {
      name: 'Sleep In', cost: 0, type: 'skill', rarity: 'uncommon', icon: '😴',
      desc: 'Gain 1 Insulin. Exhaust.', exhaust: true,
      play() { G.insulin += 1; }
    },
    doubleCheck: {
      name: 'Double Check', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🔁',
      desc: 'Draw 2 cards.',
      play() { drawCards(2); }
    },

    /* ── rare ── */
    fastingFocus: {
      name: 'Fasting Focus', cost: 2, type: 'attack', rarity: 'rare', icon: '🔍',
      desc: 'Deal 5 damage plus 3 per Insulin Sensitivity.',
      play() { attackEnemy(5 + G.sensitivity * 3, { noSensitivity: true }); }
    },
    eveningWalk: {
      name: 'Evening Walk', cost: 2, type: 'skill', rarity: 'rare', icon: '🌆',
      desc: 'Gain 11 Buffer. Heal 3 Stability.',
      play() { gainBlock(11); heal(3); }
    },
    ketoneFlush: {
      name: 'Ketone Flush', cost: 2, type: 'skill', rarity: 'rare', icon: '🧪',
      desc: 'Heal 10 Stability. Clear all Hypo Risk. Exhaust.', exhaust: true,
      play() { heal(10); clearHypo(); }
    },
    monitor: {
      name: 'Continuous Monitor', cost: 1, type: 'power', rarity: 'rare', icon: '📈',
      desc: 'Power — gain 1 Insulin Sensitivity at the start of each turn.',
      play() { G.monitorStacks += 1; }
    },
    basalBolus: {
      name: 'Basal Bolus', cost: 0, type: 'attack', rarity: 'rare', icon: '🩸',
      desc: 'Deal 3 damage. Draw 1 card.',
      play() { attackEnemy(3); drawCards(1); }
    }
  };

  /* ───────────────────────── talents ───────────────────────── */
  const TALENTS = {
    sens: { name: 'Insulin Sensitivity +1', icon: '🎯', art: 'correction', desc: 'Start every combat with 1 Insulin Sensitivity.' },
    insulin: { name: 'Larger Bolus Supply', icon: '💉', art: 'rapidBolus', desc: '+1 Insulin at the start of every turn.' },
    vigor: { name: 'Thicker Baseline', icon: '❤️', art: 'juiceShield', desc: '+12 max Stability, and heal 12 now.' },
    monitorT: { name: 'Continuous Monitor', icon: '📈', art: 'monitor', desc: 'Draw 1 extra card each turn.' },
    hypoTol: { name: 'Hypo Tolerance', icon: '🍬', art: 'glucoseTabs', desc: 'Hypo Risk only triggers at 4 stacks.' },
    dessert: { name: 'Dessert Resistance', icon: '🛡️', art: 'dessertRefusal', desc: 'Start every combat with 6 Buffer.' },
    recovery: { name: 'Fast Metabolism', icon: '🌿', art: 'eveningWalk', desc: 'Heal 4 Stability after every wave.' },
    bolster: { name: 'Bolus Mastery', icon: '💥', art: 'stackedBolus', desc: 'Attack cards deal +2 damage.' },
    rest: { name: 'Deep Sleep', icon: '😴', art: 'sleepIn', desc: 'Heal 2 Stability at the end of each turn.' }
  };

  /* ───────────────────────── enemies ───────────────────────── */
  const ENEMIES = {
    jog: {
      name: 'Daybreak Jog', icon: '🏃', tag: 'Morning Wave', hp: 16,
      pattern: [
        { t: 'atk', d: 5, label: 'Side Stitch' },
        { t: 'atk', d: 4, hits: 2, label: 'Hill Sprint' },
        { t: 'def', b: 4, label: 'Second Wind' }
      ],
      onDefeat: { heal: 8, text: 'You finish the run. Legs burning, glucose steady.' }
    },
    donut: {
      name: '10 AM Donut', icon: '🍩', tag: 'Office Wave', hp: 22,
      pattern: [
        { t: 'atk', d: 8, label: 'Sugar Glaze' },
        { t: 'atk', d: 5, label: 'Crumb Spray' },
        { t: 'def', b: 6, label: 'Frosting' }
      ]
    },
    meeting: {
      name: 'Stressful Meeting', icon: '😤', tag: 'Cortisol Wave', hp: 28,
      pattern: [
        { t: 'atk', d: 6, label: 'Cortisol Spike' },
        { t: 'buff', s: 3, label: 'Rising Stress' },
        { t: 'atk', d: 13, label: 'Deadline' }
      ]
    },
    latte: {
      name: 'Caramel Latte', icon: '☕', tag: 'Afternoon Wave', hp: 32,
      pattern: [
        { t: 'atk', d: 6, hits: 2, label: 'Sugar Rush' },
        { t: 'def', b: 8, label: 'Milk Froth' },
        { t: 'atk', d: 15, label: 'Double Shot' }
      ]
    },
    pizza: {
      name: 'Late-Night Fatty Pizza', icon: '🍕', tag: 'Night Wave', hp: 42,
      pattern: [
        { t: 'atk', d: 11, label: 'Grease Bomb' },
        { t: 'atk', d: 6, hits: 2, label: 'Cheese Pull' },
        { t: 'buff', s: 3, label: 'Slow Digestion' }
      ]
    },
    cake: {
      name: 'Birthday Cake Buffet', icon: '🎂', tag: 'Final Wave', hp: 116, boss: true,
      pattern: [
        { t: 'atk', d: 11, label: 'Candle Blow' },
        { t: 'atk', d: 8, hits: 3, label: 'Frosting Barrage' },
        { t: 'buff', s: 3, label: 'Sugar Overload' },
        { t: 'atk', d: 23, label: 'The Last Slice' }
      ]
    }
  };

  /* ───────────────────────── day map ───────────────────────── */
  const NODES = [
    { kind: 'combat', enemy: 'jog', time: '06:40', title: 'Daybreak Jog' },
    { kind: 'combat', enemy: 'donut', time: '10:15', title: '10 AM Donut' },
    { kind: 'combat', enemy: 'meeting', time: '13:00', title: 'Stressful Meeting' },
    { kind: 'rest', time: '15:30', title: 'Afternoon Break' },
    { kind: 'combat', enemy: 'latte', time: '18:20', title: 'Caramel Latte' },
    { kind: 'combat', enemy: 'pizza', time: '21:45', title: 'Late-Night Fatty Pizza' },
    { kind: 'combat', enemy: 'cake', time: '23:30', title: 'Birthday Cake Buffet', boss: true }
  ];

  const STARTER_DECK = [
    'rapidBolus', 'rapidBolus', 'rapidBolus', 'rapidBolus',
    'wait15', 'wait15', 'wait15',
    'juiceShield', 'juiceShield',
    'basalTemp'
  ];

  /* ───────────────────────── photographic art ───────────────────────── */
  /* Cards without an entry here keep their emoji glyph. */
  const ART = {
    player: 'assets/player.jpg',
    hero: 'assets/hero.jpg',
    enemies: {
      jog: 'assets/enemies/jog.jpg',
      donut: 'assets/enemies/donut.jpg',
      meeting: 'assets/enemies/meeting.jpg',
      latte: 'assets/enemies/latte.jpg',
      pizza: 'assets/enemies/pizza.jpg',
      cake: 'assets/enemies/cake.jpg'
    },
    cards: {
      rapidBolus: 'assets/cards/rapidBolus.jpg',
      wait15: 'assets/cards/wait15.jpg',
      juiceShield: 'assets/cards/juiceShield.jpg',
      basalTemp: 'assets/cards/basalTemp.jpg',
      correction: 'assets/cards/correction.jpg',
      sugarFree: 'assets/cards/sugarFree.jpg',
      dessertRefusal: 'assets/cards/dessertRefusal.jpg',
      preBolus: 'assets/cards/preBolus.jpg',
      walkItOff: 'assets/cards/walkItOff.jpg',
      waterFlush: 'assets/cards/waterFlush.jpg',
      glucoseTabs: 'assets/cards/glucoseTabs.jpg',
      stackedBolus: 'assets/cards/stackedBolus.jpg',
      pumpBurst: 'assets/cards/pumpBurst.jpg',
      slowRelease: 'assets/cards/slowRelease.jpg',
      hypoGuard: 'assets/cards/hypoGuard.jpg',
      cinnamon: 'assets/cards/cinnamon.jpg',
      stressRelief: 'assets/cards/stressRelief.jpg',
      sleepIn: 'assets/cards/sleepIn.jpg',
      doubleCheck: 'assets/cards/doubleCheck.jpg',
      fastingFocus: 'assets/cards/fastingFocus.jpg',
      eveningWalk: 'assets/cards/eveningWalk.jpg',
      ketoneFlush: 'assets/cards/ketoneFlush.jpg',
      monitor: 'assets/cards/monitor.jpg',
      basalBolus: 'assets/cards/basalBolus.jpg'
    }
  };

  const artImg = (src, alt) => '<img src="' + src + '" alt="' + esc(alt || '') + '" draggable="false">';
  const cardArtHtml = (id, def) => (ART.cards[id] ? artImg(ART.cards[id], def.name) : def.icon);
  const artThumb = (id, def, cls) => '<span class="' + cls + '">' + cardArtHtml(id, def) + '</span>';

  /* ───────────────────────── helpers ───────────────────────── */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = (n) => Math.floor(Math.random() * n);
  const pick = (arr) => arr[rand(arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  let uidCounter = 1;
  const nextUid = () => uidCounter++;

  /* ───────────────────────── state ───────────────────────── */
  let G = null;
  let MODAL_DISMISSIBLE = false;

  const hasTalent = (id) => !!G && G.talents.indexOf(id) >= 0;
  const insulinMax = () => BASE_INSULIN + (hasTalent('insulin') ? 1 : 0);
  const drawCount = () => BASE_DRAW + (hasTalent('monitorT') ? 1 : 0);
  const hypoLimit = () => (hasTalent('hypoTol') ? 4 : 3);
  const attackBonus = () => (hasTalent('bolster') ? 2 : 0);

  /* ───────────────────────── persistence ───────────────────────── */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked */ }
  }
  function loadMeta() {
    const m = readJSON(SAVE_META, null);
    return m && typeof m === 'object'
      ? { runs: m.runs || 0, wins: m.wins || 0, bestWave: m.bestWave || 0, tipsDone: !!m.tipsDone }
      : { runs: 0, wins: 0, bestWave: 0, tipsDone: false };
  }
  const saveMeta = (m) => writeJSON(SAVE_META, m);

  function snapshotRun() {
    return {
      v: 1,
      hp: G.hp, maxHp: G.maxHp,
      deck: G.deck.slice(),
      talents: G.talents.slice(),
      nodeIndex: G.nodeIndex,
      startedAt: G.startedAt
    };
  }
  function saveRun() { if (G && G.phase !== 'won' && G.phase !== 'over') writeJSON(SAVE_RUN, snapshotRun()); }
  function clearRunSave() { try { localStorage.removeItem(SAVE_RUN); } catch (e) { /* ignore */ } }
  function savedRun() {
    const s = readJSON(SAVE_RUN, null);
    if (!s || !Array.isArray(s.deck) || !s.deck.length) return null;
    if (typeof s.nodeIndex !== 'number' || s.nodeIndex >= NODES.length) return null;
    return s;
  }

  /* ───────────────────────── combat math ───────────────────────── */
  function aliveEnemy() {
    if (!G) return null;
    for (const e of G.enemies) if (e.hp > 0) return e;
    return null;
  }

  function enemyEl(e) {
    if (!e) return null;
    return document.querySelector('.enemy-unit[data-uid="' + e.uid + '"] .enemy-card');
  }
  const playerEl = () => $('#player-card');

  function floatOn(el, text, cls) {
    const fx = $('#fx-layer');
    if (!fx) return;
    const r = el ? el.getBoundingClientRect()
      : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    const d = document.createElement('div');
    d.className = 'float ' + (cls || 'dmg');
    d.textContent = text;
    d.style.left = (r.left + r.width / 2) + 'px';
    d.style.top = (r.top + r.height / 2) + 'px';
    fx.appendChild(d);
    setTimeout(() => d.remove(), 950);
  }

  function hitFx(el) {
    if (!el) return;
    el.classList.remove('hit-flash');
    void el.offsetWidth;
    el.classList.add('hit-flash');
    setTimeout(() => el.classList.remove('hit-flash'), 340);
  }

  function shakeScreen() {
    const s = $('#screen-game');
    if (!s) return;
    s.classList.remove('shake');
    void s.offsetWidth;
    s.classList.add('shake');
    setTimeout(() => s.classList.remove('shake'), 460);
  }

  function hurtFlash() {
    const bar = $('#p-hp-bar');
    if (bar) {
      bar.classList.remove('hurt');
      void bar.offsetWidth;
      bar.classList.add('hurt');
      setTimeout(() => bar.classList.remove('hurt'), 420);
    }
  }

  function dealEnemyDamage(e, amount) {
    if (!e || e.hp <= 0) return;
    let dmg = Math.max(0, Math.round(amount));
    if (e.block > 0) {
      const absorbed = Math.min(e.block, dmg);
      e.block -= absorbed;
      dmg -= absorbed;
      if (absorbed > 0) floatOn(enemyEl(e), '-' + absorbed, 'blk');
    }
    if (dmg > 0) {
      e.hp = Math.max(0, e.hp - dmg);
      const el = enemyEl(e);
      floatOn(el, '-' + dmg, dmg >= 18 ? 'crit' : 'dmg');
      hitFx(el);
    }
    render();
  }

  function attackEnemy(base, opts) {
    opts = opts || {};
    const e = aliveEnemy();
    if (!e) return;
    let per = base + attackBonus();
    if (!opts.noSensitivity) per += G.sensitivity;
    if (!opts.noBonus) {
      per += G.preBolus + G.waitBonus;
      G.preBolus = 0;
      G.waitBonus = 0;
    }
    const hits = opts.hits || 1;
    for (let i = 0; i < hits; i++) {
      if (e.hp <= 0) break;
      dealEnemyDamage(e, per);
    }
  }

  function damagePlayer(raw) {
    let dmg = Math.max(0, raw - G.basal);
    if (G.block > 0) {
      const absorbed = Math.min(G.block, dmg);
      G.block -= absorbed;
      dmg -= absorbed;
      if (absorbed > 0) floatOn(playerEl(), '-' + absorbed, 'blk');
    }
    if (dmg > 0) {
      G.hp = Math.max(0, G.hp - dmg);
      floatOn(playerEl(), '-' + dmg, 'dmg');
      shakeScreen();
      hurtFlash();
    }
    render();
  }

  function damagePlayerDirect(amount, reason) {
    G.hp = Math.max(0, G.hp - amount);
    floatOn(playerEl(), '-' + amount, 'dmg');
    shakeScreen();
    hurtFlash();
    const v = document.createElement('div');
    v.className = 'crash-vignette';
    $('#fx-layer').appendChild(v);
    setTimeout(() => v.remove(), 750);
    log(reason || 'You crash.', 'warn');
    render();
  }

  function gainBlock(n) {
    G.block += n;
    floatOn(playerEl(), '+' + n, 'blk');
    render();
  }

  function heal(n) {
    const before = G.hp;
    G.hp = Math.min(G.maxHp, G.hp + n);
    const gained = G.hp - before;
    if (gained > 0) floatOn(playerEl(), '+' + gained, 'heal');
    render();
  }

  function clearHypo() {
    G.hypo = 0;
    G.hypoShield = 0;
    render();
  }

  function addHypo(n) {
    if (G.hypoShield > 0) {
      const blocked = Math.min(G.hypoShield, n);
      G.hypoShield -= blocked;
      n -= blocked;
      if (blocked > 0) floatOn(playerEl(), 'GUARDED', 'blk');
    }
    if (n <= 0) { render(); return; }
    G.hypo += n;
    if (G.hypo >= hypoLimit()) {
      G.hypo = 0;
      damagePlayerDirect(HYPO_DAMAGE, 'Hypoglycemia! Too much insulin — you crash for ' + HYPO_DAMAGE + '.');
      toast('Hypoglycemia!', 'warn');
    } else {
      render();
    }
  }

  function weakAmount() { return WEAK_AMOUNT; }

  function weakenEnemy() {
    const e = aliveEnemy();
    if (!e) return;
    e.weak += 1;
    floatOn(enemyEl(e), 'SLOWED', 'blk');
    render();
  }

  function drainEnemyStrength(n) {
    const e = aliveEnemy();
    if (!e) return;
    e.str = Math.max(0, e.str - n);
    log(e.name + ' loses ' + n + ' Strength.');
    render();
  }

  function drawCards(n) {
    for (let i = 0; i < n; i++) {
      if (!G.drawPile.length) {
        if (!G.discardPile.length) break;
        G.drawPile = shuffle(G.discardPile);
        G.discardPile = [];
        log('Discard pile reshuffled into the draw pile.');
      }
      const card = G.drawPile.pop();
      if (G.hand.length >= HAND_LIMIT) { G.discardPile.push(card); continue; }
      G.hand.push(card);
    }
    render();
  }

  /* ───────────────────────── logging / toast ───────────────────────── */
  function log(text, cls) {
    if (!G) return;
    G.log.push({ text: text, cls: cls || '' });
    if (G.log.length > 40) G.log.shift();
    renderLog();
  }
  function renderLog() {
    const el = $('#log');
    if (!el || !G) return;
    el.innerHTML = G.log.slice(-7).map((l) => '<div class="l ' + l.cls + '">' + esc(l.text) + '</div>').join('');
  }
  function toast(text, cls) {
    const root = $('#toast-root');
    if (!root) return;
    const t = document.createElement('div');
    t.className = 'toast ' + (cls || '');
    t.textContent = text;
    root.appendChild(t);
    setTimeout(() => {
      t.style.transition = 'opacity .3s';
      t.style.opacity = '0';
      setTimeout(() => t.remove(), 320);
    }, 1200);
  }

  /* ───────────────────────── render ───────────────────────── */
  function render() {
    if (!G) return;
    renderHeader();
    renderEnemies();
    renderPlayer();
    renderHand();
    renderPiles();
  }

  function renderHeader() {
    const node = NODES[G.nodeIndex] || NODES[NODES.length - 1];
    const t = $('#hud-time'); if (t) t.textContent = node.time;
    const n = $('#hud-node');
    if (n) n.textContent = node.boss ? 'Final Wave' : 'Wave ' + (G.nodeIndex + 1) + ' / ' + NODES.length;
    const pips = $('#hud-pips');
    if (pips) {
      pips.innerHTML = NODES.map((nd, i) => {
        const cls = ['pip'];
        if (nd.boss) cls.push('boss');
        if (i < G.nodeIndex) cls.push('done');
        if (i === G.nodeIndex) cls.push('now');
        return '<span class="' + cls.join(' ') + '"></span>';
      }).join('');
    }
    const dc = $('#hud-deckcount'); if (dc) dc.textContent = G.deck.length;
    const tc = $('#hud-talentcount'); if (tc) tc.textContent = G.talents.length;
  }

  function intentHtml(e) {
    if (!e || e.hp <= 0 || !e.intent) return '';
    const it = e.intent;
    if (it.t === 'atk') {
      const per = Math.max(0, it.d + e.str - (e.weak > 0 ? weakAmount() : 0) - G.basal);
      const hits = it.hits || 1;
      return '<span class="int-ico">⚔️</span><b>' + per + (hits > 1 ? '×' + hits : '') + '</b>' +
        '<span class="int-label">' + esc(it.label || 'Attack') + '</span>';
    }
    if (it.t === 'def') {
      return '<span class="int-ico">🛡️</span><b>+' + it.b + '</b><span class="int-label">' + esc(it.label || 'Buffer') + '</span>';
    }
    return '<span class="int-ico">⬆️</span><b>+' + it.s + ' STR</b><span class="int-label">' + esc(it.label || 'Ramping') + '</span>';
  }

  function enemyMetaHtml(e) {
    let h = '';
    if (e.block > 0) h += '<span class="chip good">🛡️ <b>' + e.block + '</b></span>';
    if (e.str > 0) h += '<span class="chip danger">💪 <b>' + e.str + '</b></span>';
    if (e.weak > 0) h += '<span class="chip good">🐢 <b>' + e.weak + '</b></span>';
    return h;
  }

  function renderEnemies() {
    const col = $('#enemy-col');
    if (!col) return;
    col.innerHTML = '';
    G.enemies.forEach((e) => {
      const unit = document.createElement('div');
      unit.className = 'enemy-unit';
      unit.dataset.uid = e.uid;
      if (G.enemyIntroDone) unit.style.animation = 'none';
      unit.innerHTML =
        '<div class="intent">' + intentHtml(e) + '</div>' +
        '<div class="enemy-card' + (e.boss ? ' boss' : '') + (e.hp <= 0 ? ' dead' : '') + '">' +
          '<div class="enemy-art">' + (ART.enemies[e.key] ? artImg(ART.enemies[e.key], e.name) : e.icon) + '</div>' +
          '<div class="enemy-name">' + esc(e.name) + '</div>' +
          '<div class="enemy-tag">' + esc(e.tag) + '</div>' +
          '<div class="enemy-hpbar"><i style="width:' + clamp((e.hp / e.maxHp) * 100, 0, 100) + '%"></i>' +
            '<span>' + Math.max(0, e.hp) + ' / ' + e.maxHp + '</span></div>' +
          '<div class="enemy-meta">' + enemyMetaHtml(e) + '</div>' +
        '</div>';
      col.appendChild(unit);
    });
    G.enemyIntroDone = true;
  }

  function renderPlayer() {
    const el = $('#player-card');
    if (!el) return;
    const pct = clamp((G.hp / G.maxHp) * 100, 0, 100);
    const chips = [];
    if (G.sensitivity) chips.push('<span class="chip hot">🎯 <b>' + G.sensitivity + '</b> Sensitivity</span>');
    if (G.block) chips.push('<span class="chip good">🛡️ <b>' + G.block + '</b> Buffer</span>');
    if (G.basal) chips.push('<span class="chip good">🌡️ <b>' + G.basal + '</b> Basal</span>');
    if (G.hypo) chips.push('<span class="chip danger">🍬 <b>' + G.hypo + '/' + hypoLimit() + '</b> Hypo Risk</span>');
    if (G.hypoShield) chips.push('<span class="chip good">🛡️ <b>' + G.hypoShield + '</b> Guard</span>');
    if (G.preBolus) chips.push('<span class="chip hot">🕐 <b>+' + G.preBolus + '</b> Next Hit</span>');
    if (G.waitBonus) chips.push('<span class="chip hot">⏳ <b>+' + G.waitBonus + '</b> Wait Bonus</span>');

    el.innerHTML =
      '<div class="p-top">' +
        '<div class="avatar">' + artImg(ART.player, 'Your glucose meter') + '</div>' +
        '<div><div class="p-name">You</div><div class="p-sub">Day ' + (G.dayNum || 1) + ' · ' + esc(NODES[G.nodeIndex].time) + '</div></div>' +
      '</div>' +
      '<div>' +
        '<div class="hp-row"><span>Stability</span><b>' + G.hp + ' / ' + G.maxHp + '</b></div>' +
        '<div class="hpbar' + (pct <= 30 ? ' low' : '') + '" id="p-hp-bar"><i style="width:' + pct + '%"></i></div>' +
      '</div>' +
      '<div class="chips">' + (chips.join('') || '<span class="chip">No active effects</span>') + '</div>';
  }

  function renderHand() {
    const hand = $('#hand');
    if (!hand) return;
    const existing = new Set();
    hand.querySelectorAll('.card').forEach((c) => existing.add(c.dataset.card));

    hand.innerHTML = '';
    const n = G.hand.length;

    /* Keep the hand inside its column: overlap cards until they fit. */
    const cardW = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cw')) || 132;
    const narrow = window.innerWidth <= 640;
    const avail = hand.clientWidth || hand.parentElement.clientWidth || 0;
    let overlap = 0;
    if (n > 1 && avail > 0 && n * cardW > avail) {
      overlap = Math.ceil((n * cardW - avail) / (n - 1));
      overlap = Math.min(overlap, Math.max(0, cardW - 40));
    }

    G.hand.forEach((inst, i) => {
      const def = CARD_DEFS[inst.id];
      if (!def) return;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'card type-' + def.type + (def.cost > G.insulin ? ' unplayable' : '') +
        (G.selected === inst.uid ? ' is-selected' : '');
      el.dataset.card = inst.uid;
      const step = narrow ? 2.1 : 3.4;
      const arc = narrow ? 1.1 : 2.1;
      el.style.setProperty('--rot', ((i - (n - 1) / 2) * step).toFixed(2) + 'deg');
      el.style.setProperty('--ty', (Math.pow(Math.abs(i - (n - 1) / 2), 2) * arc).toFixed(1) + 'px');
      if (i > 0 && overlap) el.style.marginLeft = (-overlap) + 'px';
      el.style.zIndex = String(10 + i);
      if (existing.has(String(inst.uid))) el.style.animation = 'none';
      el.setAttribute('aria-label', def.name + ', cost ' + def.cost + '. ' + def.desc);
      el.innerHTML =
        '<div class="card-inner">' +
          '<div class="cost">' + def.cost + '</div>' +
          '<div class="art">' + cardArtHtml(inst.id, def) + '</div>' +
          '<div class="body"><div class="name">' + esc(def.name) + '</div>' +
          '<div class="desc">' + esc(def.desc) + '</div></div>' +
          '<div class="type-tag">' + def.type + '</div>' +
        '</div>';
      el.addEventListener('click', () => playCard(inst.uid));
      hand.appendChild(el);
    });
  }

  function renderPiles() {
    const d = $('#draw-count'); if (d) d.textContent = G.drawPile.length;
    const c = $('#discard-count'); if (c) c.textContent = G.discardPile.length;
    const ir = $('#insulin');
    if (ir) {
      const max = Math.max(insulinMax(), G.insulin);
      let html = '';
      for (let i = 0; i < max; i++) html += '<i class="' + (i < G.insulin ? '' : 'spent') + '"></i>';
      ir.innerHTML = html;
    }
    const endBtn = $('#btn-end');
    if (endBtn) endBtn.disabled = G.phase !== 'combat';
  }

  function banner(text) {
    const b = $('#turn-banner');
    if (!b) return;
    b.textContent = text;
    b.classList.remove('show');
    void b.offsetWidth;
    b.classList.add('show');
  }

  function flyCard(el) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    const clone = el.cloneNode(true);
    clone.className = el.className + ' fly-card';
    clone.style.left = r.left + 'px';
    clone.style.top = r.top + 'px';
    clone.style.rotate = '0deg';
    clone.style.translate = '0 0';
    clone.style.animation = 'none';
    $('#fx-layer').appendChild(clone);
    requestAnimationFrame(() => {
      clone.style.transform = 'translate(' + (window.innerWidth / 2 - r.left - r.width / 2) + 'px,' +
        (window.innerHeight / 2 - r.top - r.height / 2) + 'px) scale(.55)';
      clone.style.opacity = '0';
    });
    setTimeout(() => clone.remove(), 520);
  }

  /* ───────────────────────── modal system ───────────────────────── */
  function openModal(html, opts) {
    opts = opts || {};
    const root = $('#modal-root');
    MODAL_DISMISSIBLE = !!opts.dismissible;
    root.innerHTML = '<div class="backdrop"></div><div class="modal' + (opts.narrow ? ' narrow' : '') + '">' + html + '</div>';
    root.classList.add('open');
    if (opts.onMount) opts.onMount(root.querySelector('.modal'));
    return root.querySelector('.modal');
  }
  function closeModal() {
    const root = $('#modal-root');
    root.classList.remove('open');
    root.innerHTML = '';
    MODAL_DISMISSIBLE = false;
  }
  function modalOpen() {
    const root = $('#modal-root');
    return root && root.classList.contains('open');
  }

  /* ───────────────────────── first-battle tips ───────────────────────── */
  const TIPS = [
    {
      target: '.insulin-row',
      title: 'Insulin is your energy',
      body: 'Every card costs insulin. You refill to 3 at the start of each turn, so spend it where it matters.'
    },
    {
      target: '#player-card',
      title: 'Buffer soaks the hit',
      body: 'Buffer absorbs incoming damage, then resets when your next turn starts. Build it before a big number lands.'
    },
    {
      target: '.enemy-unit .intent',
      title: 'Read the number above the enemy',
      body: 'That badge is its next move. ⚔️ 5 means 5 damage — block at least that much and you take none of it.'
    }
  ];

  let TIP_STEP = -1;

  const coachOpen = () => TIP_STEP >= 0;

  function maybeShowTips() {
    if (!G || G.nodeIndex !== 0) return;
    if (loadMeta().tipsDone) return;
    TIP_STEP = 0;
    showTip();
  }

  function showTip() {
    const tip = TIPS[TIP_STEP];
    if (!tip) return hideTips();
    let root = $('#coach-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'coach-root';
      document.body.appendChild(root);
    }
    const last = TIP_STEP === TIPS.length - 1;
    root.innerHTML =
      '<div class="coach-ring" aria-hidden="true"></div>' +
      '<div class="coach-card" role="dialog" aria-label="Game tip ' + (TIP_STEP + 1) + ' of ' + TIPS.length + '">' +
        '<div class="coach-step">Tip ' + (TIP_STEP + 1) + ' of ' + TIPS.length + '</div>' +
        '<div class="coach-title">' + esc(tip.title) + '</div>' +
        '<p class="coach-body">' + esc(tip.body) + '</p>' +
        '<div class="coach-actions">' +
          '<button type="button" class="coach-skip" id="coach-skip">Skip tips</button>' +
          '<button type="button" class="coach-next" id="coach-next">' + (last ? 'Got it' : 'Next') + '</button>' +
        '</div>' +
      '</div>';
    $('#coach-next').addEventListener('click', nextTip);
    $('#coach-skip').addEventListener('click', hideTips);
    placeTip();
  }

  function placeTip() {
    const root = $('#coach-root');
    if (!root) return;
    const ring = root.querySelector('.coach-ring');
    const card = root.querySelector('.coach-card');
    if (!ring || !card) return;
    const target = document.querySelector(TIPS[TIP_STEP].target);

    if (!target) {
      ring.style.display = 'none';
      card.style.top = '50%';
      card.style.left = '50%';
      card.style.transform = 'translate(-50%,-50%)';
      return;
    }

    const r = target.getBoundingClientRect();
    const pad = 8;
    ring.style.display = 'block';
    ring.style.top = (r.top - pad) + 'px';
    ring.style.left = (r.left - pad) + 'px';
    ring.style.width = (r.width + pad * 2) + 'px';
    ring.style.height = (r.height + pad * 2) + 'px';

    const cw = card.offsetWidth;
    const ch = card.offsetHeight;
    const gap = 14;
    const margin = 12;
    const centred = r.left + r.width / 2 - cw / 2;

    /* Try above, right, left, below — first spot that fits and leaves the target clear. */
    const spots = [
      { top: r.top - ch - gap, left: centred },
      { top: r.top + r.height / 2 - ch / 2, left: r.right + gap },
      { top: r.top + r.height / 2 - ch / 2, left: r.left - cw - gap },
      { top: r.bottom + gap, left: centred }
    ];
    const fits = (s) => s.top >= margin && s.left >= margin &&
      s.top + ch <= window.innerHeight - margin && s.left + cw <= window.innerWidth - margin;

    const spot = spots.filter(fits)[0] || spots[0];
    const top = Math.min(Math.max(margin, spot.top), window.innerHeight - ch - margin);
    const left = Math.min(Math.max(margin, spot.left), window.innerWidth - cw - margin);
    card.style.transform = 'none';
    card.style.top = top + 'px';
    card.style.left = left + 'px';
  }

  function nextTip() {
    TIP_STEP += 1;
    if (TIP_STEP >= TIPS.length) return hideTips();
    showTip();
  }

  function hideTips() {
    TIP_STEP = -1;
    const root = $('#coach-root');
    if (root) root.remove();
    const meta = loadMeta();
    if (!meta.tipsDone) { meta.tipsDone = true; saveMeta(meta); }
  }

  /* ───────────────────────── combat flow ───────────────────────── */
  function makeEnemy(key) {
    const d = ENEMIES[key];
    return {
      uid: nextUid(), key: key, name: d.name, icon: d.icon, tag: d.tag, boss: !!d.boss,
      hp: d.hp, maxHp: d.hp, block: 0, str: 0, weak: 0, rot: 0,
      pattern: d.pattern, intent: d.pattern[0], onDefeat: d.onDefeat || null
    };
  }

  function startCombat(node) {
    G.phase = 'combat';
    G.enemies = [makeEnemy(node.enemy)];
    G.enemyIntroDone = false;
    G.drawPile = shuffle(G.deck.map((id) => ({ uid: nextUid(), id: id })));
    G.hand = [];
    G.discardPile = [];
    G.exhaustPile = [];
    G.block = 0;
    G.sensitivity = 0;
    G.basal = 0;
    G.hypo = 0;
    G.hypoShield = 0;
    G.preBolus = 0;
    G.waitBonus = 0;
    G.monitorStacks = 0;
    G.turn = 0;

    if (hasTalent('sens')) G.sensitivity += 1;

    render();
    renderHeader();
    log('A wave rolls in: ' + ENEMIES[node.enemy].name + '.', 'hero');
    startTurn();
    saveRun();
    if (G.nodeIndex === 0) setTimeout(maybeShowTips, 480);
  }

  function startTurn() {
    G.turn += 1;
    G.block = 0;
    G.insulin = insulinMax();
    G.preBolus = 0;
    G.waitBonus = 0;

    if (G.turn === 1 && hasTalent('dessert')) G.block += 6;
    if (G.monitorStacks) G.sensitivity += G.monitorStacks;
    if (hasTalent('monitorT')) { /* handled by drawCount */ }

    drawCards(drawCount());
    G.enemies.forEach((e) => {
      if (e.hp > 0) e.intent = e.pattern[e.rot % e.pattern.length];
    });

    banner('Turn ' + G.turn);
    render();
    renderHeader();
  }

  function isTouchLayout() {
    return window.matchMedia('(max-width: 640px)').matches;
  }

  function playCard(uid) {
    if (!G || G.busy || G.phase !== 'combat') return;
    const idx = G.hand.findIndex((c) => c.uid === uid);
    if (idx < 0) return;

    /* On phones a first tap lifts the card to be read; a second tap plays it. */
    if (isTouchLayout() && G.selected !== uid) {
      G.selected = uid;
      renderHand();
      if (!G.selectHinted) {
        G.selectHinted = true;
        toast('Tap the card again to play it');
      }
      return;
    }
    G.selected = null;
    const inst = G.hand[idx];
    const def = CARD_DEFS[inst.id];
    if (!def) return;
    if (def.cost > G.insulin) { toast('Not enough insulin', 'warn'); return; }

    G.busy = true;
    G.insulin -= def.cost;
    const el = document.querySelector('#hand .card[data-card="' + uid + '"]');
    flyCard(el);
    G.hand.splice(idx, 1);

    log('You play ' + def.name + '.', 'hero');

    try {
      def.play(inst);
    } catch (err) {
      console.error(err);
    }

    if (def.hypo) addHypo(def.hypo);
    if (def.type === 'power' || def.exhaust) G.exhaustPile.push(inst);
    else G.discardPile.push(inst);

    render();
    G.busy = false;
    checkWaveEnd();
    if (G.phase === 'combat' && G.hp <= 0) gameOver();
  }

  async function endTurn() {
    if (!G || G.busy || G.phase !== 'combat') return;
    G.busy = true;
    G.selected = null;

    G.hand.forEach((c) => G.discardPile.push(c));
    G.hand = [];
    G.preBolus = 0;
    G.waitBonus = 0;
    render();
    await sleep(200);

    for (const e of G.enemies) {
      if (e.hp <= 0) continue;
      await enemyTurn(e);
      if (G.hp <= 0) break;
    }

    if (G.hp <= 0) { G.busy = false; return gameOver(); }

    if (hasTalent('rest')) heal(2);

    startTurn();
    G.busy = false;
    saveRun();
    checkWaveEnd();
  }

  async function enemyTurn(e) {
    const it = e.intent || e.pattern[0];
    const el = enemyEl(e);
    if (el) {
      el.style.transform = 'translateY(-6px) scale(1.02)';
      setTimeout(() => { const n = enemyEl(e); if (n) n.style.transform = ''; }, 300);
    }

    if (it.t === 'atk') {
      const hits = it.hits || 1;
      log(e.name + ' hits you with ' + (it.label || 'a surge') + '.', 'warn');
      for (let i = 0; i < hits; i++) {
        if (G.hp <= 0) break;
        let dmg = it.d + e.str;
        if (e.weak > 0) dmg -= weakAmount();
        damagePlayer(Math.max(0, dmg));
        await sleep(280);
      }
      if (e.weak > 0) e.weak -= 1;
    } else if (it.t === 'def') {
      e.block += it.b;
      floatOn(enemyEl(e), '+' + it.b, 'blk');
      log(e.name + ' raises ' + it.b + ' Buffer.', 'warn');
    } else {
      e.str += it.s;
      log(e.name + ' gains ' + it.s + ' Strength — ' + (it.label || 'it ramps up') + '.', 'warn');
      toast(e.name + ' +' + it.s + ' Strength', 'warn');
    }

    e.rot += 1;
    e.intent = e.pattern[e.rot % e.pattern.length];
    render();

    await sleep(280);
  }

  function checkWaveEnd() {
    if (!G || G.phase !== 'combat') return;
    if (G.enemies.some((e) => e.hp > 0)) return;
    G.phase = 'cleared';
    G.enemies.forEach((e) => { const el = enemyEl(e); if (el) el.classList.add('dead'); });
    render();
    setTimeout(onWaveCleared, 600);
  }

  function onWaveCleared() {
    if (coachOpen()) hideTips();
    const node = NODES[G.nodeIndex];
    const def = ENEMIES[node.enemy];
    log('The wave breaks. ' + def.name + ' is cleared.', 'hero');
    if (def.onDefeat) {
      if (def.onDefeat.text) log(def.onDefeat.text, 'hero');
      if (def.onDefeat.heal) heal(def.onDefeat.heal);
    }
    if (hasTalent('recovery')) heal(4);
    heal(4);
    render();

    if (node.boss) { return victory(); }

    G.phase = 'reward';
    showRewardPicker();
  }

  function shouldOfferTalent(nodeIndex) {
    return nodeIndex === 1 || nodeIndex === 3 || nodeIndex === 5;
  }

  function advanceNode() {
    G.nodeIndex += 1;
    if (G.nodeIndex >= NODES.length) return victory();
    saveRun();
    enterNode();
  }

  /* ───────────────────────── rewards ───────────────────────── */
  function cardPool() {
    return Object.keys(CARD_DEFS);
  }

  function pickCardOffers(n) {
    const pool = cardPool();
    const out = [];
    let guard = 0;
    while (out.length < n && guard++ < 200) {
      let total = 0;
      pool.forEach((id) => { total += RARITY_WEIGHT[CARD_DEFS[id].rarity] || 1; });
      let r = Math.random() * total;
      let chosen = pool[0];
      for (const id of pool) {
        r -= (RARITY_WEIGHT[CARD_DEFS[id].rarity] || 1);
        if (r <= 0) { chosen = id; break; }
      }
      if (out.indexOf(chosen) < 0) out.push(chosen);
    }
    return out;
  }

  function pickTalentOffers(n) {
    const pool = Object.keys(TALENTS).filter((id) => G.talents.indexOf(id) < 0);
    return shuffle(pool).slice(0, n);
  }

  function bigCardHtml(id) {
    const def = CARD_DEFS[id];
    return '<button type="button" class="card type-' + def.type + '" data-reward="' + id + '">' +
      '<div class="card-inner">' +
        '<div class="cost">' + def.cost + '</div>' +
        '<div class="art">' + cardArtHtml(id, def) + '</div>' +
        '<div class="body"><div class="name">' + esc(def.name) + '</div>' +
        '<div class="desc">' + esc(def.desc) + '</div></div>' +
        '<div class="type-tag">' + def.rarity + ' · ' + def.type + '</div>' +
      '</div>' +
      '</button>';
  }

  function showRewardPicker() {
    const offers = pickCardOffers(3);
    const modal = openModal(
      '<h2>Wave Cleared</h2>' +
      '<p class="sub">Deeper in the day, deeper in the deck. Take one card — or skip for a quick recovery.</p>' +
      '<div class="card-grid">' + offers.map(bigCardHtml).join('') + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" id="skip-reward">Skip — heal 4</button></div>'
    );

    modal.querySelectorAll('[data-reward]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.reward;
        G.deck.push(id);
        log('You add ' + CARD_DEFS[id].name + ' to your deck.', 'hero');
        closeModal();
        afterReward();
      });
    });

    const skip = modal.querySelector('#skip-reward');
    if (skip) skip.addEventListener('click', () => {
      heal(4);
      closeModal();
      afterReward();
    });
  }

  function afterReward() {
    if (shouldOfferTalent(G.nodeIndex)) showTalentPicker();
    else advanceNode();
  }

  function showTalentPicker() {
    const offers = pickTalentOffers(3);
    if (!offers.length) return advanceNode();
    const modal = openModal(
      '<h2>New Passive Talent</h2>' +
      '<p class="sub">Your body adapts. These last for the rest of the day.</p>' +
      '<div class="talent-grid">' + offers.map((id) => {
        const t = TALENTS[id];
        return '<button type="button" class="talent" data-talent="' + id + '">' +
          artThumb(t.art, t, 't-ico') +
          '<div class="t-name">' + esc(t.name) + '</div>' +
          '<div class="t-desc">' + esc(t.desc) + '</div>' +
          '</button>';
      }).join('') + '</div>'
    );

    modal.querySelectorAll('[data-talent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTalent(btn.dataset.talent);
        closeModal();
        advanceNode();
      });
    });
  }

  function applyTalent(id) {
    if (G.talents.indexOf(id) >= 0) return;
    G.talents.push(id);
    const t = TALENTS[id];
    log('Talent unlocked: ' + t.name + '.', 'hero');
    if (id === 'vigor') {
      G.maxHp += 12;
      G.hp = Math.min(G.maxHp, G.hp + 12);
    }
    render();
    toast('Talent: ' + t.name);
  }

  /* ───────────────────────── rest node ───────────────────────── */
  function enterNode() {
    if (G.nodeIndex >= NODES.length) return victory();
    const node = NODES[G.nodeIndex];
    renderHeader();
    render();

    if (node.kind === 'rest') {
      G.phase = 'rest';
      showRest();
      return;
    }
    startCombat(node);
  }

  function showRest() {
    const node = NODES[G.nodeIndex];
    openModal(
      '<h2>' + esc(node.title) + '</h2>' +
      '<p class="sub">' + esc(node.time) + ' — a quiet window between waves. Choose how you spend it.</p>' +
      '<div class="option-list">' +
        '<button type="button" class="option" data-rest="sleep">' +
          '<span class="o-ico">😴</span><span><span class="o-name">Sleep In</span>' +
          '<span class="o-desc">Recover 20 Stability.</span></span></button>' +
        '<button type="button" class="option" data-rest="study">' +
          '<span class="o-ico">📊</span><span><span class="o-name">Study Your Data</span>' +
          '<span class="o-desc">Unlock a passive talent early.</span></span></button>' +
        '<button type="button" class="option" data-rest="declutter">' +
          '<span class="o-ico">🧹</span><span><span class="o-name">Clear the Kitchen</span>' +
          '<span class="o-desc">Remove a card from your deck.</span></span></button>' +
      '</div>'
    , {
      onMount(m) {
        m.querySelectorAll('[data-rest]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const choice = btn.dataset.rest;
            closeModal();
            if (choice === 'sleep') {
              heal(20);
              log('You sleep in. +20 Stability.');
              advanceNode();
            } else if (choice === 'study') {
              showTalentPicker();
            } else {
              showDeckRemoval();
            }
          });
        });
      }
    });
  }

  function showDeckRemoval() {
    const counts = {};
    G.deck.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    const ids = Object.keys(counts).sort((a, b) => CARD_DEFS[a].name.localeCompare(CARD_DEFS[b].name));

    if (!ids.length || G.deck.length <= 1) { advanceNode(); return; }

    const modal = openModal(
      '<h2>Clear the Kitchen</h2>' +
      '<p class="sub">Simplify. Removing a card makes the rest of your deck show up more often.</p>' +
      '<div class="option-list">' + ids.map((id) => {
        const d = CARD_DEFS[id];
        return '<button type="button" class="option" data-remove="' + id + '">' +
          artThumb(id, d, 'o-ico is-art') +
          '<span><span class="o-name">' + esc(d.name) + ' ×' + counts[id] + '</span>' +
          '<span class="o-desc">' + d.cost + ' insulin · ' + esc(d.desc) + '</span></span></button>';
      }).join('') + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" id="cancel-remove">Keep my deck</button></div>',
      {
        onMount(m) {
          m.querySelectorAll('[data-remove]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const id = btn.dataset.remove;
              const i = G.deck.indexOf(id);
              if (i >= 0) G.deck.splice(i, 1);
              log('Removed ' + CARD_DEFS[id].name + ' from your deck.');
              closeModal();
              advanceNode();
            });
          });
          const c = m.querySelector('#cancel-remove');
          if (c) c.addEventListener('click', () => { closeModal(); advanceNode(); });
        }
      }
    );
    return modal;
  }

  /* ───────────────────────── run lifecycle ───────────────────────── */
  function newRunState(countRun) {
    const meta = loadMeta();
    if (countRun !== false) { meta.runs += 1; saveMeta(meta); }
    return {
      hp: BASE_HP, maxHp: BASE_HP,
      deck: STARTER_DECK.slice(),
      talents: [],
      nodeIndex: 0,
      dayNum: meta.runs,
      phase: 'combat',
      busy: false,
      turn: 0,
      insulin: BASE_INSULIN,
      block: 0,
      sensitivity: 0,
      basal: 0,
      hypo: 0,
      hypoShield: 0,
      preBolus: 0,
      waitBonus: 0,
      monitorStacks: 0,
      enemies: [],
      hand: [],
      drawPile: [],
      discardPile: [],
      exhaustPile: [],
      log: [],
      selected: null,
      selectHinted: false,
      enemyIntroDone: false,
      startedAt: Date.now()
    };
  }

  function startNewRun() {
    clearRunSave();
    G = newRunState();
    $('#screen-title').classList.remove('is-active');
    $('#screen-game').classList.add('is-active');
    log('A new day begins. 06:40, laces tied, insulin in the bag.', 'hero');
    enterNode();
  }

  function resumeRun() {
    const s = savedRun();
    if (!s) return;
    G = newRunState(false);
    G.hp = clamp(s.hp, 1, s.maxHp);
    G.maxHp = s.maxHp;
    G.deck = s.deck.filter((id) => CARD_DEFS[id]);
    G.talents = (s.talents || []).filter((id) => TALENTS[id]);
    G.nodeIndex = s.nodeIndex;
    G.dayNum = loadMeta().runs;
    G.startedAt = s.startedAt || Date.now();
    $('#screen-title').classList.remove('is-active');
    $('#screen-game').classList.add('is-active');
    log('You pick the day back up at ' + NODES[G.nodeIndex].time + '.', 'hero');
    enterNode();
  }

  function showResult(kind) {
    if (coachOpen()) hideTips();
    const wins = kind === 'win';
    renderPiles();
    const meta = loadMeta();
    const wavesCleared = Math.min(G.nodeIndex + (wins ? 1 : 0), NODES.length);
    if (wins) meta.wins += 1;
    meta.bestWave = Math.max(meta.bestWave, wavesCleared);
    saveMeta(meta);
    clearRunSave();

    openModal(
      '<div class="result-big">' + (wins ? '🌅' : '🚨') + '</div>' +
      '<h2 style="text-align:center">' + (wins ? 'You Made It to Morning' : 'Glucose Crash') + '</h2>' +
      '<p class="sub" style="text-align:center">' + (wins
        ? 'The birthday cake is behind you. The whole day is behind you. You kept the waves from taking you under.'
        : 'The bottom fell out of the day. Your run ends here — but tomorrow has a fresh deck.') + '</p>' +
      '<div class="stat-row">' +
        '<div class="stat-box"><div class="s-val">' + wavesCleared + '/' + NODES.length + '</div><div class="s-lab">Waves cleared</div></div>' +
        '<div class="stat-box"><div class="s-val">' + G.deck.length + '</div><div class="s-lab">Cards in deck</div></div>' +
        '<div class="stat-box"><div class="s-val">' + G.talents.length + '</div><div class="s-lab">Talents</div></div>' +
        '<div class="stat-box"><div class="s-val">' + Math.max(0, G.hp) + '</div><div class="s-lab">Stability left</div></div>' +
        '<div class="stat-box"><div class="s-val">' + meta.wins + '</div><div class="s-lab">Days survived</div></div>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-primary" id="again">Start a New Day</button>' +
        '<button type="button" class="btn btn-ghost" id="to-title">Title Screen</button>' +
      '</div>',
      {
        onMount(m) {
          m.querySelector('#again').addEventListener('click', () => { closeModal(); startNewRun(); });
          m.querySelector('#to-title').addEventListener('click', () => {
            closeModal();
            G = null;
            $('#screen-game').classList.remove('is-active');
            $('#screen-title').classList.add('is-active');
            renderTitle();
          });
        }
      }
    );
  }

  function victory() {
    if (!G) return;
    G.phase = 'won';
    log('The buffet is silent. You made it through the night.', 'hero');
    showResult('win');
  }

  function gameOver() {
    if (!G) return;
    G.phase = 'over';
    if (G.nodeIndex + 1 > 0) {
      const meta = loadMeta();
      meta.bestWave = Math.max(meta.bestWave, G.nodeIndex);
      saveMeta(meta);
    }
    showResult('lose');
  }

  /* ───────────────────────── info modals ───────────────────────── */
  function showDeckList() {
    const counts = {};
    G.deck.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    const ids = Object.keys(counts).sort((a, b) => CARD_DEFS[a].name.localeCompare(CARD_DEFS[b].name));
    openModal(
      '<h2>Your Deck</h2><p class="sub">' + G.deck.length + ' cards. Order is shuffled every combat.</p>' +
      '<div class="deck-list">' + ids.map((id) => {
        const d = CARD_DEFS[id];
        return '<div class="deck-item">' + artThumb(id, d, 'd-ico') +
          '<span>' + esc(d.name) + '</span>' +
          (counts[id] > 1 ? '<span class="d-count">×' + counts[id] + '</span>' : '') +
          '<span class="d-cost">' + d.cost + '</span></div>';
      }).join('') + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn" id="close-deck">Close</button></div>',
      {
        dismissible: true,
        onMount(m) { m.querySelector('#close-deck').addEventListener('click', closeModal); }
      }
    );
  }

  function showTalents() {
    const list = G.talents.length
      ? G.talents.map((id) => {
          const t = TALENTS[id];
          return '<div class="deck-item">' + artThumb(t.art, t, 'd-ico') + '<span>' +
            esc(t.name) + ' — ' + esc(t.desc) + '</span></div>';
        }).join('')
      : '<p class="sub">No passive talents yet. Clear a second wave to unlock one.</p>';
    openModal(
      '<h2>Passive Talents</h2><p class="sub">Permanent for this day. They stack with your cards.</p>' +
      '<div class="deck-list" style="grid-template-columns:1fr">' + list + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn" id="close-talents">Close</button></div>',
      {
        dismissible: true,
        onMount(m) { m.querySelector('#close-talents').addEventListener('click', closeModal); }
      }
    );
  }

  function showHelp(fromTitle) {
    openModal(
      '<h2>How to Play</h2>' +
      '<p class="sub">One day. Six waves and one birthday buffet. Keep your Stability above zero until morning.</p>' +
      '<div class="rules">' +
        '<div><h3>The Basics</h3><ul>' +
          '<li>You start each turn with <code>3 Insulin</code>. Every card costs insulin.</li>' +
          '<li>You draw 5 cards a turn. Unplayed cards are discarded at end of turn.</li>' +
          '<li><b>Buffer</b> absorbs incoming damage and resets each turn.</li>' +
          '<li>The enemy telegraphs its next move above its head — read the number and block accordingly.</li>' +
        '</ul></div>' +
        '<div><h3>Combos</h3><ul>' +
          '<li><code>15-Minute Wait</code> → <code>Rapid-Acting Bolus</code>: the wait banks +5 damage for your next attack.</li>' +
          '<li><code>Fruit Juice Shield</code> gives big Buffer and wipes Hypo Risk.</li>' +
          '<li><code>Basal Temp Reduction</code> is a Power: 1 less damage from everything, all combat.</li>' +
          '<li>Insulin Sensitivity adds to every attack. Stack it with <code>Cinnamon Trick</code>.</li>' +
        '</ul></div>' +
        '<div><h3>Hypo Risk</h3><ul>' +
          '<li>Big boluses add Hypo Risk. At 3 stacks you take 6 damage and the stacks reset.</li>' +
          '<li>Manage it with <code>Glucose Tablets</code>, <code>Fruit Juice Shield</code> or <code>Hypo Guard</code>.</li>' +
        '</ul></div>' +
        '<div><h3>Progress</h3><ul>' +
          '<li>Every cleared wave lets you add a card to your deck.</li>' +
          '<li>After waves 2, 4 and 6 you unlock a passive talent such as <b>Insulin Sensitivity +1</b>.</li>' +
          '<li>Your run, deck and talents are saved to this browser automatically. <code>Continue Day</code> resumes at the last wave.</li>' +
          '<li>Keys: <code>1–9</code> play cards, <code>E</code> ends the turn.</li>' +
        '</ul></div>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary" id="close-help">Got it</button></div>',
      {
        dismissible: true,
        onMount(m) { m.querySelector('#close-help').addEventListener('click', closeModal); }
      }
    );
  }

  function askNewRun() {
    const saved = savedRun();
    if (!saved) { startNewRun(); return; }
    const node = NODES[saved.nodeIndex];
    openModal(
      '<h2>A day is already in progress</h2>' +
      '<p class="sub">You left off at ' + esc(node.time) + ' — wave ' + (saved.nodeIndex + 1) + ' of ' +
        NODES.length + ', with ' + saved.hp + ' Stability and a ' + saved.deck.length + '-card deck. ' +
        'Starting fresh will overwrite that run.</p>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-primary" id="m-continue-run">Continue that day</button>' +
        '<button type="button" class="btn btn-ghost" id="m-fresh-run">Start fresh</button>' +
      '</div>',
      {
        dismissible: true,
        onMount(m) {
          m.querySelector('#m-continue-run').addEventListener('click', () => { closeModal(); resumeRun(); });
          m.querySelector('#m-fresh-run').addEventListener('click', () => { closeModal(); startNewRun(); });
        }
      }
    );
  }

  /* ───────────────────────── title ───────────────────────── */
  function renderTitle() {
    const meta = loadMeta();
    const strip = $('#meta-strip');
    if (strip) {
      strip.innerHTML =
        '<span class="meta-pill">Runs <b>' + meta.runs + '</b></span>' +
        '<span class="meta-pill">Days survived <b>' + meta.wins + '</b></span>' +
        '<span class="meta-pill">Best wave <b>' + meta.bestWave + '</b></span>';
    }
    const cont = $('#btn-continue');
    if (cont) cont.classList.toggle('is-hidden', !savedRun());
  }

  /* ───────────────────────── events ───────────────────────── */
  function bind() {
    $('#btn-new').addEventListener('click', askNewRun);
    $('#btn-continue').addEventListener('click', resumeRun);
    $('#btn-help').addEventListener('click', () => showHelp(true));
    $('#btn-help2').addEventListener('click', () => showHelp(false));
    $('#btn-deck').addEventListener('click', () => { if (G) showDeckList(); });
    $('#btn-talents').addEventListener('click', () => { if (G) showTalents(); });
    $('#btn-end').addEventListener('click', endTurn);

    document.addEventListener('keydown', (e) => {
      if (modalOpen()) {
        if (e.key === 'Escape' && MODAL_DISMISSIBLE) closeModal();
        return;
      }
      if (coachOpen()) {
        if (e.key === 'Escape') { e.preventDefault(); hideTips(); return; }
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nextTip(); return; }
        return;
      }
      if (!G || G.phase !== 'combat') return;
      if (e.key === 'e' || e.key === 'E') { e.preventDefault(); endTurn(); return; }
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 9 && G.hand[n - 1]) { e.preventDefault(); playCard(G.hand[n - 1].uid); }
    });

    document.addEventListener('click', (e) => {
      if (e.target.classList && e.target.classList.contains('backdrop') && MODAL_DISMISSIBLE) closeModal();
    });

    window.addEventListener('resize', () => { if (G) renderHand(); if (coachOpen()) placeTip(); });
  }

  /* ───────────────────────── boot ───────────────────────── */
  function boot() {
    bind();
    renderTitle();
    registerServiceWorker();
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const host = location.hostname;
    if (location.protocol !== 'https:' && host !== 'localhost' && host !== '127.0.0.1') return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js')
        /* Ask for a new worker on every visit so a deploy lands without a cache-version bump. */
        .then((reg) => reg.update().catch(() => {})).catch(() => { /* offline support is optional */ });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
