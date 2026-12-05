const {
  Weapon,
  Arm,
  Bow,
  Sword,
  Knife,
  Staff,
  LongBow,
  Axe,
  StormStaff
} = require('./weapons');

const {
  Player,
  Warrior,
  Archer,
  Mage,
  Dwarf,
  Crossbowman,
  Demiurge
} = require('./players');

const { play } = require('./battle');

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('Оружие', () => {
  test.each`
    WeaponType    | Parent   | name             | attack | durability  | range
    ${Arm}        | ${Weapon} | ${'Рука'}        | ${1}  | ${Infinity} | ${1}
    ${Bow}        | ${Weapon} | ${'Лук'}         | ${10} | ${200}      | ${3}
    ${Sword}      | ${Weapon} | ${'Меч'}         | ${25} | ${500}      | ${1}
    ${Knife}      | ${Weapon} | ${'Нож'}         | ${5}  | ${300}      | ${1}
    ${Staff}      | ${Weapon} | ${'Посох'}       | ${8}  | ${300}      | ${2}
    ${LongBow}    | ${Bow}    | ${'Длинный лук'} | ${15} | ${200}      | ${4}
    ${Axe}        | ${Sword}  | ${'Секира'}      | ${27} | ${800}      | ${1}
    ${StormStaff} | ${Staff}  | ${'Посох Бури'}  | ${10} | ${300}      | ${3}
  `('$name имеет параметры и наследование по таблице', (row) => {
    const { WeaponType, Parent, ...stats } = row;
    const weapon = new WeaponType();

    expect(WeaponType.prototype).toBeInstanceOf(Parent);
    expect(weapon).toMatchObject(stats);
    expect(weapon.initDurability).toBe(stats.durability);
  });

  test('пользовательское оружие хранит исходную прочность', () => {
    const weapon = new Weapon('Старый меч', 20, 10, 1);
    weapon.takeDamage(5);

    expect(weapon).toMatchObject({
      name: 'Старый меч',
      attack: 20,
      durability: 5,
      initDurability: 10,
      range: 1
    });
  });

  test('урон меняется ниже 30% прочности, сломанный лук даёт 0', () => {
    const bow = new Bow();
    bow.takeDamage(140);
    expect(bow.durability).toBe(60);
    expect(bow.getDamage()).toBe(10);

    bow.takeDamage(1);
    expect(bow.getDamage()).toBe(5);
    expect(bow.isBroken()).toBe(false);

    bow.takeDamage(100);
    expect(bow.durability).toBe(0);
    expect(bow.getDamage()).toBe(0);
    expect(bow.isBroken()).toBe(true);
  });

  test('порог секиры считается от её собственной исходной прочности', () => {
    const axe = new Axe();
    axe.takeDamage(560);
    expect(axe.getDamage()).toBe(27);

    axe.takeDamage(1);
    expect(axe.getDamage()).toBe(13.5);
  });

  test('рука сохраняет прочность и силу удара', () => {
    const arm = new Arm();
    arm.takeDamage(1000);
    expect(arm.durability).toBe(Infinity);
    expect(arm.getDamage()).toBe(1);
    expect(arm.isBroken()).toBe(false);
  });
});

describe('Персонажи', () => {
  test('базовый игрок хранит имя, позицию и начальные характеристики', () => {
    const player = new Player(-2, 'Игрок');

    expect(player).toMatchObject({
      life: 100,
      magic: 20,
      speed: 1,
      attack: 10,
      agility: 5,
      luck: 10,
      description: 'Игрок'
    });

    expect(player.name).toBe('Игрок');
    expect(player.position).toBe(-2);
    expect(player.weapon).toBeInstanceOf(Arm);
  });

  test.each`
    Fighter        | Parent     | WeaponType    | life   | magic  | speed | attack | agility | luck  | description
    ${Warrior}     | ${Player}  | ${Sword}      | ${120} | ${20}  | ${2}  | ${10}  | ${5}    | ${10} | ${'Воин'}
    ${Archer}      | ${Player}  | ${Bow}        | ${80}  | ${35}  | ${1}  | ${5}   | ${10}   | ${10} | ${'Лучник'}
    ${Mage}        | ${Player}  | ${Staff}      | ${70}  | ${100} | ${1}  | ${5}   | ${8}    | ${10} | ${'Маг'}
    ${Dwarf}       | ${Warrior} | ${Axe}        | ${130} | ${20}  | ${2}  | ${15}  | ${5}    | ${20} | ${'Гном'}
    ${Crossbowman} | ${Archer}  | ${LongBow}    | ${85}  | ${35}  | ${1}  | ${8}   | ${20}   | ${15} | ${'Арбалетчик'}
    ${Demiurge}    | ${Mage}    | ${StormStaff} | ${80}  | ${120} | ${1}  | ${6}   | ${8}    | ${12} | ${'Демиург'}
  `('$description получает характеристики и оружие по таблице', (row) => {
    const { Fighter, Parent, WeaponType, ...stats } = row;
    const player = new Fighter(-3, 'Герой');

    expect(Fighter.prototype).toBeInstanceOf(Parent);
    expect(player).toMatchObject(stats);
    expect(player.weapon).toBeInstanceOf(WeaponType);
    expect(player.position).toBe(-3);
    expect(player.name).toBe('Герой');
  });

  test('удача включает случайную часть и характеристику игрока', () => {
    const player = new Player(0, 'Герой');
    const random = jest.spyOn(Math, 'random');
    random.mockReturnValueOnce(0).mockReturnValueOnce(0.975);

    expect(player.getLuck()).toBe(0.1);
    expect(player.getLuck()).toBeCloseTo(1.075);
  });

  test('базовая сила удара падает с расстоянием и ограничена дальностью', () => {
    const player = new Player(0, 'Герой');
    player.weapon = new Staff();
    jest.spyOn(player, 'getLuck').mockReturnValue(0.5);

    expect(player.getDamage(1)).toBe(9);
    expect(player.getDamage(2)).toBe(4.5);
    expect(player.getDamage(3)).toBe(0);
  });

  test('здоровье при получении урона не падает ниже нуля', () => {
    const player = new Player(0, 'Герой');
    player.takeDamage(35);
    expect(player.life).toBe(65);
    expect(player.isDead()).toBe(false);

    player.takeDamage(100);
    expect(player.life).toBe(0);
    expect(player.isDead()).toBe(true);
  });

  test('урон лучника растёт до предельной дальности его оружия', () => {
    const archer = new Archer(0, 'Лучник');
    jest.spyOn(archer, 'getLuck').mockReturnValue(0.6);

    expect(archer.getDamage(1)).toBeCloseTo(3);
    expect(archer.getDamage(3)).toBeCloseTo(9);
    expect(archer.getDamage(4)).toBe(0);
  });

  test('лучник и арбалетчик рассчитывают дальность по текущему оружию', () => {
    const crossbowman = new Crossbowman(0, 'Арбалетчик');
    jest.spyOn(crossbowman, 'getLuck').mockReturnValue(0.5);

    expect(crossbowman.getDamage(4)).toBeCloseTo(11.5);
    crossbowman.weapon = new Knife();
    expect(crossbowman.getDamage(1)).toBeCloseTo(6.5);
    expect(crossbowman.getDamage(2)).toBe(0);
  });

  test('воин тратит ману только ниже половины жизни и при удаче выше 0.8', () => {
    const warrior = new Warrior(0, 'Воин');
    const roll = jest.spyOn(warrior, 'getLuck').mockReturnValue(0.9);
    warrior.life = 60;
    warrior.takeDamage(5);
    expect(warrior.life).toBe(55);
    expect(warrior.magic).toBe(20);

    roll.mockReturnValue(0.8);
    warrior.takeDamage(5);
    expect(warrior.life).toBe(50);
    expect(warrior.magic).toBe(20);

    roll.mockReturnValue(0.9);
    warrior.takeDamage(25);
    expect(warrior.life).toBe(50);
    expect(warrior.magic).toBe(0);

    warrior.takeDamage(5);
    expect(warrior.life).toBe(45);
  });

  test('маг снижает урон вдвое и расходует 12 маны строго выше 50%', () => {
    const mage = new Mage(0, 'Маг');
    mage.magic = 52;
    mage.takeDamage(20);
    expect(mage.life).toBe(60);
    expect(mage.magic).toBe(40);

    mage.magic = 50;
    mage.takeDamage(20);
    expect(mage.life).toBe(40);
    expect(mage.magic).toBe(50);
  });

  test('гном снижает урон каждого шестого удара при удаче выше 0.5', () => {
    const dwarf = new Dwarf(0, 'Гном');
    const roll = jest.spyOn(dwarf, 'getLuck').mockReturnValue(0.6);
    for (let i = 0; i < 5; i++) {
      dwarf.takeDamage(10);
    }

    expect(dwarf.life).toBe(80);
    dwarf.takeDamage(10);
    expect(dwarf.life).toBe(75);

    roll.mockReturnValue(0.5);
    for (let i = 0; i < 6; i++) {
      dwarf.takeDamage(2);
    }
    expect(dwarf.life).toBe(63);
  });

  test('гном защищается маной ниже половины от своих 130 единиц жизни', () => {
    const dwarf = new Dwarf(0, 'Гном');
    dwarf.life = 62;
    jest.spyOn(dwarf, 'getLuck').mockReturnValue(0.9);

    dwarf.takeDamage(7);
    expect(dwarf.life).toBe(62);
    expect(dwarf.magic).toBe(13);
  });

  test('демиург применяет маназависимое усиление только при удаче выше 0.6', () => {
    const demiurge = new Demiurge(0, 'Демиург');
    const roll = jest.spyOn(demiurge, 'getLuck').mockReturnValue(0.6);
    expect(demiurge.getDamage(1)).toBeCloseTo(9.6);

    roll.mockReturnValue(0.75);
    expect(demiurge.getDamage(1)).toBeCloseTo(18);
    expect(demiurge.getDamage(4)).toBe(0);

    demiurge.magic = 0;
    expect(demiurge.getDamage(1)).toBeCloseTo(12);
  });

  test('демиург проверяет половину от собственных 120 единиц маны', () => {
    const demiurge = new Demiurge(0, 'Демиург');
    demiurge.magic = 61;
    demiurge.takeDamage(20);
    expect(demiurge.life).toBe(70);
    expect(demiurge.magic).toBe(49);

    demiurge.magic = 60;
    demiurge.takeDamage(20);
    expect(demiurge.life).toBe(50);
    expect(demiurge.magic).toBe(60);
  });
});

describe('Поединок', () => {
  test('движение учитывает направление и ограничено скоростью', () => {
    const warrior = new Warrior(6, 'Воин');
    warrior.moveLeft(5);
    expect(warrior.position).toBe(4);
    warrior.moveRight(2);
    expect(warrior.position).toBe(6);
    warrior.moveRight(1);
    expect(warrior.position).toBe(7);

    warrior.move(-4);
    expect(warrior.position).toBe(5);
    warrior.move(3);
    expect(warrior.position).toBe(7);
    warrior.move(0);
    expect(warrior.position).toBe(7);
  });

  test('движение к противнику работает в обе стороны и не перескакивает цель', () => {
    const warrior = new Warrior(0, 'Воин');
    const target = new Player(-1, 'Цель');
    warrior.moveToEnemy(target);
    expect(warrior.position).toBe(-1);

    target.position = 2;
    warrior.moveToEnemy(target);
    expect(warrior.position).toBe(1);

    warrior.moveToEnemy(target);
    warrior.moveToEnemy(target);
    expect(warrior.position).toBe(2);
  });

  test('пороги блока и уклонения проверяются строго', () => {
    const warrior = new Warrior(0, 'Воин');
    const roll = jest.spyOn(warrior, 'getLuck');
    roll.mockReturnValue(0.9);
    expect(warrior.isAttackBlocked()).toBe(false);
    roll.mockReturnValue(0.901);
    expect(warrior.isAttackBlocked()).toBe(true);

    roll.mockReturnValue(0.89);
    expect(warrior.dodged()).toBe(false);
    roll.mockReturnValue(0.891);
    expect(warrior.dodged()).toBe(true);
  });

  test('блок предшествует уклонению и переносит урон на оружие', () => {
    const warrior = new Warrior(0, 'Воин');
    jest.spyOn(warrior, 'getLuck').mockReturnValue(1);
    const dodge = jest.spyOn(warrior, 'dodged');

    warrior.takeAttack(15);
    expect(dodge).not.toHaveBeenCalled();
    expect(warrior.weapon.durability).toBe(485);
    expect(warrior.life).toBe(120);
  });

  test('уклонение сохраняет здоровье и оружие, обычное попадание снимает жизнь', () => {
    const warrior = new Warrior(0, 'Воин');
    const roll = jest.spyOn(warrior, 'getLuck').mockReturnValue(0.895);
    warrior.takeAttack(15);
    expect(warrior.weapon.durability).toBe(500);
    expect(warrior.life).toBe(120);

    roll.mockReturnValue(0.5);
    warrior.takeAttack(15);
    expect(warrior.weapon.durability).toBe(500);
    expect(warrior.life).toBe(105);
  });

  test.each([Warrior, Archer, Mage, Dwarf, Crossbowman, Demiurge])(
    '%p меняет каждый сломанный экземпляр на оружие следующего уровня',
    (Fighter) => {
      const fighter = new Fighter(0, 'Герой');
      const firstWeapon = fighter.weapon;
      fighter.checkWeapon();
      expect(fighter.weapon).toBe(firstWeapon);

      firstWeapon.takeDamage(firstWeapon.durability);
      fighter.checkWeapon();
      expect(fighter.weapon).toBeInstanceOf(Knife);

      fighter.weapon.takeDamage(fighter.weapon.durability);
      fighter.checkWeapon();
      expect(fighter.weapon).toBeInstanceOf(Arm);
    }
  );

  test('после поломки при блоке персонаж получает запасное оружие', () => {
    const warrior = new Warrior(0, 'Воин');
    const sword = warrior.weapon;
    sword.takeDamage(499);
    jest.spyOn(warrior, 'getLuck').mockReturnValue(1);

    warrior.takeAttack(15);
    expect(sword.isBroken()).toBe(true);
    expect(warrior.weapon).toBeInstanceOf(Knife);
    expect(warrior.life).toBe(120);
  });

  test('атака вне досягаемости не повреждает оружие и цель', () => {
    const warrior = new Warrior(0, 'Воин');
    const enemy = new Player(2, 'Соперник');
    const receive = jest.spyOn(enemy, 'takeAttack');

    warrior.tryAttack(enemy);
    expect(receive).not.toHaveBeenCalled();
    expect(warrior.weapon.durability).toBe(500);
    expect(enemy.life).toBe(100);
  });

  test('износ до вычисления урона может перевести оружие ниже 30%', () => {
    const archer = new Archer(0, 'Лучник');
    const enemy = new Player(3, 'Соперник');
    archer.weapon.takeDamage(136);
    jest.spyOn(archer, 'getLuck').mockReturnValue(0.5);
    jest.spyOn(enemy, 'getLuck').mockReturnValue(0);

    archer.tryAttack(enemy);
    expect(archer.weapon.durability).toBe(59);
    expect(enemy.life).toBeCloseTo(95);
  });

  test('оружие, сломанное при атаке, заменяется после расчёта текущего удара', () => {
    const archer = new Archer(0, 'Лучник');
    const enemy = new Player(3, 'Соперник');
    archer.weapon.takeDamage(199);
    jest.spyOn(archer, 'getLuck').mockReturnValue(0.5);
    jest.spyOn(enemy, 'getLuck').mockReturnValue(0);

    archer.tryAttack(enemy);
    expect(enemy.life).toBeCloseTo(97.5);
    expect(archer.weapon).toBeInstanceOf(Knife);
  });

  test('перед атакой уже сломанный лук заменяется и дальность меняется', () => {
    const archer = new Archer(0, 'Лучник');
    const enemy = new Player(3, 'Соперник');
    archer.weapon.takeDamage(200);
    const receive = jest.spyOn(enemy, 'takeAttack');

    archer.tryAttack(enemy);
    expect(receive).not.toHaveBeenCalled();
    expect(archer.weapon).toBeInstanceOf(Knife);
    expect(archer.weapon.durability).toBe(300);
  });

  test('совпадение позиций даёт одно попадание с удвоением и толчок вправо', () => {
    const warrior = new Warrior(0, 'Воин');
    const enemy = new Player(0, 'Соперник');
    jest.spyOn(warrior, 'getLuck').mockReturnValue(0.5);
    jest.spyOn(enemy, 'getLuck').mockReturnValue(0);
    const receive = jest.spyOn(enemy, 'takeAttack');

    warrior.tryAttack(enemy);
    expect(enemy.position).toBe(1);
    expect(receive).toHaveBeenCalledTimes(1);
    expect(receive).toHaveBeenCalledWith(35);
    expect(enemy.life).toBe(65);
    expect(warrior.weapon.durability).toBe(495);
  });

  test('цель с наименьшим здоровьем выбирается среди живых соперников', () => {
    const player = new Player(0, 'Герой');
    player.life = 1;
    const dead = new Player(1, 'Выбывший');
    dead.takeDamage(100);
    const stronger = new Player(2, 'Крепкий');
    const weaker = new Player(8, 'Ослабленный');
    const equal = new Player(4, 'Ослабленный второй');

    weaker.life = 25;
    equal.life = 25;
    const players = [
      player,
      dead,
      stronger,
      weaker,
      equal
    ];

    expect(player.chooseEnemy(players)).toBe(weaker);
    expect(player.chooseEnemy([player, dead])).toBeNull();
  });

  test('ход сначала выбирает цель, затем приближается и атакует', () => {
    const warrior = new Warrior(0, 'Воин');
    const weakest = new Player(3, 'Соперник');
    weakest.life = 50;
    const closer = new Player(1, 'Ближний');
    jest.spyOn(warrior, 'getLuck').mockReturnValue(0.5);
    jest.spyOn(weakest, 'getLuck').mockReturnValue(0);

    warrior.turn([
      warrior,
      closer,
      weakest
    ]);

    expect(warrior.position).toBe(2);
    expect(weakest.life).toBe(32.5);
    expect(closer.life).toBe(100);
  });

  test('ход без соперников не расходует оружие', () => {
    const warrior = new Warrior(0, 'Воин');
    warrior.turn([warrior]);

    expect(warrior.position).toBe(0);
    expect(warrior.weapon.durability).toBe(500);
  });
});

describe('Итог битвы', () => {
  test('победа определяется реальным ходом и массив участников остаётся прежним', () => {
    const warrior = new Warrior(0, 'Воин');
    const archer = new Archer(2, 'Лучник');
    archer.life = 10;
    const players = [warrior, archer];
    jest.spyOn(Math, 'random').mockReturnValue(0.25);

    expect(play(players)).toBe(warrior);
    expect(archer.isDead()).toBe(true);
    expect(players).toEqual([warrior, archer]);
  });

  test('бой продолжается, пока бойцы сближаются с далёких позиций', () => {
    const first = new Warrior(0, 'Первый');
    const second = new Warrior(10000, 'Второй');
    jest.spyOn(Math, 'random').mockReturnValue(0.3);

    expect(play([first, second])).toBe(second);
    expect(first.isDead()).toBe(true);
  });

  test('выбывший до своего хода боец больше не ходит', () => {
    const first = new Player(0, 'Первый');
    const defeated = new Player(1, 'Выбывший');
    const winner = new Player(2, 'Победитель');
    const defeatedTurn = jest.spyOn(defeated, 'turn');

    jest.spyOn(first, 'turn').mockImplementation(() => {
      defeated.takeDamage(100);
    });

    const winnerTurn = jest.spyOn(winner, 'turn').mockImplementation((rivals) => {
      expect(rivals).toEqual([first, winner]);
      first.takeDamage(100);
    });

    expect(play([
      first,
      defeated,
      winner
    ])).toBe(winner);
    expect(defeatedTurn).not.toHaveBeenCalled();
    expect(winnerTurn).toHaveBeenCalledTimes(1);
  });

  test('единственный живой участник побеждает без хода', () => {
    const defeated = new Player(0, 'Выбывший');
    defeated.takeDamage(100);
    const player = new Player(1, 'Герой');
    const turn = jest.spyOn(player, 'turn');

    expect(play([defeated, player])).toBe(player);
    expect(turn).not.toHaveBeenCalled();
    expect(play([])).toBeNull();
    expect(play([defeated])).toBeNull();
  });

  test('неизменный бой завершается без победителя по лимиту раундов', () => {
    const first = new Player(0, 'Первый');
    const second = new Player(1, 'Второй');
    const firstTurn = jest.spyOn(first, 'turn').mockImplementation(() => {});
    const secondTurn = jest.spyOn(second, 'turn').mockImplementation(() => {});

    expect(play([first, second], 3)).toBeNull();
    expect(firstTurn).toHaveBeenCalledTimes(3);
    expect(secondTurn).toHaveBeenCalledTimes(3);
  });
});
