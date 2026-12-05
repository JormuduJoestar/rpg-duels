function play(players, maxRounds = Infinity) {
  let survivors = players.filter((player) => !player.isDead());

  for (let round = 0; round < maxRounds && survivors.length > 1; round += 1) {
    const roundPlayers = survivors;

    for (const player of roundPlayers) {
      if (player.isDead()) {
        continue;
      }

      player.turn(survivors);
      survivors = survivors.filter((player) => !player.isDead());
      if (survivors.length <= 1) {
        break;
      }
    }
  }

  if (survivors.length === 1) {
    const winner = survivors[0];
    console.log('Победитель:', winner.name);
    return winner;
  }

  console.log('Бой завершился без победителя.');
  return null;
}

module.exports = { play };
