// Hollow Moon Duel — an original three-lane card duel.
// Play creatures into the Dawn, Tide and Thorn lanes, cast spells, then end
// your turn: every creature strikes the foe across its lane (or the enemy
// hero when the lane is open). Beat three rivals under the hollow moon.
'use strict';

/* ---------------- card pool ---------------- */
// kind: 'creature' | 'spell'. kw: keyword shown on the card.
// onPlay: draw | heal | blast (damage across the lane) — resolved on summon.
const POOL = {
  fox:     { name: 'Cinder Fox',    kind: 'creature', suit: 'ember', icon: '🦊', cost: 2, atk: 3, hp: 2, kw: 'SWIFT',  text: 'Swift — deals +1 damage to heroes.' },
  cub:     { name: 'Mossback Cub',  kind: 'creature', suit: 'thorn', icon: '🐢', cost: 1, atk: 1, hp: 3, kw: 'THORN',  text: 'Thorn — attackers take 1 damage.' },
  owl:     { name: 'Lantern Owl',   kind: 'creature', suit: 'moon',  icon: '🦉', cost: 2, atk: 2, hp: 3, kw: 'INSIGHT', text: 'Insight — draw a card when played.', onPlay: 'draw' },
  bat:     { name: 'Gloom Bat',     kind: 'creature', suit: 'moon',  icon: '🦇', cost: 1, atk: 2, hp: 1, kw: 'DRAIN',  text: 'Drain — its damage heals your hero.' },
  serpent: { name: 'Tide Serpent',  kind: 'creature', suit: 'tide',  icon: '🐍', cost: 3, atk: 3, hp: 4, kw: '',       text: 'It remembers every drowned bell.' },
  warden:  { name: 'Stone Warden',  kind: 'creature', suit: 'thorn', icon: '🗿', cost: 3, atk: 2, hp: 6, kw: 'SHIELD', text: 'Shield — ignores the first damage.' },
  archer:  { name: 'Star Archer',   kind: 'creature', suit: 'moon',  icon: '🏹', cost: 3, atk: 4, hp: 2, kw: 'BLAST 2', text: 'Blast 2 — 2 damage across its lane.', onPlay: 'blast' },
  witch:   { name: 'Thorn Witch',   kind: 'creature', suit: 'thorn', icon: '🧙‍♀️', cost: 4, atk: 4, hp: 3, kw: 'DRAIN',  text: 'Drain — its damage heals your hero.' },
  knight:  { name: 'Bramble Knight',kind: 'creature', suit: 'thorn', icon: '♞',  cost: 4, atk: 3, hp: 6, kw: 'THORN',  text: 'Thorn — attackers take 1 damage.' },
  stag:    { name: 'Moon Stag',     kind: 'creature', suit: 'moon',  icon: '🦌', cost: 4, atk: 5, hp: 4, kw: '',       text: 'Its antlers hold a borrowed sky.' },
  golem:   { name: 'Ash Golem',     kind: 'creature', suit: 'ember', icon: '🌋', cost: 5, atk: 6, hp: 6, kw: 'SHIELD', text: 'Shield — ignores the first damage.' },
  herald:  { name: 'Sun Herald',    kind: 'creature', suit: 'ember', icon: '🌞', cost: 5, atk: 5, hp: 5, kw: 'MEND 3', text: 'Mend 3 — heal your hero for 3.', onPlay: 'heal' },
  kraken:  { name: 'Lantern Kraken',kind: 'creature', suit: 'tide',  icon: '🦑', cost: 6, atk: 7, hp: 7, kw: 'BLAST 2', text: 'Blast 2 — 2 damage across its lane.', onPlay: 'blast' },
  moonfire:{ name: 'Moonfire',      kind: 'spell', suit: 'spell', icon: '☄️', cost: 2, target: 'anyCreatureOrHero', text: 'Deal 3 damage to a creature or the enemy hero.' },
  shatter: { name: 'Shatter Sigil', kind: 'spell', suit: 'spell', icon: '💥', cost: 3, target: 'enemyCreature', text: 'Deal 5 damage to an enemy creature.' },
  ironbark:{ name: 'Ironbark',      kind: 'spell', suit: 'spell', icon: '🌿', cost: 1, target: 'ownCreature', text: 'Give a friendly creature +2/+2.' },
  dawn:    { name: 'Second Dawn',   kind: 'spell', suit: 'spell', icon: '🌅', cost: 3, target: 'none', text: 'Heal your hero for 5 and draw a card.' },
  study:   { name: 'Quick Study',   kind: 'spell', suit: 'spell', icon: '📜', cost: 1, target: 'none', text: 'Draw two cards.' },
  starfall:{ name: 'Starfall',      kind: 'spell', suit: 'spell', icon: '🌠', cost: 5, target: 'none', text: 'Deal 2 damage to every enemy creature.' },
};
const SUIT_GLYPH = { ember: '♦', tide: '≋', thorn: '♣', moon: '☾', spell: '✦' };
const LANES = [
  { name: 'Dawn Lane', icon: '☀' },
  { name: 'Tide Lane', icon: '≋' },
  { name: 'Thorn Lane', icon: '♣' },
];
const FOES = [
  { name: 'Wren the Cartographer', title: 'She maps roads that move at night', icon: '🧭', life: 22, bonus: 0 },
  { name: 'Mother Vex', title: 'Keeper of the drowned bells', icon: '🔔', life: 26, bonus: 1 },
  { name: 'The Hollow Moon', title: 'It only duels by borrowed light', icon: '🌚', life: 30, bonus: 2 },
];
const DIFFS = {
  story:    { label: 'Story',    foeLife: -4, foeEnergy: 0 },
  standard: { label: 'Standard', foeLife: 0,  foeEnergy: 0 },
  nightmare:{ label: 'Nightmare',foeLife: 5,  foeEnergy: 1 },
};

/* ---------------- seeded rng ---------------- */
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 20261218) >>> 0;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------------- audio (synthesised, no files) ---------------- */
let audioCtx = null, muted = false;
function tone(freq, dur = 0.14, type = 'sine', vol = 0.16, slide = 0) {
  if (muted) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + dur);
  } catch { /* audio is decoration */ }
}
const sfx = {
  play: () => { tone(520, .12, 'triangle', .18, 260); tone(780, .16, 'sine', .1, 120); },
  spell: () => { tone(880, .25, 'sine', .15, -420); tone(1320, .2, 'triangle', .08, -500); },
  hit: () => tone(150, .16, 'square', .13, -70),
  hero: () => { tone(110, .3, 'sawtooth', .14, -50); tone(220, .22, 'triangle', .12, -90); },
  die: () => tone(340, .3, 'triangle', .13, -240),
  draw: () => tone(660, .07, 'triangle', .07, 140),
  turn: () => { tone(440, .12, 'triangle', .12); setTimeout(() => tone(660, .16, 'triangle', .12), 110); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .34, 'triangle', .16), i * 150)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, .36, 'triangle', .15), i * 170)),
  select: () => tone(740, .06, 'sine', .07, 90),
};

/* ---------------- state ---------------- */
let uid = 1;
function makeCard(id) { const b = POOL[id]; return { uid: uid++, id, ...b, curHp: b.hp, shield: b.kw === 'SHIELD' }; }
function buildDeck(strong = 0) {
  const ids = ['cub','bat','fox','owl','cub','fox','serpent','warden','archer','bat','owl','witch',
    'knight','stag','serpent','moonfire','ironbark','study','moonfire','shatter','dawn','golem','herald','starfall'];
  if (strong >= 1) ids.push('kraken', 'witch');
  if (strong >= 2) ids.push('golem', 'shatter');
  return shuffle(ids.map(makeCard));
}
const S = {
  screen: 'title', diff: 'standard', stage: 0, score: 0, round: 1,
  you: null, foe: null, selected: null, busy: false, log: [],
};
function newSide(life, strong) {
  return { life, maxLife: life, deck: buildDeck(strong), hand: [], board: [null, null, null], energy: 0, maxEnergy: 0, fatigue: 0 };
}
function draw(side, n = 1) {
  for (let i = 0; i < n; i++) {
    if (!side.deck.length) { side.fatigue++; side.life -= side.fatigue; addLog(`An empty deck bites for <b>${side.fatigue}</b>.`, 'bad'); continue; }
    if (side.hand.length < 8) side.hand.push(side.deck.pop());
    else side.deck.pop();
  }
}
function addLog(html, cls = '') {
  S.log.push({ html, cls }); if (S.log.length > 9) S.log.shift();
  const el = document.getElementById('log');
  el.innerHTML = S.log.map(l => `<div class="${l.cls}">${l.html}</div>`).join('');
  document.getElementById('status').textContent = html.replace(/<[^>]+>/g, '');
}
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- rendering ---------------- */
const $ = id => document.getElementById(id);
function cardEl(card, opts = {}) {
  const el = document.createElement('div');
  el.className = `card ${card.suit}${opts.board ? ' board' : ''}${card.shield ? ' shielded' : ''}`;
  el.dataset.uid = card.uid;
  const hurt = card.kind === 'creature' && card.curHp < card.hp;
  el.innerHTML = `
    <div class="cost">${card.cost}</div>
    ${opts.key ? `<div class="key">${opts.key}</div>` : ''}
    <div class="cname">${card.name}</div>
    <div class="art ${card.suit}"><span class="suit">${SUIT_GLYPH[card.suit]}</span><span class="glyph">${card.icon}</span></div>
    ${card.kw ? `<div class="kw">${card.kw}</div>` : ''}
    <div class="ctype">${card.kind === 'creature' ? 'Creature' : 'Spell'} · ${card.suit}</div>
    <div class="ctext">${card.text}</div>
    ${card.kind === 'creature' ? `<div class="stats"><div class="badge-num atk" title="Attack">${card.atk}</div>
      <div class="badge-num hp${hurt ? ' hurt' : ''}" title="Health">${card.curHp}</div></div>` : ''}`;
  return el;
}
function heroEl(side, foe) {
  const f = FOES[S.stage];
  const pct = Math.max(0, Math.min(100, side.life / side.maxLife * 100));
  return `
    <div class="portrait ${foe ? 'foe' : 'you'}">${foe ? f.icon : '🦊'}</div>
    <div>
      <h2>${foe ? f.name : 'You — the Fox Duelist'}</h2>
      <div class="sub">${foe ? f.title : 'Three lanes. One borrowed moon.'}</div>
      <div class="lifeline"><span class="heart">♥</span><span class="life-num">${side.life}</span>
        <span class="lifebar"><i style="width:${pct}%"></i></span></div>
      <div class="deckinfo">🂠 ${side.deck.length} in deck · ✋ ${side.hand.length} in hand${foe ? ` · ⚡ ${side.energy}/${side.maxEnergy}` : ''}</div>
    </div>`;
}
function targetLanes() {
  // Which of the player's slots glow for the currently selected card.
  const sel = S.selected; if (!sel || S.busy) return { you: [], foe: [], hero: false };
  const empty = S.you.board.map((c, i) => c ? -1 : i).filter(i => i >= 0);
  const own = S.you.board.map((c, i) => c ? i : -1).filter(i => i >= 0);
  const enemy = S.foe.board.map((c, i) => c ? i : -1).filter(i => i >= 0);
  if (sel.kind === 'creature') return { you: empty, foe: [], hero: false };
  switch (sel.target) {
    case 'ownCreature': return { you: own, foe: [], hero: false };
    case 'enemyCreature': return { you: [], foe: enemy, hero: false };
    case 'anyCreatureOrHero': return { you: own, foe: enemy, hero: true };
    default: return { you: [], foe: [], hero: false };
  }
}
function render() {
  if (!S.you) return;
  $('foe-hero').innerHTML = heroEl(S.foe, true);
  $('you-hero').innerHTML = heroEl(S.you, false);
  $('foe-hero').style.outline = targetLanes().hero ? '3px solid #ffd76a' : '';
  $('foe-hero').style.cursor = targetLanes().hero ? 'pointer' : '';
  // opponent hand: card backs, fanned
  const fh = $('foe-hand'); fh.innerHTML = '';
  S.foe.hand.forEach((_, i) => {
    const b = document.createElement('div'); b.className = 'cardback'; b.textContent = '☾';
    const mid = (S.foe.hand.length - 1) / 2;
    b.style.transform = `rotate(${(i - mid) * 5}deg) translateY(${Math.abs(i - mid) * 4}px)`;
    fh.appendChild(b);
  });
  // lanes
  $('lane-heads').innerHTML = LANES.map(l => `<div class="lane-head">${l.icon} ${l.name}</div>`).join('');
  const t = targetLanes();
  for (const [rowId, side, targets] of [['foe-row', S.foe, t.foe], ['you-row', S.you, t.you]]) {
    const row = $(rowId); row.innerHTML = '';
    side.board.forEach((card, lane) => {
      const slot = document.createElement('div');
      slot.className = 'slot' + (targets.includes(lane) ? ' targetable' : '');
      slot.dataset.lane = lane; slot.dataset.side = rowId === 'foe-row' ? 'foe' : 'you';
      slot.innerHTML = card ? '' : `<span class="ghost">${LANES[lane].icon}</span>`;
      if (card) slot.appendChild(cardEl(card, { board: true }));
      slot.addEventListener('click', () => onSlot(rowId === 'foe-row' ? 'foe' : 'you', lane));
      row.appendChild(slot);
    });
  }
  // player hand: fanned, hover lifts (CSS), selected stays up
  const hand = $('hand'); hand.innerHTML = '';
  const mid = (S.you.hand.length - 1) / 2;
  S.you.hand.forEach((card, i) => {
    const el = cardEl(card, { key: i + 1 });
    el.style.transform = `rotate(${(i - mid) * 4.5}deg) translateY(${Math.abs(i - mid) * 6}px)`;
    if (card.cost > S.you.energy) el.classList.add('unaffordable');
    if (S.selected === card) el.classList.add('selected');
    el.title = `${card.name} — cost ${card.cost}`;
    el.addEventListener('click', () => selectCard(card));
    hand.appendChild(el);
  });
  $('energy-text').textContent = `${S.you.energy} / ${S.you.maxEnergy}`;
  $('energy-orbs').innerHTML = Array.from({ length: S.you.maxEnergy },
    (_, i) => `<span class="orb${i < S.you.energy ? '' : ' spent'}"></span>`).join('');
  $('score').textContent = S.score;
  $('stage').textContent = `${S.stage + 1} of 3`;
  $('deck-count').textContent = `${S.you.deck.length} cards`;
  $('versus-badge').textContent = S.busy ? '⚔ CLASH ⚔' : `ROUND ${S.round} — YOUR MOVE`;
  $('end-turn').disabled = S.busy || S.screen !== 'play';
}
function banner(text) {
  if (params.get('shot')) return; // keep screenshot states clean
  const b = $('turn-banner'); b.textContent = text;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}
function floatNum(anchorEl, text, color) {
  if (!anchorEl) return;
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-num'; el.textContent = text; el.style.color = color;
  el.style.left = `${r.left + r.width / 2 - 16}px`; el.style.top = `${r.top + 8}px`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 1100);
}
function boardCardEl(side, lane) {
  const row = $(side === 'foe' ? 'foe-row' : 'you-row');
  return row.children[lane]?.querySelector('.card');
}
function drawStars() {
  const c = $('stars'), ctx = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = `rgba(255,244,214,${0.25 + rnd() * 0.7})`;
    const r = rnd() * 1.7 + 0.4;
    ctx.beginPath(); ctx.arc(rnd() * c.width, rnd() * c.height * 0.75, r, 0, 7); ctx.fill();
  }
}

/* ---------------- playing cards ---------------- */
function selectCard(card) {
  if (S.busy || S.screen !== 'play') return;
  if (S.selected === card) { S.selected = null; render(); return; }
  if (card.cost > S.you.energy) { addLog(`Not enough energy for <b>${card.name}</b> (needs ${card.cost}).`, 'bad'); tone(180, .15, 'square', .1); return; }
  S.selected = card; sfx.select();
  if (card.kind === 'spell' && card.target === 'none') { castSpell(card, null, null); return; }
  addLog(card.kind === 'creature'
    ? `Choose a glowing lane for <b>${card.name}</b>.`
    : `Choose a target for <b>${card.name}</b>.`);
  render();
}
function onSlot(side, lane) {
  if (S.busy || !S.selected) return;
  const card = S.selected;
  if (card.kind === 'creature') {
    if (side !== 'you' || S.you.board[lane]) return;
    summon(S.you, card, lane, 'you');
  } else {
    castSpell(card, side, lane);
  }
}
function payAndRemove(side, card) {
  side.energy -= card.cost;
  side.hand = side.hand.filter(c => c !== card);
  if (S.selected === card) S.selected = null;
}
async function summon(side, card, lane, who) {
  payAndRemove(side, card);
  side.board[lane] = card;
  sfx.play();
  addLog(`${who === 'you' ? 'You play' : FOES[S.stage].name + ' plays'} <b>${card.name}</b> in the ${LANES[lane].name}.`);
  render();
  await wait(240);
  if (card.onPlay === 'draw') { draw(side, 1); addLog(`<b>${card.name}</b> brings a card.`, 'good'); sfx.draw(); }
  if (card.onPlay === 'heal') { side.life = Math.min(side.maxLife, side.life + 3); addLog(`<b>${card.name}</b> mends 3 life.`, 'good'); }
  if (card.onPlay === 'blast') {
    const foeSide = who === 'you' ? S.foe : S.you;
    const victim = foeSide.board[lane];
    sfx.spell();
    if (victim) { damageCreature(foeSide, lane, 2); addLog(`<b>${card.name}</b> blasts <b>${victim.name}</b> for 2.`); }
    else { foeSide.life -= 2; floatNum($(who === 'you' ? 'foe-hero' : 'you-hero'), '-2', '#ffb35c'); addLog(`<b>${card.name}</b> blasts the hero for 2.`); }
  }
  render(); checkEnd();
}
function damageCreature(side, lane, amount) {
  const card = side.board[lane]; if (!card) return;
  if (card.shield && amount > 0) {
    card.shield = false;
    floatNum(boardCardEl(side === S.foe ? 'foe' : 'you', lane), 'SHIELD', '#bfe9ff');
    addLog(`<b>${card.name}</b>'s shield shatters, unharmed.`);
    return;
  }
  card.curHp -= amount;
  floatNum(boardCardEl(side === S.foe ? 'foe' : 'you', lane), `-${amount}`, '#ff8a96');
  const el = boardCardEl(side === S.foe ? 'foe' : 'you', lane);
  if (el) { el.classList.add('hit'); }
  if (card.curHp <= 0) {
    if (el) el.classList.add('dying');
    sfx.die();
    addLog(`<b>${card.name}</b> falls.`, side === S.foe ? 'good' : 'bad');
    if (side === S.foe) S.score += 25 + card.cost * 5;
    setTimeout(() => { if (side.board[lane] === card) { side.board[lane] = null; render(); } }, 480);
    side.board[lane] = null; // free the lane immediately for logic; ghost animates via class
    if (el) { const slot = el.parentElement; slot.innerHTML = ''; slot.appendChild(el); }
  }
}
async function castSpell(card, side, lane) {
  const t = targetLanes();
  if (card.target === 'ownCreature' && !(side === 'you' && t.you.includes(lane))) return;
  if (card.target === 'enemyCreature' && !(side === 'foe' && t.foe.includes(lane))) return;
  if (card.target === 'anyCreatureOrHero' && side && !t[side].includes(lane)) return;
  payAndRemove(S.you, card);
  sfx.spell(); S.score += 5;
  if (card.id === 'moonfire') {
    if (side === null) { S.foe.life -= 3; floatNum($('foe-hero'), '-3', '#ffb35c'); addLog(`<b>Moonfire</b> scorches ${FOES[S.stage].name} for 3.`, 'good'); }
    else { const v = (side === 'foe' ? S.foe : S.you).board[lane]; addLog(`<b>Moonfire</b> hits <b>${v.name}</b> for 3.`); damageCreature(side === 'foe' ? S.foe : S.you, lane, 3); }
  } else if (card.id === 'shatter') {
    const v = S.foe.board[lane]; addLog(`<b>Shatter Sigil</b> cracks <b>${v.name}</b> for 5.`, 'good'); damageCreature(S.foe, lane, 5);
  } else if (card.id === 'ironbark') {
    const v = S.you.board[lane]; v.atk += 2; v.hp += 2; v.curHp += 2;
    floatNum(boardCardEl('you', lane), '+2/+2', '#8fe3c0'); addLog(`<b>Ironbark</b> strengthens <b>${v.name}</b>.`, 'good');
  } else if (card.id === 'dawn') {
    S.you.life = Math.min(S.you.maxLife, S.you.life + 5); draw(S.you, 1);
    floatNum($('you-hero'), '+5', '#8fe3c0'); addLog('<b>Second Dawn</b> mends you for 5 and draws.', 'good');
  } else if (card.id === 'study') {
    draw(S.you, 2); sfx.draw(); addLog('<b>Quick Study</b> — two fresh cards.', 'good');
  } else if (card.id === 'starfall') {
    addLog('<b>Starfall</b> rains on every enemy creature.', 'good');
    S.foe.board.forEach((c, i) => { if (c) damageCreature(S.foe, i, 2); });
  }
  render(); await wait(320); render(); checkEnd();
}

/* ---------------- combat ---------------- */
async function combatPhase(attacker, defender, who) {
  for (let lane = 0; lane < 3; lane++) {
    const atk = attacker.board[lane];
    if (!atk) continue;
    const el = boardCardEl(who, lane);
    if (el) el.classList.add(who === 'you' ? 'lunge-up' : 'lunge-down');
    await wait(300);
    const def = defender.board[lane];
    if (def) {
      sfx.hit();
      addLog(`<b>${atk.name}</b> strikes <b>${def.name}</b> for ${atk.atk}.`);
      damageCreature(defender, lane, atk.atk);
      if (atk.kw === 'DRAIN') { attacker.life = Math.min(attacker.maxLife, attacker.life + atk.atk); }
      // retaliation + thorn, if the attacker is still standing
      if (attacker.board[lane] === atk) {
        const back = def.atk + (def.kw === 'THORN' ? 1 : 0);
        damageCreature(attacker, lane, back);
      }
    } else {
      const dmg = atk.atk + (atk.kw === 'SWIFT' ? 1 : 0);
      defender.life -= dmg;
      sfx.hero(); document.body.classList.add('shake');
      setTimeout(() => document.body.classList.remove('shake'), 380);
      floatNum($(who === 'you' ? 'foe-hero' : 'you-hero'), `-${dmg}`, '#ffb35c');
      addLog(`<b>${atk.name}</b> breaks through for <b>${dmg}</b>!`, who === 'you' ? 'good' : 'bad');
      if (atk.kw === 'DRAIN') attacker.life = Math.min(attacker.maxLife, attacker.life + dmg);
      if (who === 'you') S.score += dmg * 10;
    }
    render();
    await wait(430); render();
    if (checkEnd()) return true;
  }
  return false;
}

/* ---------------- opponent AI ---------------- */
function aiChooseLane(card) {
  const empty = [0, 1, 2].filter(l => !S.foe.board[l]);
  if (!empty.length) return -1;
  // prefer blocking the strongest player creature, else an open lane to hit face
  return empty.sort((a, b) => {
    const score = l => (S.you.board[l] ? S.you.board[l].atk * 2 - Math.max(0, S.you.board[l].curHp - card.atk) : 3);
    return score(b) - score(a);
  })[0];
}
async function aiTurn() {
  banner(`${FOES[S.stage].name.split(' ')[0]}'s turn`);
  S.foe.maxEnergy = Math.min(8, S.foe.maxEnergy + 1);
  S.foe.energy = S.foe.maxEnergy + (S.round === 1 ? DIFFS[S.diff].foeEnergy : 0);
  draw(S.foe, 1); render(); await wait(650);
  let guard = 0;
  while (guard++ < 8) {
    const playable = S.foe.hand.filter(c => c.cost <= S.foe.energy);
    if (!playable.length) break;
    // spells first when they kill something or the foe is hurt; else biggest creature
    const killSpell = playable.find(c => c.kind === 'spell' && (c.id === 'shatter' || c.id === 'moonfire')
      && S.you.board.some(v => v && v.curHp <= (c.id === 'shatter' ? 5 : 3) && v.atk >= 3));
    const heal = S.foe.life <= 9 && playable.find(c => c.id === 'dawn');
    const study = playable.find(c => c.id === 'study');
    const creatures = playable.filter(c => c.kind === 'creature').sort((a, b) => (b.atk + b.hp) - (a.atk + a.hp));
    const card = killSpell || heal || (creatures[0] && aiChooseLane(creatures[0]) >= 0 ? creatures[0] : null) || study
      || playable.find(c => c.id === 'starfall' && S.you.board.filter(Boolean).length >= 2)
      || playable.find(c => c.id === 'moonfire');
    if (!card) break;
    if (card.kind === 'creature') {
      const lane = aiChooseLane(card); if (lane < 0) break;
      await summon(S.foe, card, lane, 'foe');
    } else {
      payAndRemove(S.foe, card); sfx.spell();
      if (card.id === 'dawn') { S.foe.life = Math.min(S.foe.maxLife, S.foe.life + 5); draw(S.foe, 1); addLog(`${FOES[S.stage].name} casts <b>Second Dawn</b>.`, 'bad'); }
      else if (card.id === 'study') { draw(S.foe, 2); addLog(`${FOES[S.stage].name} studies quickly.`); }
      else if (card.id === 'starfall') { addLog('<b>Starfall</b> rains on your creatures!', 'bad'); S.you.board.forEach((c, i) => { if (c) damageCreature(S.you, i, 2); }); }
      else if (card.id === 'ironbark') {
        const lane = S.foe.board.findIndex(Boolean);
        if (lane >= 0) { const v = S.foe.board[lane]; v.atk += 2; v.hp += 2; v.curHp += 2; addLog(`<b>Ironbark</b> strengthens <b>${v.name}</b>.`, 'bad'); }
      } else { // moonfire / shatter
        const dmg = card.id === 'shatter' ? 5 : 3;
        const lane = S.you.board.map((v, i) => v ? i : -1).filter(i => i >= 0)
          .sort((a, b) => S.you.board[b].atk - S.you.board[a].atk)[0];
        if (lane !== undefined && card.id === 'shatter') { addLog(`<b>Shatter Sigil</b> cracks <b>${S.you.board[lane].name}</b>!`, 'bad'); damageCreature(S.you, lane, dmg); }
        else if (lane !== undefined && S.you.board[lane].curHp <= dmg) { addLog(`<b>Moonfire</b> burns <b>${S.you.board[lane].name}</b>!`, 'bad'); damageCreature(S.you, lane, dmg); }
        else { S.you.life -= 3; floatNum($('you-hero'), '-3', '#ff8a96'); addLog('<b>Moonfire</b> scorches you for 3!', 'bad'); }
      }
      render(); await wait(620); render();
    }
    if (checkEnd()) return true;
    await wait(260);
  }
  addLog(`${FOES[S.stage].name}'s creatures attack!`, 'bad');
  return combatPhase(S.foe, S.you, 'foe');
}
async function endTurn() {
  if (S.busy || S.screen !== 'play') return;
  S.busy = true; S.selected = null; render();
  banner('Your creatures strike!');
  sfx.turn();
  if (await combatPhase(S.you, S.foe, 'you')) return;
  if (await aiTurn()) return;
  S.round++;
  S.you.maxEnergy = Math.min(8, S.you.maxEnergy + 1);
  S.you.energy = S.you.maxEnergy;
  draw(S.you, 1); sfx.draw();
  S.busy = false;
  banner(`Round ${S.round}`);
  addLog(`Round ${S.round} — energy ${S.you.maxEnergy}. Your move.`, 'good');
  render(); checkEnd();
}
function checkEnd() {
  if (S.screen !== 'play') return true;
  if (S.foe.life <= 0) {
    S.screen = 'won'; S.busy = true; S.score += 300 + S.you.life * 10;
    sfx.win(); render(); showEnd(true); return true;
  }
  if (S.you.life <= 0) {
    S.screen = 'lost'; S.busy = true; sfx.lose(); render(); showEnd(false); return true;
  }
  return false;
}

/* ---------------- screens & flow ---------------- */
function startStage(stage) {
  S.stage = stage; S.round = 1; S.selected = null; S.busy = false; S.screen = 'play'; S.log = [];
  const foe = FOES[stage];
  S.you = newSide(24, 0);
  S.foe = newSide(foe.life + DIFFS[S.diff].foeLife, foe.bonus);
  draw(S.you, 5); draw(S.foe, 5);
  S.you.maxEnergy = 1; S.you.energy = 1;
  $('overlay').hidden = true;
  addLog(`Stage ${stage + 1}: <b>${foe.name}</b> — ${foe.title.toLowerCase()}.`);
  addLog('Play a card into a lane, then <b>End Turn</b> to strike.');
  banner(`Stage ${stage + 1}`);
  render();
}
function fanCards(ids) {
  const wrap = document.createElement('div'); wrap.className = 'fan';
  const mid = (ids.length - 1) / 2;
  ids.forEach((id, i) => {
    const el = cardEl(makeCard(id));
    el.style.transform = `rotate(${(i - mid) * 7}deg) translateY(${Math.abs(i - mid) * 13}px)`;
    wrap.appendChild(el);
  });
  return wrap;
}
function showTitle() {
  S.screen = 'title';
  const ov = $('overlay'); ov.hidden = false;
  ov.innerHTML = `<div class="sheet">
    <div class="kicker">☾ A three-lane card duel ☾</div>
    <h1>Hollow Moon Duel</h1>
    <div class="tagline">Outwit Wren, Mother Vex and the Hollow Moon itself — one lane at a time.</div>
    <div id="title-fan"></div>
    <div class="diff-row">${Object.entries(DIFFS).map(([k, d]) =>
      `<button data-diff="${k}" class="${S.diff === k ? 'sel' : ''}">${d.label}</button>`).join('')}</div>
    <button class="big-btn" id="play-btn">⚔ Begin the Duel</button>
    <div style="margin-top:12px"><button class="ghost-btn" id="title-help">How to play</button></div>
  </div>`;
  $('title-fan').appendChild(fanCards(['fox', 'owl', 'kraken', 'witch', 'moonfire']));
  ov.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => { S.diff = b.dataset.diff; sfx.select(); showTitle(); }));
  $('play-btn').addEventListener('click', () => { S.score = 0; sfx.turn(); startStage(0); });
  $('title-help').addEventListener('click', () => showHelp(showTitle));
}
function showHelp(back) {
  const ov = $('overlay'); ov.hidden = false;
  ov.innerHTML = `<div class="sheet">
    <div class="kicker">How to play</div>
    <h1 style="font-size:42px">Three Lanes, One Moon</h1>
    <ul class="rules">
      <li><b>Energy</b> ⚡ grows by 1 each round (max 8) and refills. The gold orb on a card is its cost.</li>
      <li>Click a card in your hand, then a <b>glowing lane</b> to summon it. Spells ask for a glowing target; Moonfire can also hit the enemy hero portrait.</li>
      <li>Press <b>End Turn</b>: each of your creatures strikes the creature across its lane — or the enemy hero if that lane is empty. Defenders strike back!</li>
      <li>Keywords: <b>Swift</b> +1 hero damage · <b>Thorn</b> attackers take 1 · <b>Drain</b> heals your hero · <b>Shield</b> ignores first damage · <b>Blast</b> hits across the lane on play.</li>
      <li>Reduce the rival hero to <b>0 ♥</b> before they do the same to you. Win all <b>three stages</b> to claim the hollow moon.</li>
      <li>Keys: <kbd>1</kbd>–<kbd>7</kbd> pick a card · <kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd> lane · <kbd>Space</kbd> end turn · <kbd>H</kbd> help · <kbd>M</kbd> mute · <kbd>R</kbd> restart.</li>
    </ul>
    <button class="big-btn" id="help-back">Back</button>
  </div>`;
  $('help-back').addEventListener('click', () => { if (back) back(); else { ov.hidden = true; } });
}
function showEnd(won) {
  const ov = $('overlay');
  const last = S.stage >= 2;
  setTimeout(() => {
    ov.hidden = false;
    ov.innerHTML = `<div class="sheet">
      <div class="kicker">${won ? (last ? '☾ The moon is yours ☾' : 'Stage cleared') : 'The moon looks away'}</div>
      <h1>${won ? (last ? 'Champion of the Hollow Moon!' : 'Victory!') : 'Defeat'}</h1>
      <div class="tagline">${won
        ? `${FOES[S.stage].name} bows and steps off the road of borrowed light.`
        : `${FOES[S.stage].name} keeps the light — this time. Shuffle up and duel again.`}</div>
      <div id="end-fan"></div>
      <div class="final-score">Score ${S.score} · Stage ${S.stage + 1} of 3 · Round ${S.round} · Your life ${Math.max(0, S.you.life)} ♥</div>
      ${won && !last ? '<button class="big-btn" id="next-btn">Next Rival ⚔</button>' : ''}
      <button class="big-btn" id="again-btn">${won && last ? 'Duel Again' : 'Try Again'}</button>
      <div style="margin-top:12px"><button class="ghost-btn" id="end-title">Title screen</button></div>
    </div>`;
    $('end-fan').appendChild(fanCards(won ? ['herald', 'stag', 'kraken'] : ['bat', 'cub', 'owl']));
    if (won && !last) $('next-btn').addEventListener('click', () => startStage(S.stage + 1));
    $('again-btn').addEventListener('click', () => { if (won && last) S.score = 0; startStage(won && last ? 0 : S.stage); });
    $('end-title').addEventListener('click', showTitle);
  }, 650);
}

/* ---------------- deterministic screenshot states ---------------- */
function place(side, id, lane, hp) {
  const c = makeCard(id); if (hp) c.curHp = hp;
  if (c.kw === 'SHIELD' && hp) c.shield = false;
  side.board[lane] = c; return c;
}
function shotState(name) {
  S.score = 640; startStage(1);
  if (name === 'title') { showTitle(); return; }
  // a lively mid-game table
  S.round = 5; S.you.life = 19; S.foe.life = 17;
  S.you.maxEnergy = 5; S.you.energy = 3; S.foe.maxEnergy = 5; S.foe.energy = 1;
  S.you.hand = ['stag', 'moonfire', 'owl', 'ironbark', 'herald'].map(makeCard);
  S.foe.hand = ['witch', 'serpent', 'study', 'bat'].map(makeCard);
  place(S.you, 'fox', 0); place(S.you, 'warden', 1, 4); place(S.you, 'witch', 2);
  place(S.foe, 'cub', 0, 2); place(S.foe, 'serpent', 1); place(S.foe, 'archer', 2, 1);
  S.log = [];
  addLog('<b>Cinder Fox</b> strikes <b>Mossback Cub</b> for 3.');
  addLog('<b>Thorn Witch</b> breaks through for <b>4</b>!', 'good');
  addLog('Mother Vex plays <b>Star Archer</b> in the Thorn Lane.');
  addLog('Round 5 — energy 5. Your move.', 'good');
  if (name === 'table') { S.selected = S.you.hand[1]; addLog('Choose a target for <b>Moonfire</b>.'); }
  if (name === 'late') {
    S.round = 9; S.you.life = 9; S.foe.life = 6; S.score = 1480;
    S.you.maxEnergy = 8; S.you.energy = 2;
    place(S.you, 'kraken', 1); place(S.you, 'golem', 2, 3);
    place(S.foe, 'knight', 0, 2); place(S.foe, 'stag', 2, 2);
    S.you.hand = ['starfall', 'dawn', 'fox'].map(makeCard);
    S.log = [];
    addLog('<b>Lantern Kraken</b> blasts the hero for 2.', 'good');
    addLog('<b>Moon Stag</b> strikes <b>Ash Golem</b> for 5.', 'bad');
    addLog('Mother Vex is at <b>6 ♥</b> — finish her!', 'good');
  }
  render();
  if (name === 'win' || name === 'loss') {
    if (name === 'win') { S.foe.life = 0; S.you.life = 11; S.score = 1960; }
    else { S.you.life = 0; S.foe.life = 8; }
    render(); checkEnd();
  }
}

/* ---------------- input & boot ---------------- */
$('end-turn').addEventListener('click', endTurn);
$('foe-hero').addEventListener('click', () => {
  if (S.selected && S.selected.id === 'moonfire') castSpell(S.selected, null, null);
});
$('help-btn').addEventListener('click', () => showHelp(null));
$('mute-btn').addEventListener('click', e => { muted = !muted; e.target.textContent = `Sound: ${muted ? 'off' : 'on'}`; });
$('restart-btn').addEventListener('click', () => { S.score = 0; startStage(0); });
document.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); if (S.screen === 'title') { S.score = 0; startStage(0); } else endTurn(); }
  else if (/^[1-7]$/.test(e.key)) { const c = S.you?.hand[Number(e.key) - 1]; if (c) selectCard(c); }
  else if (['q', 'w', 'e'].includes(e.key.toLowerCase())) {
    const lane = 'qwe'.indexOf(e.key.toLowerCase());
    const t = targetLanes();
    onSlot(t.foe.includes(lane) && !t.you.includes(lane) ? 'foe' : 'you', lane);
  }
  else if (e.key.toLowerCase() === 'h') showHelp(S.screen === 'title' ? showTitle : null);
  else if (e.key.toLowerCase() === 'm') $('mute-btn').click();
  else if (e.key.toLowerCase() === 'r') { S.score = 0; startStage(0); }
  else if (e.key === 'Escape') { S.selected = null; $('overlay').hidden = S.screen === 'play'; render(); }
});
drawStars();
const shot = params.get('shot');
if (shot) shotState(shot);
else { startStage(0); showTitle(); }
