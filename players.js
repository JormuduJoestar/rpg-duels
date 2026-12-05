const {
  Arm,
  Bow,
  Sword,
  Knife,
  Staff,
  LongBow,
  Axe,
  StormStaff
} = require('./weapons');

class Player {
  constructor(position, name) {
    this.name = name;
    this.description = 'Игрок';
    this.position = position;
    this.weapon = new Arm();

    this.life = 100;
    this.magic = 20;
    this.speed = 1;
    this.attack = 10;
    this.agility = 5;
    this.luck = 10;
  }

  getLuck() {
    return (Math.random() * 100 + this.luck) / 100;
  }

  getDamage(distance) {
    if (distance <= 0 || distance > this.weapon.range) {
      return 0;
    }

    return (this.attack + this.weapon.getDamage()) * this.getLuck() / distance;
  }

  takeDamage(damage) {
    this.life = Math.max(0, this.life - damage);
  }

  isDead() {
    return this.life === 0;
  }

  moveLeft(distance) {
    this.position -= Math.min(Math.abs(distance), this.speed);
  }

  moveRight(distance) {
    this.position += Math.min(Math.abs(distance), this.speed);
  }

  move(distance) {
    if (distance < 0) {
      this.moveLeft(distance);
    } else {
      this.moveRight(distance);
    }
  }

  isAttackBlocked() {
    return this.getLuck() > (100 - this.luck) / 100;
  }

  dodged() {
    return this.getLuck() > (100 - this.agility - this.speed * 3) / 100;
  }

  takeAttack(damage) {
    if (this.isAttackBlocked()) {
      console.log(this.name + ' блокирует удар. Оружие — ' + this.weapon.name + '.');
      this.weapon.takeDamage(damage);
      this.checkWeapon();
      return;
    }

    if (this.dodged()) {
      console.log(this.name + ' уклоняется от удара.');
      return;
    }

    this.takeDamage(damage);
    const life = this.life.toFixed(1);
    const magic = this.magic.toFixed(1);
    console.log(this.name + ' после удара (здоровье ' + life + ', мана ' + magic + ').');
  }

  checkWeapon() {
    if (!this.weapon.isBroken()) {
      return;
    }

    const brokenWeapon = this.weapon.name;
    this.weapon = this.weapon instanceof Knife ? new Arm() : new Knife();
    console.log(this.name + ' меняет оружие (' + brokenWeapon + ' → ' + this.weapon.name + ').');
  }

  tryAttack(enemy) {
    this.checkWeapon();
    const positionDistance = Math.abs(this.position - enemy.position);
    const samePosition = positionDistance === 0;

    // Удар в упор рассчитывается с расстояния 1, чтобы не делить на ноль.
    const distance = samePosition ? 1 : positionDistance;

    if (distance > this.weapon.range) {
      console.log(this.name + ' пока не достаёт до цели.');
      return;
    }

    console.log(this.name + ' атакует. Цель — ' + enemy.name + '.');
    this.weapon.takeDamage(10 * this.getLuck());
    const damage = this.getDamage(distance);

    if (samePosition) {
      enemy.position += 1;
      console.log(enemy.name + ' отлетает на одну позицию вправо.');
    }

    enemy.takeAttack(samePosition ? damage * 2 : damage);
    this.checkWeapon();
  }

  chooseEnemy(players) {
    let enemy = null;

    for (const player of players) {
      if (player !== this && !player.isDead() && (enemy === null || player.life < enemy.life)) {
        enemy = player;
      }
    }

    return enemy;
  }

  moveToEnemy(enemy) {
    const startPosition = this.position;
    this.move(enemy.position - this.position);

    if (this.position !== startPosition) {
      console.log(this.name + ' перемещается на позицию ' + this.position + '.');
    }
  }

  turn(players) {
    const enemy = this.chooseEnemy(players);

    if (enemy === null) {
      return;
    }

    this.moveToEnemy(enemy);
    this.tryAttack(enemy);
  }
}

class Warrior extends Player {
  constructor(position, name) {
    super(position, name);
    this.description = 'Воин';
    this.weapon = new Sword();
    this.life = 120;
    this.initialLife = this.life;
    this.speed = 2;
  }

  takeDamage(damage) {
    if (this.life < this.initialLife / 2 && this.magic > 0 && this.getLuck() > 0.8) {
      this.magic = Math.max(0, this.magic - damage);
      return;
    }

    super.takeDamage(damage);
  }
}

class Archer extends Player {
  constructor(position, name) {
    super(position, name);
    this.description = 'Лучник';
    this.weapon = new Bow();
    this.life = 80;
    this.magic = 35;
    this.attack = 5;
    this.agility = 10;
  }

  getDamage(distance) {
    const weaponRange = this.weapon.range;
    if (distance <= 0 || distance > weaponRange) {
      return 0;
    }

    return (this.attack + this.weapon.getDamage()) * this.getLuck() * distance / weaponRange;
  }
}

class Mage extends Player {
  constructor(position, name) {
    super(position, name);
    this.description = 'Маг';
    this.weapon = new Staff();
    this.life = 70;
    this.magic = 100;
    this.initialMagic = this.magic;
    this.attack = 5;
    this.agility = 8;
  }

  takeDamage(damage) {
    if (this.magic > this.initialMagic / 2) {
      this.magic -= 12;
      super.takeDamage(damage / 2);
      return;
    }

    super.takeDamage(damage);
  }
}

class Dwarf extends Warrior {
  constructor(position, name) {
    super(position, name);
    this.description = 'Гном';
    this.weapon = new Axe();
    this.life = 130;
    this.initialLife = this.life;
    this.attack = 15;
    this.luck = 20;
    this.hitsTaken = 0;
  }

  takeDamage(damage) {
    this.hitsTaken += 1;
    const sixthHit = this.hitsTaken % 6 === 0;
    const multiplier = sixthHit && this.getLuck() > 0.5 ? 0.5 : 1;

    super.takeDamage(damage * multiplier);
  }
}

class Crossbowman extends Archer {
  constructor(position, name) {
    super(position, name);
    this.description = 'Арбалетчик';
    this.weapon = new LongBow();
    this.life = 85;
    this.attack = 8;
    this.agility = 20;
    this.luck = 15;
  }
}

class Demiurge extends Mage {
  constructor(position, name) {
    super(position, name);
    this.description = 'Демиург';
    this.weapon = new StormStaff();
    this.life = 80;
    this.magic = 120;
    this.initialMagic = this.magic;
    this.attack = 6;
    this.luck = 12;
  }

  getDamage(distance) {
    const damage = super.getDamage(distance);
    if (damage > 0 && this.magic > 0 && this.getLuck() > 0.6) {
      return damage * 1.5;
    }

    return damage;
  }
}

module.exports = {
  Player,
  Warrior,
  Archer,
  Mage,
  Dwarf,
  Crossbowman,
  Demiurge
};
