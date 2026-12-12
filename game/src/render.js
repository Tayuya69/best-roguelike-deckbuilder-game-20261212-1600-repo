// render.js — every screen as HTML strings: title, battle, map, reward, shop, rest, event, end.
import { CARD_BY_ID, RELICS } from './cards.js';
import { fxOf, canPlay } from './combat.js';
import { intentOf, INTENT_LABEL } from './enemies.js';
import { NODE_INFO } from './map.js';

export const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function cardHtml(inst, opts = {}) {
  const { def, text, name } = fxOf(inst);
  const cls = ['card', def.type, def.rarity, opts.cls || ''].join(' ');
  return `<div class="${cls}" ${opts.attrs || ''} style="${opts.style || ''}" title="${esc(name)}">
    <div class="cost">${def.cost}</div>
    <div class="cname">${esc(name)}</div>
    <div class="cart">${def.art}</div>
    <div class="ctype">${def.type} · ${def.rarity}</div>
    ${def.kw !== '—' ? `<div class="kw">${def.kw}</div>` : '<div class="kw" style="visibility:hidden">·</div>'}
    <div class="ctext">${esc(text)}</div>
    ${opts.key ? `<div class="key">[${opts.key}]</div>` : ''}
  </div>`;
}
export function topbar(run) {
  const relics = run.relics.map(id => {
    const r = RELICS.find(x => x.id === id);
    return `<div class="relic" title="${esc(r.name)}: ${esc(r.text)}">${r.art}</div>`;
  }).join('');
  const potions = [0,1].map(i => {
    const p = run.potions[i];
    return `<button class="potion" data-act="potion" data-i="${i}" ${p ? '' : 'disabled'}
      title="${p ? esc(p.name + ': ' + p.text) : 'Empty potion slot'}">${p ? p.art : '·'}</button>`;
  }).join('');
  return `<div class="topbar">
    <span class="brand">🌿 VERDIGRIS GARDEN</span>
    <span class="pill hp">❤️ ${run.hp}/${run.maxHp}</span>
    <span class="pill gold">🪙 ${run.gold} gold</span>
    <span class="pill">🏛 Floor ${Math.min(run.floor + 1, 15)}/15</span>
    <span class="pill" data-act="deck" style="cursor:pointer" title="View deck (M map)">🂠 Deck ${run.deck.length}</span>
    <div class="relicbar">${relics}${potions}</div>
  </div>`;
}
function hpbar(hp, max) {
  const pct = Math.max(0, Math.min(100, hp / max * 100));
  return `<div class="hpbar"><i style="width:${pct}%"></i><span>${Math.max(0,hp)} / ${max} HP</span></div>`;
}
export function battleHtml(run, cb) {
  const enemies = cb.enemies.map((e, i) => {
    const intent = intentOf(e);
    const st = [
      e.block ? `<span class="status block">🛡 ${e.block}</span>` : '',
      e.poison ? `<span class="status bad">☠ Poison ${e.poison}</span>` : '',
      e.weak ? `<span class="status bad">Weak ${e.weak}</span>` : '',
      e.vuln ? `<span class="status bad">Vuln ${e.vuln}</span>` : '',
      e.str ? `<span class="status">⬆ STR ${e.str}</span>` : '',
    ].join('');
    return `<div class="enemy ${e.boss ? 'boss' : e.elite ? 'elite' : ''} ${cb.selected >= 0 ? 'targetable' : ''} ${e.flash ? 'flash' : ''} ${e.lunge ? 'lunge' : ''}"
        data-act="enemy" data-i="${i}" id="enemy-${i}">
      <div class="intent ${intent.kind}">${INTENT_LABEL[intent.kind](intent.val)}</div>
      <div class="body">${e.art}</div>
      <div class="name">${esc(e.name)}</div>
      ${hpbar(e.hp, e.maxHp)}
      <div class="statusrow">${st}</div>
    </div>`;
  }).join('');
  const hand = cb.hand.map((inst, i) => cardHtml(inst, {
    key: i + 1,
    cls: (canPlay(run, cb, i) ? 'playable' : 'unplayable') + (cb.selected === i ? ' selected' : ''),
    attrs: `data-act="card" data-i="${i}"`,
  })).join('');
  const myStatus = [
    cb.block ? `<span class="status block">🛡 Block ${cb.block}</span>` : '',
    cb.seeds ? `<span class="status seed">🌱 Seeds ${cb.seeds}</span>` : '',
    cb.thorns ? `<span class="status thorn">🌵 Thorns ${cb.thorns}</span>` : '',
    cb.str ? `<span class="status">⬆ STR ${cb.str}</span>` : '',
    cb.weak ? `<span class="status bad">☠ Weak ${cb.weak}</span>` : '',
    ...cb.powers.map(p => `<span class="status">✦ ${p}</span>`),
  ].join('');
  return `<div class="screen">
    <div class="battle-floor"></div>
    ${cb.selected >= 0 ? '<div class="target-hint">🎯 Choose a target enemy — or press Esc</div>' : ''}
    <div class="log">${cb.log.slice(-3).map(esc).join('<br>')}</div>
    <div class="keeper" id="keeper">
      <div class="body">🧑‍🌾</div>
      <div class="name">You, the Keeper</div>
      ${hpbar(run.hp, run.maxHp)}
      <div class="statusrow">${myStatus}</div>
    </div>
    <div class="enemies">${enemies}</div>
    <div class="pile draw"><div>🂠</div><div class="n">${cb.draw.length}</div><small>DRAW PILE</small></div>
    <div class="pile discard"><div>🗑</div><div class="n">${cb.discard.length}</div><small>DISCARD</small></div>
    <div class="pile exhaust"><div class="n">${cb.exhaust.length}</div><small>EXHAUST</small></div>
    <div class="energy-orb"><b>${cb.energy}/${cb.maxEnergy}</b><small>☀ ENERGY</small></div>
    <div class="hand">${hand}</div>
    <button class="endturn ${cb.energy === 0 ? 'glow' : ''}" data-act="endturn">END TURN ▶<br><small>[E] · Turn ${cb.turn}</small></button>
  </div>`;
}
export function mapHtml(run, avail) {
  const rows = run.map, floors = rows.length;
  const pos = n => ({ x: 8 + n.col * 14, y: 94 - n.floor * (88 / (floors - 1)) });
  let lines = '';
  for (const row of rows) for (const n of row) for (const c of n.next) {
    const up = rows[n.floor + 1].find(m => m.col === c); if (!up) continue;
    const a = pos(n), b = pos(up);
    const live = avail.some(v => v.floor === up.floor && v.col === up.col) && n.done;
    lines += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${live ? '#f2b63c' : '#0b5c40'}" stroke-width="${live ? 7 : 4}" stroke-dasharray="${live ? '' : '7 6'}" opacity="0.75"/>`;
  }
  const nodes = rows.flat().map(n => {
    const p = pos(n), info = NODE_INFO[n.type];
    const isAvail = avail.some(v => v.floor === n.floor && v.col === n.col);
    const here = run.pos && run.pos.floor === n.floor && run.pos.col === n.col;
    return `<div class="map-node ${n.type} ${n.done ? 'done' : ''} ${isAvail ? 'avail' : ''}"
      style="left:${p.x}%;top:${p.y}%;${here ? 'outline:5px solid #c0392b;' : ''}"
      ${isAvail ? `data-act="node" data-f="${n.floor}" data-c="${n.col}"` : ''}
      title="Floor ${n.floor + 1}: ${info.label}">${info.art}${(isAvail || n.type === 'boss') ? `<small>${info.label}</small>` : ''}</div>`;
  }).join('');
  const legend = Object.values(NODE_INFO).map(v => `<div>${v.art} ${v.label}</div>`).join('');
  return `<div class="screen"><div class="map-wrap">
    <div class="map-board"><svg preserveAspectRatio="none">${lines}</svg>${nodes}</div>
    <div class="map-side"><h2>🗺 The Greenhouse</h2>
      <p>Climb <b>15 floors</b> of glass and brass. Beat the <b>👑 Glasshouse Warden</b> at the top to end the run.</p>
      <p style="margin:10px 0">You are on <b>Floor ${Math.min(run.floor + 1, 15)}</b>. Glowing rooms are your next step — click one.</p>
      <div class="legend">${legend}</div>
      <p style="margin-top:10px">🌱 Plant <b>Seeds</b>, then <b>Bloom</b> them. 🌵 Thorns bite back. ☀ Sunlight is energy.</p>
    </div>
  </div></div>`;
}
export function titleHtml(fanCards) {
  return `<div class="screen"><div class="title-wrap">
    <div class="game-title">VERDIGRIS GARDEN</div>
    <div class="game-sub">— Deck of the Clockwork Greenhouse —</div>
    <div class="title-art">🏛️🌿⚙️🌸</div>
    <button class="big-btn" data-act="start">🌱 BEGIN THE CLIMB</button>
    <div class="howto"><b>How to play:</b> 3 ☀ Energy a turn, draw 5. Click a card (or keys <b>1–9</b>), click an enemy to target.
      Read enemy <b>intents</b> before they hit. Plant <b>🌱 Seeds → 🌸 Bloom</b>, grow <b>🌵 Thorns</b>, spend <b>☀ Sunlight</b>.
      Climb the branching map, draft cards &amp; relics, slay the 👑 Warden on Floor 15. <b>E</b> end turn · <b>M</b> map · <b>Esc</b> pause.</div>
    <div class="fan">${fanCards.map((c, i) => cardHtml(c, { style: `--r:${(i - 2) * 4}deg` })).join('')}</div>
  </div></div>`;
}
export function rewardHtml(run, choices, gains) {
  return `<div class="screen"><div class="panel">
    <h1>🌸 VICTORY!</h1>
    <div class="sub">The pests scatter among the ferns. Choose a card for your deck:</div>
    <div class="gain-row">${gains.map(g => `<span class="gain">${esc(g)}</span>`).join('')}</div>
    <div class="choice-row">${choices.map((c, i) => cardHtml(c, { attrs: `data-act="reward" data-i="${i}"`, key: i + 1 })).join('')}</div>
    <button class="skip-btn" data-act="skip-reward">Skip — keep the deck lean ▶</button>
  </div></div>`;
}
export function shopHtml(run, stock) {
  const items = stock.map((s, i) => `<div class="shop-item ${s.sold ? 'sold' : ''}">
    ${cardHtml(s.card, { attrs: s.sold ? '' : `data-act="buy" data-i="${i}"` })}
    <div class="price">${s.sold ? 'SOLD' : `🪙 ${s.price} gold`}</div></div>`).join('');
  return `<div class="screen"><div class="panel">
    <h1>🛒 The Potting Shed Shop</h1>
    <div class="sub">“Fine cards, keeper. Mind the aphids.” You have <b>🪙 ${run.gold}</b>.</div>
    <div class="shop-grid">${items}</div>
    <button class="skip-btn" data-act="leave">Leave the shop ▶</button>
  </div></div>`;
}
export function restHtml(run) {
  const upgradable = run.deck.filter(c => !c.up).length;
  return `<div class="screen"><div class="panel">
    <h1>🔥 A Warm Rest Nook</h1>
    <div class="event-art">🪑☕🌿</div>
    <div class="event-text">Steam curls from a brass kettle. Your HP is <b>${run.hp}/${run.maxHp}</b>.
      Rest to heal, or spend the quiet sharpening one of your ${upgradable} un-upgraded cards.</div>
    <div class="event-choices">
      <button data-act="rest-heal">😴 Rest — heal ${Math.round(run.maxHp * 0.3)} HP</button>
      <button data-act="rest-upgrade">🔨 Upgrade a random card (+ version)</button>
    </div>
  </div></div>`;
}
export function eventHtml(ev) {
  return `<div class="screen"><div class="panel">
    <h1>${ev.art} ${esc(ev.title)}</h1>
    <div class="event-art">${ev.art}</div>
    <div class="event-text">${esc(ev.text)}</div>
    <div class="event-choices">${ev.choices.map((c, i) =>
      `<button data-act="event" data-i="${i}">${esc(c.label)}</button>`).join('')}</div>
  </div></div>`;
}
export function endHtml(run, won) {
  const mins = Math.max(1, Math.round((Date.now() - run.stats.started) / 60000));
  return `<div class="screen"><div class="panel">
    <h1>${won ? '👑 THE WARDEN FALLS!' : '🥀 THE GARDEN CLAIMS YOU'}</h1>
    <div class="event-art">${won ? '🌸🏛️☀️' : '🍂🪦🌿'}</div>
    <div class="sub">${won
      ? 'Sunlight floods the top floor. The Clockwork Greenhouse blooms again — because of your deck.'
      : 'Your cards scatter like petals. Somewhere below, a new keeper picks up the watering can…'}</div>
    <div class="stats">
      <div class="stat"><b>${Math.min(run.floor + 1, 15)}/15</b>Floors climbed</div>
      <div class="stat"><b>${run.deck.length}</b>Cards in deck</div>
      <div class="stat"><b>${run.stats.damage}</b>Damage dealt</div>
      <div class="stat"><b>${run.stats.kills}</b>Battles won</div>
      <div class="stat"><b>${run.relics.length}</b>Relics</div>
      <div class="stat"><b>${mins} min</b>Run time</div>
    </div>
    <button class="big-btn" data-act="start">🌱 NEW RUN</button>
  </div></div>`;
}
export function deckOverlayHtml(run) {
  return `<div class="overlay"><h1>🂠 Your Deck (${run.deck.length})</h1>
    <div class="deck-grid">${run.deck.map(c => cardHtml(c)).join('')}</div>
    <button class="skip-btn" data-act="close-overlay">Close [Esc]</button></div>`;
}
export function pauseHtml() {
  return `<div class="overlay"><h1>⏸ Paused</h1>
    <div class="event-text" style="margin-top:16px">Keys: <b>1–9</b> play card · <b>E</b> end turn · <b>M</b> map / deck · <b>Esc</b> pause.
    🌱 Seeds feed 🌸 Bloom cards. 🌵 Thorns reflect attacks. ☀ Sunlight grants Energy. 🍂 Compost rewards Exhaust.</div>
    <button class="big-btn" data-act="close-overlay">▶ RESUME</button>
    <button class="skip-btn" data-act="start">🌱 Abandon run — new game</button></div>`;
}
export { CARD_BY_ID };
