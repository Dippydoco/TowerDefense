/* ============ trainer.js — trainer skills, specialties, balls, research and looks ============ */
G.TrainerData = (() => {
  /**
   * Skills: used where the trainer stands (so you run to where it's needed). cd = cooldown in seconds.
   * unlock = trainer level needed.
   */
  const SKILLS = {
    potion:  { name: 'Potion',   cd: 20, unlock: 1, desc: 'Heals blockers around you and brings knocked-out ones back.' },
    repel:   { name: 'Repel',    cd: 26, unlock: 1, desc: 'Pushes nearby enemies back along the path.' },
    xattack: { name: 'X Attack', cd: 30, unlock: 3, desc: 'Towers near you attack twice as fast for 6 seconds.' },
    lure:    { name: 'Lure',     cd: 24, unlock: 5, desc: 'Enemies near you slow to a crawl for 4 seconds.' }
  };

  /** Specialty: towers of this type get +10% damage while near you. unlock = trainer level. */
  const SPECIALTIES = {
    fire:     { unlock: 1 }, water: { unlock: 1 }, grass: { unlock: 1 },
    electric: { unlock: 4 }, rock:  { unlock: 6 }, psychic: { unlock: 8 }, ghost: { unlock: 10 }, flying: { unlock: 12 }
  };

  /** Balls: catch chance multiplier and price in Berries. */
  const BALLS = {
    poke:  { name: 'Poké Ball',  k: 1,   price: 20,  colour: '#e8463a' },
    great: { name: 'Great Ball', k: 1.5, price: 50,  colour: '#3a7be8' },
    ultra: { name: 'Ultra Ball', k: 2.2, price: 110, colour: '#2b2b2b' }
  };

  /** Catch chance before the ball: by how rare it is. Asleep or stunned doubles it. */
  const CATCH_BASE = 0.45;

  /** Research: one branch per role (+ the trainer), 5 nodes each; costs stars. */
  const RESEARCH = {
    blocker: { name: 'Blockers',      nodes: ['+15% blocker health', '-2 s respawn', '+15% blocker damage', '+1 blocker on tier 3+', '+25% blocker health'] },
    splash:  { name: 'Splash',        nodes: ['+8% blast size', '+10% splash damage', '-8% build cost', '+10% splash damage', 'Blasts slow enemies a little'] },
    single:  { name: 'Single target', nodes: ['+8% range', '+10% attack speed', '-8% build cost', '+15% damage to flyers', '+10% critical hit chance'] },
    special: { name: 'Special',       nodes: ['+8% range', '+10% special damage', '-8% build cost', '+10% special damage', 'All special towers detect hidden enemies'] },
    support: { name: 'Support',       nodes: ['+0.4 s slows', '+8% range', '-8% build cost', 'Slows are 10% stronger', 'Status chances +5%'] },
    trainer: { name: 'Trainer',       nodes: ['+10% run speed', '+1 ball in your bag', '-10% skill cooldowns', '+25 starting gold', 'Aura +5%'] }
  };
  const RESEARCH_COST = [1, 1, 2, 2, 3];

  /** Looks: the trainer's parts come from the trainer kit (js/data/trainer-kit.js, js/game/trainer-art.js).
   *  These were the drawn stand-in's options, kept only so old code referring to them doesn't break. */
  const LOOKS = {
    skin:   ['#f7d7b5', '#e8b98c', '#c68a5c', '#8d5a3b'],
    hair:   { styles: ['Short', 'Spiky', 'Long', 'Bob'], colours: ['#3a2a1f', '#6b4423', '#e0b050', '#c0392b', '#2c3e8f', '#e8e8f0', '#7a3fa0', '#3aa06b'] },
    top:    { styles: ['Tee', 'Jacket', 'Hoodie'], colours: ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#ecf0f1', '#34495e', '#e67e22'] },
    bottom: { styles: ['Trousers', 'Shorts', 'Skirt'], colours: ['#2c3e50', '#34495e', '#7f8c8d', '#1abc9c', '#8e44ad', '#c0392b', '#d35400', '#ecf0f1'] },
    hat:    { styles: ['None', 'Cap', 'Beanie', 'Sun hat'], colours: ['#e74c3c', '#ecf0f1', '#2c3e50', '#f1c40f', '#3498db', '#2ecc71'] },
    bag:    { colours: ['#c0392b', '#2980b9', '#27ae60', '#f39c12', '#8e44ad', '#2c3e50'] }
  };
  const DEFAULT_LOOK = { skin: 0, hair: 0, hairC: 0, top: 0, topC: 0, bottom: 0, bottomC: 0, hat: 1, hatC: 0, bagC: 0 };

  /** Trainer XP needed to go from level L to L+1. */
  const xpFor = L => 100 + (L - 1) * 40;
  const MAX_LEVEL = 50;

  return { SKILLS, SPECIALTIES, BALLS, CATCH_BASE, RESEARCH, RESEARCH_COST, LOOKS, DEFAULT_LOOK, xpFor, MAX_LEVEL };
})();
