// map.js — branching greenhouse map: 15 floors of rooms ending at the Glasshouse Warden.
export const NODE_INFO = {
  battle:   { art:'⚔️', label:'Battle' },
  elite:    { art:'💀', label:'Elite' },
  event:    { art:'❓', label:'Event' },
  shop:     { art:'🛒', label:'Shop' },
  rest:     { art:'🔥', label:'Rest' },
  treasure: { art:'🎁', label:'Treasure' },
  boss:     { art:'👑', label:'BOSS' },
};
export function generateMap(rng, floors = 15) {
  const rows = [];
  for (let f = 0; f < floors; f++) {
    const count = f === floors - 1 ? 1 : rng.int(2, 4);
    const cols = rng.shuffle([0,1,2,3,4,5,6]).slice(0, count).sort((a,b) => a - b);
    rows.push(cols.map(col => ({ floor:f, col, type: typeFor(rng, f, floors), next:[], done:false })));
  }
  for (let f = 0; f < floors - 1; f++) {
    for (const node of rows[f]) {
      const sorted = rows[f + 1].slice().sort((a,b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(sorted[0].col);
      if (sorted[1] && Math.abs(sorted[1].col - node.col) <= 2 && rng.chance(0.55)) node.next.push(sorted[1].col);
      node.next = [...new Set(node.next)];
    }
    // every node above must be reachable from below
    for (const up of rows[f + 1]) {
      if (!rows[f].some(n => n.next.includes(up.col))) {
        const near = rows[f].slice().sort((a,b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        near.next.push(up.col);
      }
    }
  }
  return rows;
}
function typeFor(rng, f, floors) {
  if (f === floors - 1) return 'boss';
  if (f === 0) return 'battle';
  if (f === floors - 2) return 'rest';
  if (f === 7) return rng.chance(0.6) ? 'treasure' : 'rest';
  const r = rng.next();
  if (f >= 4 && r < 0.14) return 'elite';
  if (r < 0.26) return 'event';
  if (r < 0.36) return 'shop';
  if (r < 0.46) return 'rest';
  if (r < 0.52) return 'treasure';
  return 'battle';
}
export const EVENTS = [
  { title:'The Singing Fountain', art:'⛲', text:'Brass fish sing in a marble basin. The water smells of rain and honey.',
    choices:[ {label:'Drink deep — heal 14 HP', fx:{heal:14}}, {label:'Fill a flask — gain a potion', fx:{potion:true}}, {label:'Toss a coin — pay 20 gold, gain a relic', fx:{gold:-20, relic:true}} ] },
  { title:'A Lost Seed Library', art:'📚', text:'Drawers of labelled seeds, tended by nobody for a hundred years.',
    choices:[ {label:'Take a rare seed — gain a random card', fx:{card:true}}, {label:'Study the catalogues — upgrade a random card', fx:{upgrade:true}}, {label:'Leave it sleeping', fx:{}} ] },
  { title:'The Grafting Bench', art:'🪚', text:'Sharp tools, clean bandages, and a very confident instruction card.',
    choices:[ {label:'Graft thorns — lose 6 HP, gain a relic', fx:{hp:-6, relic:true}}, {label:'Prune your deck — remove a random card', fx:{remove:true}}, {label:'Walk away', fx:{}} ] },
  { title:'Sunbeam Conservatory', art:'🌞', text:'A shaft of perfect noon light, warm as a held hand.',
    choices:[ {label:'Bask — heal 10 HP', fx:{heal:10}}, {label:'Charge crystals — gain 45 gold', fx:{gold:45}}, {label:'Meditate — upgrade a random card', fx:{upgrade:true}} ] },
];
