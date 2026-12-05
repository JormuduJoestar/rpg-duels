const {
  Warrior,
  Archer,
  Mage,
  Dwarf,
  Crossbowman,
  Demiurge
} = require('./players');
const { play } = require('./battle');

const players = [
  new Warrior(0, 'Мирон'),
  new Archer(3, 'Кирилл'),
  new Mage(5, 'Агафья'),
  new Dwarf(8, 'Федот'),
  new Crossbowman(10, 'Арсен'),
  new Demiurge(12, 'Лада')
];

console.log('Участники поединка');
for (const player of players) {
  console.log(player.description + ' ' + player.name + ', позиция ' + player.position);
}

console.log();
play(players, 1000);
