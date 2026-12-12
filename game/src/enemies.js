// enemies.js — pests and rogue automatons of the greenhouse, with readable intent patterns.
// Intent kinds: attack (⚔ n), defend (🛡), buff (⬆), summon (✚), debuff (☠), charge (★ big next).
export const ENEMIES = {
  aphid:   { name:'Aphid Swarm', art:'🐛', hp:[16,22], moves:[['attack',5],['attack',7],['buff',2]] },
  snail:   { name:'Brass Snail', art:'🐌', hp:[26,34], moves:[['defend',8],['attack',7],['attack',6]] },
  mite:    { name:'Glass Mite', art:'🕷️', hp:[14,19], moves:[['attack',6],['attack',4],['debuff',1]] },
  beetle:  { name:'Copper Beetle', art:'🪲', hp:[30,38], moves:[['attack',8],['defend',10],['attack',10]] },
  wasp:    { name:'Clockwork Wasp', art:'🐝', hp:[20,26], moves:[['attack',7],['attack',5],['attack',9]] },
  mole:    { name:'Tunnel Mole', art:'🦡', hp:[34,42], moves:[['defend',12],['attack',11],['buff',3]] },
  moth:    { name:'Lantern Moth', art:'🦋', hp:[22,28], moves:[['debuff',1],['attack',9],['attack',9]] },
  frog:    { name:'Pond Automaton', art:'🐸', hp:[38,46], moves:[['attack',9],['summon',1],['attack',7]] },
  // elites
  shears:  { name:'Pruning Shears Golem', art:'✂️', hp:[78,88], elite:true, moves:[['attack',14],['charge',0],['attack',24],['defend',14]] },
  hive:    { name:'Hornet Hive Engine', art:'🛖', hp:[70,80], elite:true, moves:[['summon',1],['attack',12],['buff',3],['attack',16]] },
  oak:     { name:'Rogue Topiary Oak', art:'🌳', hp:[95,110], elite:true, moves:[['attack',15],['defend',18],['attack',18],['buff',2]] },
  // boss
  warden:  { name:'THE GLASSHOUSE WARDEN', art:'🤖', hp:[188,188], boss:true, moves:[['attack',14],['summon',1],['charge',0],['attack',26],['defend',20],['buff',3]] },
};
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['warden'];
  if (kind === 'elite') return [rng.pick(['shears','hive','oak'])];
  const early = [['aphid'],['snail'],['aphid','mite'],['mite','mite'],['wasp']];
  const mid = [['beetle'],['wasp','aphid'],['mole'],['moth','mite'],['snail','wasp'],['frog']];
  const late = [['beetle','moth'],['frog','aphid'],['mole','wasp'],['beetle','beetle'],['moth','moth','mite']];
  const table = floor <= 4 ? early : floor <= 9 ? mid : late;
  return rng.pick(table).slice();
}
export function makeEnemy(rng, id, floor) {
  const d = ENEMIES[id];
  const scale = d.boss ? 1 : 0.78 + Math.max(0, floor - 1) * 0.03;
  const hp = Math.round(rng.int(d.hp[0], d.hp[1]) * scale);
  return { id, name:d.name, art:d.art, hp, maxHp:hp, block:0, str:0, weak:0, vuln:0, poison:0,
           elite:!!d.elite, boss:!!d.boss, moveIdx:rng.int(0, d.moves.length - 1), flash:0, lunge:0 };
}
export function intentOf(enemy) {
  const [kind, val] = ENEMIES[enemy.id].moves[enemy.moveIdx % ENEMIES[enemy.id].moves.length];
  const dmg = kind === 'attack' ? Math.max(1, Math.floor((val + enemy.str) * (enemy.weak > 0 ? 0.75 : 1))) : val;
  return { kind, val: dmg };
}
export const INTENT_LABEL = {
  attack: v => `⚔ ATTACK ${v}`, defend: v => `🛡 DEFEND ${v}`, buff: v => `⬆ BUFF +${v}`,
  summon: () => '✚ SUMMON', debuff: () => '☠ WEAKEN YOU', charge: () => '★ CHARGING…',
};
