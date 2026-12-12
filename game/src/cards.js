// cards.js — the 44-card pool. Every card is data; combat.js interprets the effect fields.
// Combo families named on-card: SEED→BLOOM, THORN reflect, SUNLIGHT energy, COMPOST exhaust, POLLEN draw.
const C = (id, name, cost, type, rarity, art, kw, text, fx, up, textUp, target = null) =>
  ({ id, name, cost, type, rarity, art, kw, text, fx, up, textUp, target: target ?? (type === 'attack' && !fx.aoe) });

export const CARDS = [
  // ---- starter ----
  C('snip','Pruning Snip',1,'attack','starter','✂️','—','Deal 6 damage.',{dmg:6},{dmg:9},'Deal 9 damage.'),
  C('glass','Glass Pane',1,'skill','starter','🪟','—','Gain 5 Block.',{block:5},{block:8},'Gain 8 Block.',false),
  C('sow','Sow Seeds',0,'skill','starter','🌱','SEED','Plant 2 Seeds.',{seeds:2},{seeds:3},'Plant 3 Seeds.',false),
  C('water','Watering Can',1,'skill','starter','💧','SEED','Gain 4 Block. Plant 1 Seed.',{block:4,seeds:1},{block:6,seeds:2},'Gain 6 Block. Plant 2 Seeds.',false),
  // ---- common attacks ----
  C('trowel','Trowel Jab',1,'attack','common','🥄','—','Deal 8 damage.',{dmg:8},{dmg:11},'Deal 11 damage.'),
  C('shears','Twin Shears',1,'attack','common','✂️','—','Deal 4 damage twice.',{dmg:4,hits:2},{dmg:6,hits:2},'Deal 6 damage twice.'),
  C('thornwhip','Thorn Whip',1,'attack','common','🌿','THORN','Deal 5. Gain 2 Thorns.',{dmg:5,thorn:2},{dmg:7,thorn:3},'Deal 7. Gain 3 Thorns.'),
  C('aphidspray','Aphid Spray',1,'attack','common','🧴','POISON','Deal 4. Apply 3 Poison.',{dmg:4,poison:3},{dmg:6,poison:4},'Deal 6. Apply 4 Poison.'),
  C('pot','Terracotta Pot',2,'attack','common','🏺','—','Deal 14 damage.',{dmg:14},{dmg:19},'Deal 19 damage.'),
  C('rake','Rake Sweep',1,'attack','common','🧹','—','Deal 5 damage to ALL enemies.',{dmg:5,aoe:true},{dmg:8,aoe:true},'Deal 8 to ALL enemies.'),
  C('bloomdart','Bloom Dart',1,'attack','common','🌸','BLOOM','Deal 4 + 2 per Seed. Consume Seeds.',{dmg:4,bloomDmg:2},{dmg:6,bloomDmg:3},'Deal 6 + 3 per Seed. Consume Seeds.'),
  C('sunbeam','Sunbeam',1,'attack','common','☀️','SUNLIGHT','Deal 7. If it kills, gain 1 Energy.',{dmg:7,killEnergy:1},{dmg:10,killEnergy:1},'Deal 10. If it kills, gain 1 Energy.'),
  C('compostbomb','Compost Bomb',1,'attack','common','💣','COMPOST','Deal 6 + 3 per card Exhausted this combat.',{dmg:6,compostDmg:3},{dmg:8,compostDmg:4},'Deal 8 + 4 per Exhausted card.'),
  C('weedpull','Weed Pull',0,'attack','common','🌾','—','Deal 4 damage. Exhaust.',{dmg:4,exhaustSelf:true},{dmg:7,exhaustSelf:true},'Deal 7 damage. Exhaust.'),
  // ---- common skills ----
  C('trellis','Trellis Wall',1,'skill','common','🧱','—','Gain 8 Block.',{block:8},{block:11},'Gain 11 Block.',false),
  C('pollen','Pollen Drift',1,'skill','common','✨','POLLEN','Draw 2 cards.',{draw:2},{draw:3},'Draw 3 cards.',false),
  C('sunpatch','Sun Patch',0,'skill','common','🌞','SUNLIGHT','Gain 1 Energy. Exhaust.',{energy:1,exhaustSelf:true},{energy:2,exhaustSelf:true},'Gain 2 Energy. Exhaust.',false),
  C('seedbag','Seed Bag',1,'skill','common','🫘','SEED','Plant 3 Seeds. Draw 1.',{seeds:3,draw:1},{seeds:4,draw:1},'Plant 4 Seeds. Draw 1.',false),
  C('bramble','Bramble Coat',1,'skill','common','🦔','THORN','Gain 3 Thorns and 4 Block.',{thorn:3,block:4},{thorn:5,block:6},'Gain 5 Thorns and 6 Block.',false),
  C('mist','Mist Veil',1,'skill','common','🌫️','WEAK','Apply 2 Weak to ALL enemies.',{weak:2,aoe:true},{weak:3,aoe:true},'Apply 3 Weak to ALL.',false),
  C('fertilize','Fertilize',1,'skill','common','🧪','VULNERABLE','Apply 2 Vulnerable. Plant 1 Seed.',{vuln:2,seeds:1},{vuln:3,seeds:2},'Apply 3 Vulnerable. Plant 2 Seeds.',true),
  C('compost','Compost Heap',0,'skill','common','🍂','COMPOST','Exhaust a random card in hand. Gain 1 Energy.',{compostEnergy:1},{compostEnergy:1,draw:1},'Exhaust a random card. Gain 1 Energy, draw 1.',false),
  C('repotting','Repotting',1,'skill','common','🪴','—','Gain 6 Block. Heal 3.',{block:6,heal:3},{block:9,heal:5},'Gain 9 Block. Heal 5.',false),
  // ---- uncommon ----
  C('hedge','Hedge Trimmer',2,'attack','uncommon','🌳','—','Deal 9 damage to ALL enemies.',{dmg:9,aoe:true},{dmg:13,aoe:true},'Deal 13 to ALL enemies.'),
  C('bloomburst','Bloom Burst',2,'attack','uncommon','🌺','BLOOM','Deal 6 + 3 per Seed to ALL. Consume Seeds.',{dmg:6,bloomDmg:3,aoe:true},{dmg:9,bloomDmg:4,aoe:true},'Deal 9 + 4 per Seed to ALL. Consume.'),
  C('glassshard','Glass Shards',1,'attack','uncommon','💎','—','Deal 3 damage 3 times.',{dmg:3,hits:3},{dmg:4,hits:3},'Deal 4 damage 3 times.'),
  C('venus','Venus Snap',2,'attack','uncommon','🪤','POISON','Deal 10. Apply 5 Poison.',{dmg:10,poison:5},{dmg:14,poison:7},'Deal 14. Apply 7 Poison.'),
  C('solarflare','Solar Flare',2,'attack','uncommon','🔆','SUNLIGHT','Deal 12. Gain 1 Energy.',{dmg:12,energy:1},{dmg:16,energy:1},'Deal 16. Gain 1 Energy.'),
  C('photosyn','Photosynthesis',1,'power','uncommon','🍃','SUNLIGHT','At turn start, gain 1 Energy. (Power)',{power:'sun'},{power:'sun',energy:1},'Gain 1 Energy now and each turn. (Power)',false),
  C('thorncrown','Thorn Crown',1,'power','uncommon','👑','THORN','Gain 2 Thorns. Thorns never decay. (Power)',{power:'thornkeep',thorn:2},{power:'thornkeep',thorn:4},'Gain 4 Thorns, never decay. (Power)',false),
  C('seedvault','Seed Vault',1,'power','uncommon','🏦','SEED','Plant 1 Seed at each turn start. (Power)',{power:'seedling'},{power:'seedling',seeds:2},'Plant 2 Seeds now, 1 each turn. (Power)',false),
  C('pollensurge','Pollen Surge',1,'skill','uncommon','🐝','POLLEN','Draw 1 + 1 per 2 Seeds.',{draw:1,pollenDraw:true},{draw:2,pollenDraw:true},'Draw 2 + 1 per 2 Seeds.',false),
  C('dewshield','Dew Shield',2,'skill','uncommon','🫧','—','Gain 14 Block.',{block:14},{block:19},'Gain 19 Block.',false),
  C('graft','Grafting',1,'skill','uncommon','🔬','—','Gain 2 Strength.',{str:2},{str:3},'Gain 3 Strength.',false),
  C('bloomheal','Bloom Feast',1,'skill','uncommon','🌷','BLOOM','Heal 3 + 2 per Seed. Consume Seeds.',{heal:3,bloomHeal:2},{heal:5,bloomHeal:3},'Heal 5 + 3 per Seed. Consume.',false),
  C('mulch','Mulch Armor',1,'skill','uncommon','🪵','COMPOST','Gain 5 Block + 2 per Exhausted card.',{block:5,compostBlock:2},{block:7,compostBlock:3},'Gain 7 Block + 3 per Exhausted.',false),
  C('sporecloud','Spore Cloud',1,'skill','uncommon','🍄','POISON','Apply 4 Poison to ALL enemies.',{poison:4,aoe:true},{poison:6,aoe:true},'Apply 6 Poison to ALL.',false),
  // ---- rare ----
  C('worldtree','World-Tree Slam',3,'attack','rare','🌲','BLOOM','Deal 20 + 4 per Seed. Consume Seeds.',{dmg:20,bloomDmg:4},{dmg:26,bloomDmg:5},'Deal 26 + 5 per Seed. Consume.'),
  C('eclipse','Glass Eclipse',3,'attack','rare','🌑','—','Deal 16 to ALL. Apply 2 Weak + 2 Vulnerable to ALL.',{dmg:16,aoe:true,weak:2,vuln:2},{dmg:21,aoe:true,weak:3,vuln:3},'Deal 21 to ALL. 3 Weak + 3 Vuln to ALL.'),
  C('eternal','Eternal Spring',2,'power','rare','♾️','BLOOM','Seeds are not consumed by Bloom. Heal 2/turn. (Power)',{power:'spring'},{power:'spring',heal:6},'Heal 6. Seeds not consumed, heal 2/turn.',false),
  C('sunforge','Sunforge',2,'power','rare','⚒️','SUNLIGHT','Gain 1 Strength at each turn start. (Power)',{power:'forge'},{power:'forge',str:2},'Gain 2 Strength, +1 each turn. (Power)',false),
  C('harvest','Grand Harvest',2,'skill','rare','🧺','BLOOM','Gain 2 Energy and draw 3. Needs 3+ Seeds (consumes 3).',{energy:2,draw:3,needSeeds:3},{energy:3,draw:4,needSeeds:3},'Gain 3 Energy, draw 4. Consumes 3 Seeds.',false),
  C('prism','Prism Greenhouse',2,'skill','rare','🔮','—','Gain 10 Block. Draw 2. Plant 2 Seeds.',{block:10,draw:2,seeds:2},{block:14,draw:3,seeds:3},'Gain 14 Block. Draw 3. Plant 3 Seeds.',false),
  C('thornstorm','Thornstorm',2,'attack','rare','🌪️','THORN','Deal damage equal to your Thorns ×2 to ALL. Gain 3 Thorns.',{thornDmg:2,aoe:true,thorn:3},{thornDmg:3,aoe:true,thorn:4},'Deal Thorns ×3 to ALL. Gain 4 Thorns.'),
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export function starterDeck() {
  return ['snip','snip','snip','snip','glass','glass','glass','glass','sow','water']
    .map(id => ({ id, up: false }));
}
export function rewardPool(rng, n = 3) {
  const pool = CARDS.filter(c => c.rarity !== 'starter');
  const out = [];
  while (out.length < n) {
    const roll = rng.next();
    const rarity = roll < 0.08 ? 'rare' : roll < 0.42 ? 'uncommon' : 'common';
    const c = rng.pick(pool.filter(x => x.rarity === rarity));
    if (!out.some(o => o.id === c.id)) out.push({ id: c.id, up: false });
  }
  return out;
}
export const RELICS = [
  { id:'brasskey', name:'Brass Winding Key', art:'🗝️', text:'Start each combat with 1 extra Energy.' },
  { id:'dewstone', name:'Dewstone', art:'💧', text:'Heal 4 HP after each battle.' },
  { id:'seedpouch', name:'Seed Pouch', art:'👝', text:'Start each combat with 3 Seeds planted.' },
  { id:'thornring', name:'Thorn Ring', art:'💍', text:'Start each combat with 3 Thorns.' },
  { id:'sundial', name:'Pocket Sundial', art:'🧭', text:'Draw 1 extra card on turn 1.' },
  { id:'goldtrowel', name:'Golden Trowel', art:'🥄', text:'Gain 25% more gold from battles.' },
  { id:'glassheart', name:'Glass Heart', art:'🫀', text:'+12 Max HP. Heal 12 now.' },
  { id:'beehive', name:'Pocket Beehive', art:'🐝', text:'Pollen: draw 1 extra card every turn.' },
  { id:'ironpot', name:'Iron Flowerpot', art:'⚱️', text:'Start each combat with 8 Block.' },
  { id:'prismseed', name:'Prism Seed', art:'🌈', text:'Bloom cards deal +1 damage per Seed.' },
];
export const POTIONS = [
  { id:'sun', name:'Sunlight Draught', art:'🧪', text:'Gain 2 Energy.' },
  { id:'heal', name:'Nectar Flask', art:'🍯', text:'Heal 12 HP.' },
  { id:'thorn', name:'Thorn Tonic', art:'🌵', text:'Gain 6 Thorns.' },
  { id:'draw', name:'Pollen Phial', art:'⚗️', text:'Draw 3 cards.' },
];
