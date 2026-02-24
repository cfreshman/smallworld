const races = [{
  id: 'amazons',
  name: 'Amazons',
  tokens: 6,
  text: 'Four of your Amazon tokens may only be used for conquest, not for defense, as indicated by the +4 on the banner itself. So you start your initial turn with 10 Amazon tokens (plus any additional ones that may be granted to you by the Special Power associated with the Amazons, depending on your combo). At the end of each of your Troop Redeployments, remove four tokens from the map, making sure to leave at least one Amazon token in each of your Regions if possible, and only take these four tokens back in hand to redeploy on the map once you Ready your Troops at the start of your next turn.',
}, {
  id: 'dwarves',
  name: 'Dwarves',
  tokens: 3,
  text: 'Each Mine Region your Dwarves occupy is worth 1 bonus Victory coin, at the end of your turn. This power is kept even when the Dwarves are In Decline.',
}, {
  id: 'elves',
  name: 'Elves',
  tokens: 6,
  text: 'When the enemy conquers one of your Regions, keep all your Elf tokens in hand for redeployment at the end of the current player\'s turn, rather than discarding 1 Elf token back into the storage tray.',
}, {
  id: 'ghouls',
  name: 'Ghouls',
  tokens: 5,
  text: 'Your Ghoul tokens all stay on the map when going into Decline, instead of the usual 1 token per Region. In addition, unlike other Races, once In Decline, your Ghouls can continue to conquer new Regions in the following turns, playing exactly as if they were still Active tokens. However these conquests must be done at the start of your turn, before any conquest by your Active race. You may even attack your own currently Active race with your In Decline Ghouls, if you wish.',
}, {
  id: 'giants',
  name: 'Giants',
  tokens: 6,
  text: 'Your Giants may conquer any Region adjacent to a Mountain Region they occupy at a cost of 1 less Giant token than normal. A minimum of 1 Giant token is still required.',
}, {
  id: 'halfings',
  name: 'Halfings',
  tokens: 6,
  text: 'Your Halfling tokens may enter the map through any Region of the map, not just border ones. Place a Hole-in-the-Ground in each of the first 2 Regions you conquer, to make them immune to enemy conquests as well as racial and special powers. You remove your Holes-in-the-Ground (and lose the protection they confer in these Regions) when your Halflings go into Decline, or if you choose to abandon a Region containing a Hole-in-the-Ground.',
}, {
  id: 'humans',
  name: 'Humans',
  tokens: 5,
  text: 'Each Farmland Region your Humans occupy is worth 1 bonus Victory coin, at the end of your turn.',
}, {
  id: 'orcs',
  name: 'Orcs',
  tokens: 5,
  text: 'Each not empty Region your Orcs conquered this turn is worth 1 bonus Victory coin, at the end of your turn.',
}, {
  id: 'ratmen',
  name: 'Ratmen',
  tokens: 8,
  text: 'No Race benefit; their sheer number of tokens is enough!',
}, {
  id: 'skeletons',
  name: 'Skeletons',
  tokens: 6,
  text: 'During your Troop Redeployment, take 1 new Skeleton token from the storage tray for every 2 non-empty Regions you conquered this turn, and add it to the troops you redeploy at the end of your turn. If there are no more tokens in the storage tray, you do not receive any additional tokens.',
}, {
  id: 'sorcerers',
  name: 'Sorcerers',
  tokens: 5,
  text: 'Once per turn per opponent, your Sorcerers can conquer a Region by substituting one of your opponent\'s Active tokens with one of your own taken from the storage tray. If there are no more tokens in the storage tray, then you cannot conquer a new Region in this way. The token your Sorcerers replaces must be the only race token in its Region (A single Troll token with its Troll\'s Lair is considered alone for this purpose; likewise for a Race token in a Fortress or on a Mountain, these markers provide no protection to a lone Race token) and that Region must be adjacent to one of your Sorcerers. Place the substituted opponent\'s Race token back into the storage tray. If an Elf is converted by a Sorcerer, the Elf does lose his token.',
}, {
  id: 'tritons',
  name: 'Tritons',
  tokens: 6,
  text: 'Your Tritons may conquer all Coastal Regions (those bordering a Sea or Lake) at a cost of 1 less Triton token than normal. A minimum of 1 Triton token is still required.',
}, {
  id: 'trolls',
  name: 'Trolls',
  tokens: 5,
  text: 'Place a Troll\'s Lair in each Region your Trolls occupy. The Troll\'s Lair augments your region\'s defense by 1 (just as if you had an additional Troll token stationed there), and stays in the Region even after your Trolls go into Decline. Remove the Troll\'s Lair if you abandon the Region or when an enemy conquers it.',
}, {
  id: 'wizards',
  name: 'Wizards',
  tokens: 5,
  text: 'Each Magic Region your Wizards occupy is worth 1 bonus Victory coin, at the end of your turn.',
}]

const noPower = {
  id: 'none',
  name: '',
  tokens: 0,
  text: 'This tribe is in decline and has no special power.'
}
const powers = [{
  id: 'alchemist',
  name: 'Alchemist',
  tokens: 4,
  text: 'Collect 2 bonus Victory coins at the end of each turn your race hasn\'t yet gone into Decline.',
}, {
  id: 'beserk',
  name: 'Berserk',
  tokens: 4,
  text: 'You may use the Reinforcement die before each of your conquests, rather than just the last one of your turn. Roll the die first; select the Region you wish to conquer; then place the required number of Race tokens (minus the die results) there. If you do not have enough tokens left, this is your final conquest attempt for the turn. As usual, a minimum of 1 token is still required to attempt the conquest.',
}, {
  id: 'bivouacking',
  name: 'Bivouacking',
  tokens: 5,
  text: 'Deploy the 5 Encampment tokens in any of your Region(s), during your Troop Redeployment phase. Each Encampment counts as 1 Race token toward the defense of the Region in which it is placed (thereby protecting a single Race token with an Encampment from the Sorcerer\'s Racial Power). Multiple Encampments may be placed in the same Region to obtain a higher defense bonus. Each turn you may break camp and settle in any new Region you occupy. Encampments are never lost during an attack on the Region they are in: they are redeployed at the end of the current player\'s turn. When the Race they were associated with goes into Decline, they disappear.',
}, {
  id: 'commando',
  name: 'Commando',
  tokens: 4,
  text: 'You may conquer any Region with 1 less Race token than normal. A minimum of 1 token is still required.',
}, {
  id: 'diplomat',
  name: 'Diplomat',
  tokens: 5,
  text: 'At the end of your turn, you may select one opponent whose Active race you did not attack this turn as your ally. You are now at peace with him and he cannot attack your active race until your next turn. You may change allies each turn, or stay at peace with the same opponent. Tokens In Decline are not impacted (so Ghouls In Decline are immune to this power and may still attack you).',
}, {
  id: 'dragonmaster',
  name: 'Dragonmaster',
  tokens: 5,
  text: 'Once per turn, you may conquer a Region using a single Race token, regardless of the number of enemy tokens defending it. Once conquered, place your Dragon there. The Region is now immune to enemy conquests as well as to their racial and special powers until your Dragon moves. During each new turn, you may move your Dragon to a different Region you wish to conquer. Your Dragon disappears when you go into Decline; remove it from the board and place it back in the storage tray at that time.',
}, {
  id: 'flying',
  name: 'Flying',
  tokens: 5,
  text: 'You may conquer any Region of the map except Seas and Lakes. These Regions do not need to be adjacent or contiguous to ones you already occupy.',
}, {
  id: 'forest',
  name: 'Forest',
  tokens: 4,
  text: 'Collect 1 bonus Victory coin for each Forest Region you occupy at turn\'s end.',
}, {
  id: 'fortified',
  name: 'Fortified',
  tokens: 3,
  text: 'Once per turn, as long as your Fortified Race is active, you may place 1 Fortress in a Region you occupy. The Fortress is worth 1 bonus Victory coin at turn\'s end, unless you are In Decline. The Fortress also augments your Region\'s defense by 1 (just as if you had an additional Race token stationed there), even if you are In Decline. Remove the Fortress if you abandon the Region or when an enemy conquers it. There can only ever be a maximum of 1 Fortress per Region, and a maximum of 6 Fortresses on the map.',
}, {
  id: 'heroic',
  name: 'Heroic',
  tokens: 5,
  text: 'At the end of your turn, place each of your 2 Heroes in 2 different Regions you occupy. These 2 Regions are immune to enemy conquests as well as to their racial and special powers until your Heroes move. Your Heroes disappear when you go into Decline.',
}, {
  id: 'hill',
  name: 'Hill',
  tokens: 4,
  text: 'Collect 1 bonus Victory coin for each Hill Region you occupy at turn\'s end.',
}, {
  id: 'merchant',
  name: 'Merchant',
  tokens: 2,
  text: 'Collect 1 bonus Victory coin for each Region you occupy at turn\'s end.',
}, {
  id: 'mounted',
  name: 'Mounted',
  tokens: 5,
  text: 'You may conquer any Hill or Farmland Region with 1 less Race token than normal. A minimum of 1 token is still required.',
}, {
  id: 'pillaging',
  name: 'Pillaging',
  tokens: 5,
  text: 'Each non-empty Region you conquer this turn is worth 1 bonus Victory coin at turn\'s end.',
}, {
  id: 'seafaring',
  name: 'Seafaring',
  tokens: 5,
  text: 'As long as your Seafaring race is active, you may conquer the Seas and the Lake, considering them as 3 empty Regions. You keep these Regions even once you go into Decline, and continue scoring for them for as long as you have tokens there. Only Seafaring races may occupy the Seas and the Lake.',
}, {
  id: 'spirit',
  name: 'Spirit',
  tokens: 5,
  text: 'When the Race tokens associated with your Spirit Special Power go into Decline, they never count toward the limit stated in Entering In Decline regarding having a single In Decline race on the map at any given time. You may thus end up with two different races In Decline on the map at the same time and score for them both. If a third race you control goes into Decline, your Spirits remain on the board, although the other race already In Decline disappears, as normal. In other words, your In Decline Spirits never leave the map (except when taking losses from opponents\' conquests), though other races sent In Decline may go away when a new race goes into decline.',
}, {
  id: 'stout',
  name: 'Stout',
  tokens: 4,
  text: 'You may go In Decline at the end of a regular turn of conquests, after scoring, instead of spending an entire turn going into Decline.',
}, {
  id: 'swamp',
  name: 'Swamp',
  tokens: 4,
  text: 'Collect 1 bonus Victory coin for each Swamp Region you occupy at turn\'s end.',
}, {
  id: 'underworld',
  name: 'Underworld',
  tokens: 5,
  text: 'You may conquer any Region with a Cavern with 1 less Race token than normal. A minimum of 1 token is still required. All Regions with a Cavern are also considered adjacent to each other for your conquest purposes.',
}, {
  id: 'wealthy',
  name: 'Wealthy',
  tokens: 4,
  text: 'Collect 7 bonus Victory coins at the end of each turn your race hasn\'t yet gone into Decline.',
}]

export { races, powers, noPower }