/* ============ changelog.js — what changed in the game, for players ============
 * Newest first. Every game change or fix gets an entry, in English, with `at` = the UTC time from
 * `date -u +%Y-%m-%dT%H:%MZ`. Server, database and cost changes don't go here.
 */
G.CHANGELOG = [
  { d: '2026-12-06', at: '2026-12-06T14:55Z', title: 'The base game', new: [
    'A world map main menu for the first region, Verdant Woods, with one playable level (Training Grounds) and the rest marked as coming soon.',
    'You play as a trainer who runs around the map: stand on a stone spot to build a tower there, upgrade it to evolve it, and pick one of two final branches.',
    'Twelve tower Pokémon in six roles (Blocker, Splash, Single target, Special, Support, Economy). You start with six and bring five into each level.',
    'Wild Pokémon can turn up in waves: weaken them with your towers, then run over and throw a ball to add them to your collection.',
    'Enemies use Pokémon types, Defence and Sp. Def, and some fly, hide, evolve partway (Magikarp!), split apart or knock trainers down. A Snorlax guards the final wave.',
    'Three difficulties, stars, trainer levels, skills and specialties, a trainer you can customise, research with stars, a ball shop, a Field Guide, and tower levels raised with Candy.'
  ] },
  { d: '2026-12-06', at: '2026-12-06T11:28Z', title: 'The project begins', new: [
    'A title screen, and a button back to the game hub. You stay signed in with the same account as Megamon.'
  ] }
];
