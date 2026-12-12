// main.js — run state machine: title → map → rooms (battle/shop/rest/event) → boss → end.
// Keyboard + mouse, deterministic ?shot= scenes for screenshots, no network.
import { makeRng, seedFromUrl, shotFromUrl } from './rng.js';
import { CARDS, CARD_BY_ID, starterDeck, rewardPool, RELICS, POTIONS } from './cards.js';
import { generateMap, EVENTS } from './map.js';
import { startCombat, playCard, endTurn, usePotion, canPlay, fxOf } from './combat.js';
import { makeEnemy } from './enemies.js';
import * as R from './render.js';
import { sfx } from './audio.js';

const app = document.getElementById('app');
const floaters = document.getElementById('floaters');
const bannerEl = document.getElementById('banner');
let rng = makeRng(seedFromUrl());
let run = null, cb = null, screen = 'title', overlay = '', pending = null, busy = false;

function newRun() {
  run = { hp: 80, maxHp: 80, gold: 60, deck: starterDeck(), relics: ['seedpouch'], // every keeper starts with a Seed Pouch potions: [{ ...POTIONS[0] }],
          floor: 0, pos: null, map: generateMap(rng), stats: { damage: 0, kills: 0, cardsPlayed: 0, started: Date.now() } };
  cb = null; pending = null; overlay = '';
  screen = 'map';
}
function availNodes() {
  if (!run.pos) return run.map[0];
  const here = run.map[run.pos.floor].find(n => n.col === run.pos.col);
  return (here ? here.next : []).map(c => run.map[run.pos.floor + 1].find(n => n.col === c)).filter(Boolean);
}
function draw() {
  let html = run && screen !== 'title' ? R.topbar(run) : '';
  if (screen === 'title') html += R.titleHtml(['bloomburst','thorncrown','solarflare','worldtree','seedbag'].map(id => ({ id, up: false })));
  else if (screen === 'map') html += R.mapHtml(run, availNodes());
  else if (screen === 'battle') html += R.battleHtml(run, cb);
  else if (screen === 'reward') html += R.rewardHtml(run, pending.choices, pending.gains);
  else if (screen === 'shop') html += R.shopHtml(run, pending.stock);
  else if (screen === 'rest') html += R.restHtml(run);
  else if (screen === 'event') html += R.eventHtml(pending.event);
  else if (screen === 'end') html += R.endHtml(run, pending.won);
  if (overlay === 'deck') html += R.deckOverlayHtml(run);
  if (overlay === 'pause') html += R.pauseHtml();
  app.innerHTML = html;
}
function banner(text) {
  bannerEl.textContent = text;
  bannerEl.classList.remove('show'); void bannerEl.offsetWidth; bannerEl.classList.add('show');
}
function float(text, x, y, cls = '') {
  const d = document.createElement('div');
  d.className = 'floater ' + cls; d.textContent = text;
  d.style.left = x + 'px'; d.style.top = y + 'px';
  floaters.appendChild(d); setTimeout(() => d.remove(), 1100);
}
function showEvents(events) {
  let delay = 0;
  for (const ev of events) {
    const at = delay; delay += 130;
    setTimeout(() => {
      const W = innerWidth, H = innerHeight;
      if (ev.enemy) {
        const idx = cb ? cb.enemies.indexOf(ev.enemy) : -1;
        const el = document.getElementById('enemy-' + idx);
        const r = el ? el.getBoundingClientRect() : { left: W * 0.72, top: H * 0.3, width: 160 };
        float(ev.text, r.left + r.width / 2, r.top + 40, ev.kind === 'poison' ? 'seed' : '');
        if (ev.kind === 'dmg' || ev.kind === 'bigdmg' || ev.kind === 'kill') sfx.hit(ev.kind !== 'dmg');
      } else if (ev.kind === 'hurt' || ev.kind === 'bighurt') {
        float(ev.text, W * 0.16, H * 0.42, 'hurt'); sfx.hurt();
        if (ev.kind === 'bighurt') { app.classList.add('shake'); setTimeout(() => app.classList.remove('shake'), 380); }
      } else if (ev.kind === 'turn') { banner(ev.text); sfx.turn(); }
      else if (ev.kind === 'bloom') { float(ev.text, W / 2, H * 0.4, 'bloom'); sfx.bloom(); }
      else if (ev.kind === 'heal') float(ev.text, W * 0.16, H * 0.36, 'heal');
      else if (ev.kind === 'seed' || ev.kind === 'energy') float(ev.text, W * 0.16, H * 0.5, 'seed');
      else if (ev.kind === 'card') sfx.snap();
      else if (ev.text) float(ev.text, W / 2, H * 0.3, 'info');
    }, at);
  }
  return delay;
}
function enterNode(node) {
  node.done = true; run.pos = { floor: node.floor, col: node.col }; run.floor = node.floor;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    cb = startCombat(run, rng, node.type);
    screen = 'battle';
    banner(node.type === 'boss' ? '👑 THE GLASSHOUSE WARDEN' : node.type === 'elite' ? '💀 ELITE!' : '⚔️ BATTLE!');
    sfx.turn();
  } else if (node.type === 'shop') {
    pending = { stock: rewardPool(rng, 4).map(card => ({ card, sold: false,
      price: Math.round(({common:45,uncommon:75,rare:130}[CARD_BY_ID[card.id].rarity]) * rng.next() * 0.3 + ({common:45,uncommon:75,rare:130}[CARD_BY_ID[card.id].rarity])) })) };
    screen = 'shop';
  } else if (node.type === 'rest') screen = 'rest';
  else if (node.type === 'treasure') {
    const gains = [grantRelic(), `🪙 +${grantGold(40)} gold`].filter(Boolean);
    pending = { choices: rewardPool(rng, 3), gains: ['🎁 Treasure room!', ...gains] };
    screen = 'reward'; sfx.coin();
  } else { pending = { event: rng.pick(EVENTS) }; screen = 'event'; }
  draw();
}
function grantGold(base) {
  const amt = Math.round(base * (run.relics.includes('goldtrowel') ? 1.25 : 1));
  run.gold += amt; return amt;
}
function grantRelic() {
  const missing = RELICS.filter(r => !run.relics.includes(r.id));
  if (!missing.length) return null;
  const r = rng.pick(missing); run.relics.push(r.id);
  if (r.id === 'glassheart') { run.maxHp += 12; run.hp += 12; }
  return `${r.art} Relic: ${r.name}`;
}
function grantPotion() {
  if (run.potions.length >= 2) return null;
  const p = { ...rng.pick(POTIONS) }; run.potions.push(p);
  return `${p.art} Potion: ${p.name}`;
}
function afterBattle() {
  run.stats.kills++;
  run.hp = Math.min(run.maxHp, run.hp + 3 + (run.relics.includes('dewstone') ? 4 : 0)); // catch your breath
  const wasBoss = cb.kind === 'boss';
  const gains = [`🪙 +${grantGold(cb.kind === 'elite' ? 55 : 28)} gold`];
  if (cb.kind === 'elite') { const r = grantRelic(); if (r) gains.push(r); }
  const p = rng.chance(0.35) ? grantPotion() : null; if (p) gains.push(p);
  cb = null;
  if (wasBoss) { pending = { won: true }; screen = 'end'; sfx.win(); draw(); return; }
  pending = { choices: rewardPool(rng, 3), gains };
  screen = 'reward'; sfx.coin(); draw();
}
function finishCombatIfOver() {
  if (!cb || !cb.over) return false;
  busy = true;
  setTimeout(() => {
    busy = false;
    if (cb.over === 'won') afterBattle();
    else { pending = { won: false }; screen = 'end'; sfx.lose(); draw(); }
  }, 650);
  return true;
}
function tryPlayCard(i) {
  if (screen !== 'battle' || busy || !canPlay(run, cb, i)) { if (screen === 'battle') sfx.block(); return; }
  const { def } = fxOf(cb.hand[i]);
  if (def.target && cb.enemies.filter(e => !e.dead).length > 1) {
    cb.selected = cb.selected === i ? -1 : i; sfx.snap(); draw(); return;
  }
  const events = playCard(run, cb, rng, i, cb.enemies.findIndex(e => !e.dead));
  draw(); showEvents(events); finishCombatIfOver();
}
function doEndTurn() {
  if (screen !== 'battle' || busy) return;
  busy = true;
  const events = endTurn(run, cb, rng);
  draw();
  const wait = showEvents(events);
  setTimeout(() => {
    busy = false;
    if (cb) { cb.enemies.forEach(e => { e.flash = 0; e.lunge = 0; }); cb.enemies = cb.enemies.filter(e => !e.dead); }
    if (!finishCombatIfOver()) draw();
  }, Math.min(wait + 250, 1600));
}
function applyEventFx(fx) {
  const notes = [];
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); notes.push(`+${fx.heal} HP`); }
  if (fx.hp) { run.hp = Math.max(1, run.hp + fx.hp); notes.push(`${fx.hp} HP`); }
  if (fx.gold) { if (fx.gold < 0 && run.gold < -fx.gold) { banner('Not enough gold!'); return false; } run.gold += fx.gold; notes.push(`${fx.gold > 0 ? '+' : ''}${fx.gold} gold`); }
  if (fx.relic) { const r = grantRelic(); if (r) notes.push(r); }
  if (fx.potion) { const p = grantPotion(); notes.push(p || 'Potion slots full'); }
  if (fx.card) { const c = rng.pick(CARDS.filter(x => x.rarity === 'rare')); run.deck.push({ id: c.id, up: false }); notes.push(`Card: ${c.name}`); }
  if (fx.upgrade) { const c = rng.pick(run.deck.filter(x => !x.up)); if (c) { c.up = true; notes.push(`Upgraded ${CARD_BY_ID[c.id].name}+`); } }
  if (fx.remove && run.deck.length > 5) { const [gone] = run.deck.splice(rng.int(0, run.deck.length - 1), 1); notes.push(`Removed ${CARD_BY_ID[gone.id].name}`); }
  if (notes.length) banner(notes.join(' · '));
  sfx.coin();
  return true;
}
app.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act, i = Number(el.dataset.i);
  if (act === 'start') { rng = makeRng(seedFromUrl() + Math.floor(Math.random() * 0)); newRun(); sfx.bloom(); draw(); }
  else if (act === 'node') { const n = run.map[Number(el.dataset.f)].find(m => m.col === Number(el.dataset.c)); if (n) enterNode(n); }
  else if (act === 'card') tryPlayCard(i);
  else if (act === 'enemy') {
    if (screen === 'battle' && cb.selected >= 0 && !busy) {
      const events = playCard(run, cb, rng, cb.selected, i);
      draw(); showEvents(events); finishCombatIfOver();
    }
  }
  else if (act === 'endturn') doEndTurn();
  else if (act === 'potion' && screen === 'battle' && !busy) { const ev = usePotion(run, cb, rng, i); draw(); showEvents(ev); }
  else if (act === 'reward') { run.deck.push(pending.choices[i]); banner(`Added ${CARD_BY_ID[pending.choices[i].id].name}`); sfx.snap(); screen = 'map'; draw(); }
  else if (act === 'skip-reward' || act === 'leave') { screen = 'map'; draw(); }
  else if (act === 'buy') {
    const s = pending.stock[i];
    if (run.gold >= s.price) { run.gold -= s.price; s.sold = true; run.deck.push(s.card); sfx.coin(); }
    else banner('Not enough gold!');
    draw();
  }
  else if (act === 'rest-heal') { run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3)); banner('😴 Rested'); screen = 'map'; draw(); }
  else if (act === 'rest-upgrade') {
    const c = rng.pick(run.deck.filter(x => !x.up));
    if (c) { c.up = true; banner(`🔨 ${CARD_BY_ID[c.id].name}+`); }
    screen = 'map'; draw();
  }
  else if (act === 'event') { if (applyEventFx(pending.event.choices[i].fx)) { screen = 'map'; draw(); } }
  else if (act === 'deck') { overlay = 'deck'; draw(); }
  else if (act === 'close-overlay') { overlay = ''; draw(); }
});
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (overlay) overlay = '';
    else if (screen === 'battle' && cb.selected >= 0) cb.selected = -1;
    else if (screen !== 'title') overlay = 'pause';
    draw(); return;
  }
  if (overlay) return;
  if (k >= '1' && k <= '9') {
    const i = Number(k) - 1;
    if (screen === 'battle') tryPlayCard(i);
    else if (screen === 'reward' && pending.choices[i]) { run.deck.push(pending.choices[i]); screen = 'map'; draw(); }
  }
  else if (k === 'e') doEndTurn();
  else if (k === 'm') { if (screen === 'battle') { overlay = 'deck'; draw(); } }
  else if (k === 'enter' && screen === 'title') { newRun(); draw(); }
});
// ---------- deterministic screenshot scenes ----------
function shotScene(name) {
  rng = makeRng(20261212);
  newRun();
  run.floor = 5; run.hp = 60; run.maxHp = 80; run.gold = 137;
  run.deck = [...starterDeck(),
    ...['bloomburst','thornwhip','bramble','pollen','solarflare','seedbag','trellis','aphidspray','graft','dewshield','compostbomb','photosyn']
      .map(id => ({ id, up: id === 'bloomburst' }))];
  run.relics = ['brasskey','seedpouch','thornring','sundial'];
  run.potions = [{ ...POTIONS[0] }, { ...POTIONS[1] }];
  if (name === 'start') { screen = 'title'; run = null; }
  else if (name === 'map') {
    // walk a plausible path so done/avail rooms read clearly
    let node = run.map[0][0];
    for (let f = 0; f <= 5; f++) {
      node.done = true; run.pos = { floor: node.floor, col: node.col };
      const nxt = node.next.map(c => run.map[f + 1].find(m => m.col === c)).filter(Boolean);
      if (nxt.length) node = nxt[Math.min(1, nxt.length - 1)];
    }
    run.floor = 5; screen = 'map';
  } else if (name === 'reward') {
    pending = { choices: [{ id:'worldtree', up:false }, { id:'eternal', up:false }, { id:'thornstorm', up:false }],
                gains: ['🪙 +42 gold', '🗝️ Relic: Brass Winding Key', '🧪 Potion: Sunlight Draught'] };
    screen = 'reward';
  } else { // battle (cover)
    screen = 'battle';
    const beetle = makeEnemy(rng, 'beetle', 6); beetle.hp = 24; beetle.maxHp = 38; beetle.moveIdx = 0; beetle.vuln = 2; beetle.poison = 3;
    const snail = makeEnemy(rng, 'snail', 6); snail.hp = 31; snail.maxHp = 34; snail.moveIdx = 0; snail.block = 8;
    const wasp = makeEnemy(rng, 'wasp', 6); wasp.hp = 17; wasp.maxHp = 26; wasp.moveIdx = 2;
    cb = { kind:'battle', enemies:[beetle, snail, wasp],
      hand: ['bloomburst','shears','bramble','pollen','solarflare'].map(id => ({ id, up: id === 'bloomburst' })),
      draw: Array.from({ length: 14 }, () => ({ id:'snip', up:false })),
      discard: Array.from({ length: 6 }, () => ({ id:'glass', up:false })),
      exhaust: [{ id:'sunpatch', up:false }, { id:'weedpull', up:false }],
      energy: 2, maxEnergy: 3, block: 9, str: 1, thorns: 3, seeds: 4, weak: 0, vuln: 0,
      powers: ['seedling'], turn: 3, exhaustedCount: 2, selected: -1, over: false,
      log: ['Turn 3 — 4 Seeds planted. Bloom Burst is loaded!', 'Copper Beetle is Vulnerable + Poisoned.'] };
  }
  draw();
}
const shot = shotFromUrl();
if (shot) shotScene(shot); else draw();
window.__verdigris = { get state() { return { screen, run, cb }; }, newRun, enterNode, tryPlayCard, doEndTurn, availNodes };
