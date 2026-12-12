// combat.js — turn engine: energy, hand, block, Seeds/Bloom, Thorns, Poison, enemy intents.
import { CARD_BY_ID } from './cards.js';
import { encounterFor, makeEnemy, intentOf } from './enemies.js';

export function fxOf(cardInst) {
  const c = CARD_BY_ID[cardInst.id];
  return { def: c, fx: cardInst.up ? { ...c.fx, ...c.up } : c.fx,
           text: cardInst.up ? c.textUp : c.text, name: c.name + (cardInst.up ? '+' : '') };
}
export function startCombat(run, rng, kind) {
  const ids = encounterFor(rng, run.floor + 1, kind);
  const cb = {
    kind, enemies: ids.map(id => makeEnemy(rng, id, run.floor + 1)),
    hand: [], draw: rng.shuffle(run.deck.map(c => ({ ...c }))), discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, block: 0, str: 0, thorns: 0, seeds: 0, weak: 0, vuln: 0,
    powers: [], turn: 1, exhaustedCount: 0, selected: -1, over: false, log: [],
  };
  if (run.relics.includes('brasskey')) cb.energy += 1;
  if (run.relics.includes('seedpouch')) cb.seeds += 3;
  if (run.relics.includes('thornring')) cb.thorns += 3;
  if (run.relics.includes('ironpot')) cb.block += 8;
  drawCards(run, cb, rng, 5 + (run.relics.includes('sundial') ? 1 : 0) + (run.relics.includes('beehive') ? 1 : 0));
  cb.log.push(kind === 'boss' ? 'The Warden turns its glass eyes on you!' : 'Pests in the greenhouse!');
  return cb;
}
export function drawCards(run, cb, rng, n) {
  for (let i = 0; i < n; i++) {
    if (cb.hand.length >= 10) return;
    if (!cb.draw.length) {
      if (!cb.discard.length) return;
      cb.draw = rng.shuffle(cb.discard); cb.discard = [];
      cb.log.push('Discard reshuffled into the draw pile.');
    }
    cb.hand.push(cb.draw.pop());
  }
}
function hurtEnemy(run, cb, e, amount, events, pierce = false) {
  let dmg = amount;
  if (!pierce && e.block > 0) { const absorbed = Math.min(e.block, dmg); e.block -= absorbed; dmg -= absorbed; }
  e.hp -= dmg; e.flash = 1;
  run.stats.damage += dmg;
  events.push({ kind: dmg >= 18 ? 'bigdmg' : 'dmg', text: dmg > 0 ? `-${dmg}` : 'BLOCKED', enemy: e });
  if (e.hp <= 0 && !e.dead) { e.dead = true; events.push({ kind:'kill', text:'💥', enemy:e }); }
  return dmg;
}
export function canPlay(run, cb, idx) {
  const inst = cb.hand[idx]; if (!inst || cb.over) return false;
  const { def, fx } = fxOf(inst);
  if (def.cost > cb.energy) return false;
  if (fx.needSeeds && cb.seeds < fx.needSeeds) return false;
  return true;
}
export function playCard(run, cb, rng, idx, targetIdx) {
  const events = [];
  if (!canPlay(run, cb, idx)) return events;
  const inst = cb.hand[idx];
  const { def, fx } = fxOf(inst);
  const alive = cb.enemies.filter(e => !e.dead);
  let target = targetIdx != null ? cb.enemies[targetIdx] : alive[0];
  if (def.target && (!target || target.dead)) return events;
  cb.hand.splice(idx, 1); cb.selected = -1;
  cb.energy -= def.cost;
  events.push({ kind:'card', text: def.name });
  const prism = run.relics.includes('prismseed') ? 1 : 0;
  let bloomSeeds = 0;
  if (fx.bloomDmg || fx.bloomHeal) {
    bloomSeeds = cb.seeds;
    if (!cb.powers.includes('spring')) cb.seeds = 0;
    if (bloomSeeds > 0) events.push({ kind:'bloom', text:`🌸 BLOOM ×${bloomSeeds}` });
  }
  if (fx.needSeeds) cb.seeds -= fx.needSeeds;
  const targets = fx.aoe ? alive : (target ? [target] : []);
  if (fx.dmg || fx.bloomDmg || fx.thornDmg || fx.compostDmg) {
    const per = (fx.dmg || 0) + (fx.bloomDmg ? (fx.bloomDmg + prism) * bloomSeeds : 0)
      + (fx.thornDmg ? fx.thornDmg * cb.thorns : 0)
      + (fx.compostDmg ? fx.compostDmg * cb.exhaustedCount : 0);
    for (const e of targets) {
      for (let h = 0; h < (fx.hits || 1); h++) {
        let dmg = per + cb.str;
        if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
        if (cb.weak > 0) dmg = Math.floor(dmg * 0.75);
        const wasAlive = !e.dead;
        hurtEnemy(run, cb, e, Math.max(0, dmg), events);
        if (fx.killEnergy && wasAlive && e.dead) { cb.energy += fx.killEnergy; events.push({kind:'energy', text:`+${fx.killEnergy} ☀`}); }
      }
    }
  }
  for (const e of targets) {
    if (fx.weak) e.weak += fx.weak;
    if (fx.vuln) e.vuln += fx.vuln;
    if (fx.poison) { e.poison += fx.poison; events.push({kind:'poison', text:`☠ ${e.poison}`, enemy:e}); }
  }
  if (fx.block || fx.compostBlock) cb.block += (fx.block || 0) + (fx.compostBlock || 0) * cb.exhaustedCount;
  if (fx.seeds) { cb.seeds += fx.seeds; events.push({kind:'seed', text:`🌱 +${fx.seeds} Seeds`}); }
  if (fx.thorn) cb.thorns += fx.thorn;
  if (fx.str) cb.str += fx.str;
  if (fx.energy) cb.energy += fx.energy;
  if (fx.heal || fx.bloomHeal) {
    const amt = (fx.heal || 0) + (fx.bloomHeal || 0) * bloomSeeds;
    run.hp = Math.min(run.maxHp, run.hp + amt);
    events.push({kind:'heal', text:`+${amt} HP`});
  }
  if (fx.power && !cb.powers.includes(fx.power)) cb.powers.push(fx.power);
  if (fx.compostEnergy) {
    if (cb.hand.length) {
      const j = rng.int(0, cb.hand.length - 1);
      const [gone] = cb.hand.splice(j, 1);
      cb.exhaust.push(gone); cb.exhaustedCount++;
      cb.log.push(`Composted ${CARD_BY_ID[gone.id].name}.`);
    }
    cb.energy += fx.compostEnergy;
  }
  let draws = fx.draw || 0;
  if (fx.pollenDraw) draws += Math.floor(cb.seeds / 2);
  if (draws) drawCards(run, cb, rng, draws);
  if (fx.exhaustSelf || def.type === 'power') { cb.exhaust.push(inst); cb.exhaustedCount++; }
  else cb.discard.push(inst);
  run.stats.cardsPlayed++;
  cb.enemies = cb.enemies.filter(e => !e.dead || e.flash > 0);
  if (cb.enemies.every(e => e.dead)) cb.over = 'won';
  return events;
}
export function endTurn(run, cb, rng) {
  const events = [];
  cb.discard.push(...cb.hand); cb.hand = []; cb.selected = -1;
  for (const e of cb.enemies) {
    if (e.dead) continue;
    if (e.poison > 0) { hurtEnemy(run, cb, e, e.poison, events, true); e.poison--; }
  }
  if (cb.enemies.every(e => e.dead)) { cb.over = 'won'; return events; }
  for (const e of cb.enemies) {
    if (e.dead || run.hp <= 0) continue;
    const intent = intentOf(e);
    e.lunge = 1;
    if (intent.kind === 'attack') {
      let dmg = intent.val;
      if (cb.vuln > 0) dmg = Math.floor(dmg * 1.5);
      const absorbed = Math.min(cb.block, dmg); cb.block -= absorbed; dmg -= absorbed;
      run.hp -= dmg;
      events.push({ kind: dmg >= 15 ? 'bighurt' : 'hurt', text: dmg > 0 ? `-${dmg}` : 'BLOCKED', enemy: e });
      if (cb.thorns > 0) hurtEnemy(run, cb, e, cb.thorns, events, true);
    } else if (intent.kind === 'defend') { e.block += intent.val; events.push({kind:'eblock', text:`🛡 +${intent.val}`, enemy:e}); }
    else if (intent.kind === 'buff') { e.str += intent.val; events.push({kind:'buff', text:`⬆ +${intent.val} STR`, enemy:e}); }
    else if (intent.kind === 'debuff') { cb.weak += 1; events.push({kind:'debuff', text:'☠ You are Weak'}); }
    else if (intent.kind === 'summon') {
      if (cb.enemies.filter(x => !x.dead).length < 4) {
        const baby = makeEnemy(rng, 'aphid', run.floor + 1);
        cb.enemies.push(baby); events.push({kind:'summon', text:'✚ Aphid Swarm!', enemy:baby});
      }
    } else if (intent.kind === 'charge') events.push({kind:'charge', text:'★ Charging a huge hit!', enemy:e});
    e.moveIdx++;
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
  }
  if (run.hp <= 0) { cb.over = 'lost'; return events; }
  if (cb.enemies.every(e => e.dead)) { cb.over = 'won'; return events; }
  // new player turn
  cb.turn++;
  cb.block = 0;
  if (!cb.powers.includes('thornkeep')) cb.thorns = Math.max(0, cb.thorns - 1);
  if (cb.weak > 0) cb.weak--;
  if (cb.vuln > 0) cb.vuln--;
  cb.energy = cb.maxEnergy + (cb.powers.includes('sun') ? 1 : 0);
  if (cb.powers.includes('seedling')) cb.seeds += 1;
  if (cb.powers.includes('spring')) run.hp = Math.min(run.maxHp, run.hp + 2);
  if (cb.powers.includes('forge')) cb.str += 1;
  drawCards(run, cb, rng, 5 + (run.relics.includes('beehive') ? 1 : 0));
  events.push({kind:'turn', text:`— TURN ${cb.turn} —`});
  return events;
}
export function usePotion(run, cb, rng, idx) {
  const p = run.potions[idx]; if (!p) return [];
  run.potions.splice(idx, 1);
  const events = [{kind:'potion', text:p.name}];
  if (p.id === 'sun') cb.energy += 2;
  if (p.id === 'heal') run.hp = Math.min(run.maxHp, run.hp + 12);
  if (p.id === 'thorn') cb.thorns += 6;
  if (p.id === 'draw') drawCards(run, cb, rng, 3);
  return events;
}
