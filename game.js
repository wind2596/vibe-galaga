const Galaga = window.Galaga;
const { WIDTH, HEIGHT, keys, state, clamp, isColliding, createEnemies, resetState, drawFrame, unlockAudio, playSound } = Galaga;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const livesEl = document.getElementById("lives");
const powerEl = document.getElementById("power");
const startButton = document.getElementById("startButton");
const overlay = document.getElementById("overlay");
const overlayButton = document.getElementById("overlayButton");

function resetGame() {
  resetState();
  state.game.running = true;
  startButton.textContent = "Restart";
  updateHud();
  hideOverlay();
  state.lastTime = performance.now();
  cancelAnimationFrame(state.animationId);
  state.animationId = requestAnimationFrame(loop);
}

function loop(now) {
  const delta = Math.min((now - state.lastTime) / 1000, 0.033);
  state.lastTime = now;

  update(delta);
  drawFrame(ctx, state, { WIDTH, HEIGHT, clamp });

  if (state.game.running) {
    state.animationId = requestAnimationFrame(loop);
  }
}

function update(delta) {
  state.elapsed += delta;
  updateStars(delta);
  updatePlayer(delta);
  updateBullets(delta);
  updateEnemies(delta);
  updateEnemyFire(delta);
  updatePowerups(delta);
  updateBursts(delta);
  checkCollisions();

  if (state.game.running && state.enemies.filter((enemy) => enemy.alive).length === 0) {
    state.game.level += 1;
    state.enemyDirection = 1;
    state.formationOffsetX = 0;
    state.formationOffsetY = 0;
    state.player.invulnerable = 1;
    state.playerBullets = [];
    state.enemyBullets = [];
    state.powerups = [];
    createEnemies(state.game.level);
    playSound("level");
    updateHud();
  }
}

function updateStars(delta) {
  for (const star of state.stars) {
    star.y += star.speed * delta;
    if (star.y > HEIGHT) {
      star.y = -4;
      star.x = Math.random() * WIDTH;
    }
  }
}

function updatePlayer(delta) {
  const player = state.player;
  let move = 0;
  if (keys.has("ArrowLeft") || keys.has("KeyA")) move -= 1;
  if (keys.has("ArrowRight") || keys.has("KeyD")) move += 1;

  player.x += move * player.speed * delta;
  player.x = clamp(player.x, 10, WIDTH - player.width - 10);
  player.cooldown = Math.max(0, player.cooldown - delta);
  player.invulnerable = Math.max(0, player.invulnerable - delta);

  if (player.power.timer > 0) {
    player.power.timer = Math.max(0, player.power.timer - delta);
    if (player.power.timer === 0) {
      player.power.mode = null;
    }
  }

  if (player.power.shield > 0) {
    player.power.shield = Math.max(0, player.power.shield - delta);
  }

  if ((keys.has("Space") || keys.has("ArrowUp") || keys.has("KeyW")) && player.cooldown === 0) {
    firePlayerBullet();
  }
}

function updateBullets(delta) {
  for (const bullet of state.playerBullets) {
    bullet.x += bullet.vx * delta;
    bullet.y += bullet.vy * delta;
  }
  state.playerBullets = state.playerBullets.filter(
    (bullet) => bullet.y + bullet.height > -12 && bullet.x > -20 && bullet.x < WIDTH + 20
  );

  for (const bullet of state.enemyBullets) {
    bullet.x += (bullet.vx || 0) * delta;
    bullet.y += bullet.speed * delta;
  }
  state.enemyBullets = state.enemyBullets.filter((bullet) => bullet.y < HEIGHT + 16);
}

function updateEnemies(delta) {
  const speed = 36 + state.game.level * 7;
  const activeFormation = state.enemies.filter((enemy) => enemy.alive && enemy.state === "formation");
  let shouldDescend = false;

  state.formationOffsetX += state.enemyDirection * speed * delta;

  for (const enemy of activeFormation) {
    const x = enemy.homeX + state.formationOffsetX;
    if (x < 18 || x + enemy.width > WIDTH - 18) {
      shouldDescend = true;
      break;
    }
  }

  if (shouldDescend) {
    state.enemyDirection *= -1;
    state.formationOffsetX += state.enemyDirection * speed * delta;
    state.formationOffsetY += 18;
  }

  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;

    if (enemy.state === "formation") {
      const sway = enemy.kind === "scout" ? Math.sin(state.elapsed * 4 + enemy.phase) * 5 : Math.sin(state.elapsed * 2 + enemy.phase) * 2;
      enemy.x = enemy.homeX + state.formationOffsetX + sway * 0.35;
      enemy.y = enemy.homeY + state.formationOffsetY;
      enemy.phase += delta * (2 + enemy.row * 0.2);
      continue;
    }

    enemy.attackTime += delta;
    const targetX = state.player.x + state.player.width / 2 - enemy.width / 2;
    const steer = clamp((targetX - enemy.x) * 0.06, -110, 110);
    enemy.vx = clamp(enemy.vx * 0.96 + steer * 0.04, -130, 130);
    enemy.vy = clamp(enemy.vy + (120 + state.game.level * 6) * delta, 120, 260);
    enemy.x += enemy.vx * delta;
    enemy.y += enemy.vy * delta;

    if (enemy.attackTime > 2.1 || enemy.y > HEIGHT + 50) {
      enemy.state = "formation";
      enemy.attackTime = 0;
      enemy.vx = 0;
      enemy.vy = 0;
      enemy.x = enemy.homeX + state.formationOffsetX;
      enemy.y = enemy.homeY + state.formationOffsetY;
    }
  }

  if (state.enemies.some((enemy) => enemy.alive && enemy.y + enemy.height >= state.player.y - 8)) {
    loseLife();
  }
}

function updateEnemyFire(delta) {
  const baseChance = (0.3 + state.game.level * 0.05) * delta;
  if (Math.random() > baseChance || state.enemies.length === 0) return;

  const shooters = state.enemies.filter((enemy) => enemy.alive && enemy.state === "formation");
  const bottomShooters = shooters.filter((enemy) => !shooters.some((other) => other.homeX === enemy.homeX && other.homeY > enemy.homeY));
  const pool = bottomShooters.length > 0 ? bottomShooters : shooters;
  const shooter = pool[Math.floor(Math.random() * pool.length)];
  if (!shooter) return;

  const aimBias = (state.player.x + state.player.width / 2 - (shooter.x + shooter.width / 2)) * 0.015;
  state.enemyBullets.push({
    x: shooter.x + shooter.width / 2 - 3,
    y: shooter.y + shooter.height,
    width: 6,
    height: 14,
    speed: 160 + state.game.level * 14,
    vx: clamp(aimBias, -45, 45),
  });
  playSound("enemyShoot");
}

function updatePowerups(delta) {
  for (const powerup of state.powerups) {
    powerup.y += powerup.speed * delta;
    powerup.x += Math.sin(state.elapsed * 4 + powerup.phase) * 18 * delta;
  }
  state.powerups = state.powerups.filter((powerup) => powerup.y < HEIGHT + 18);

  for (const powerup of state.powerups) {
    if (isColliding(powerup, state.player)) {
      applyPowerup(powerup.type);
      powerup.dead = true;
    }
  }

  state.powerups = state.powerups.filter((powerup) => !powerup.dead);
}

function updateBursts(delta) {
  for (const burst of state.bursts) {
    burst.life -= delta;
    for (const particle of burst.particles) {
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vy += 42 * delta;
    }
  }
  state.bursts = state.bursts.filter((burst) => burst.life > 0);
}

function firePlayerBullet() {
  const player = state.player;
  const rapid = player.power.mode === "rapid";
  const spread = player.power.mode === "spread";
  const cooldown = rapid ? 0.085 : 0.18;

  if (spread) {
    const originX = player.x + player.width / 2 - 3;
    const originY = player.y - 12;
    for (const vx of [-82, 0, 82]) {
      state.playerBullets.push({
        x: originX,
        y: originY,
        width: 6,
        height: 16,
        vx,
        vy: -410,
      });
    }
  } else {
    state.playerBullets.push({
      x: player.x + player.width / 2 - 3,
      y: player.y - 12,
      width: 6,
      height: 16,
      vx: 0,
      vy: -430,
    });
  }

  player.cooldown = cooldown;
  playSound("shoot");
}

function checkCollisions() {
  const player = state.player;

  for (const bullet of state.playerBullets) {
    for (const enemy of state.enemies) {
      if (!enemy.alive || !isColliding(bullet, enemy)) continue;

      bullet.dead = true;
      enemy.alive = false;
      state.game.score += 100 + enemy.row * 25;
      createBurst(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, "#ffcf5a");
      maybeDropPowerup(enemy);
      playSound("hit");
      updateHud();
      break;
    }
  }

  state.playerBullets = state.playerBullets.filter((bullet) => !bullet.dead);
  state.enemies = state.enemies.filter((enemy) => enemy.alive);

  if (player.invulnerable === 0) {
    for (const bullet of state.enemyBullets) {
      if (!isColliding(bullet, player)) continue;
      bullet.dead = true;
      handlePlayerHit();
      break;
    }
  }

  state.enemyBullets = state.enemyBullets.filter((bullet) => !bullet.dead);
}

function maybeDropPowerup(enemy) {
  if (Math.random() > 0.16) return;

  const types = ["rapid", "spread", "shield"];
  const type = types[Math.floor(Math.random() * types.length)];
  state.powerups.push({
    x: enemy.x + enemy.width / 2 - 9,
    y: enemy.y + enemy.height / 2 - 9,
    width: 18,
    height: 18,
    type,
    speed: 96,
    phase: Math.random() * Math.PI * 2,
  });
}

function applyPowerup(type) {
  if (type === "rapid") {
    state.player.power.mode = "rapid";
    state.player.power.timer = 8;
  } else if (type === "spread") {
    state.player.power.mode = "spread";
    state.player.power.timer = 8;
  } else if (type === "shield") {
    state.player.power.shield = Math.max(state.player.power.shield, 10);
  }

  createBurst(state.player.x + state.player.width / 2, state.player.y + state.player.height / 2, "#33d6a6");
  playSound("powerup");
  updateHud();
}

function handlePlayerHit() {
  if (!state.game.running || state.player.invulnerable > 0) return;

  if (state.player.power.shield > 0) {
    state.player.power.shield = 0;
    state.player.invulnerable = 1.25;
    createBurst(state.player.x + state.player.width / 2, state.player.y + state.player.height / 2, "#8db7ff");
    playSound("shield");
    updateHud();
    return;
  }

  state.game.lives -= 1;
  state.player.invulnerable = 1.6;
  createBurst(state.player.x + state.player.width / 2, state.player.y + state.player.height / 2, "#ff5f7d");
  playSound("damage");
  updateHud();

  if (state.game.lives <= 0) {
    endGame();
    return;
  }

  state.player.x = WIDTH / 2 - state.player.width / 2;
  state.enemyBullets = [];
}

function loseLife() {
  if (!state.game.running) return;
  handlePlayerHit();
}

function endGame() {
  state.game.running = false;
  cancelAnimationFrame(state.animationId);
  showOverlay("GAME OVER", `Score ${state.game.score} | Level ${state.game.level}`, "Restart");
  startButton.textContent = "Restart";
  playSound("gameOver");
}

function createBurst(x, y, color) {
  const particles = Array.from({ length: 16 }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 95 + 35;
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    };
  });

  state.bursts.push({
    color,
    life: 0.45,
    maxLife: 0.45,
    particles,
  });
}

function showOverlay(title, subtitle, buttonText) {
  overlay.querySelector("h1").textContent = title;
  overlay.querySelector("p").textContent = subtitle;
  overlayButton.textContent = buttonText;
  overlay.classList.remove("hidden");
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function updateHud() {
  scoreEl.textContent = state.game.score.toString();
  levelEl.textContent = state.game.level.toString();
  livesEl.textContent = state.game.lives.toString();

  const mode = state.player.power.mode === "rapid" ? "Rapid Fire" : state.player.power.mode === "spread" ? "Spread Shot" : "Normal";
  const shield = state.player.power.shield > 0 ? " + Shield" : "";
  const timer = state.player.power.timer > 0 ? ` ${Math.ceil(state.player.power.timer)}s` : "";
  powerEl.textContent = `${mode}${timer}${shield}`;
}

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space", "KeyA", "KeyD", "KeyW"].includes(event.code)) {
    event.preventDefault();
  }
  keys.add(event.code);
  unlockAudio();
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

startButton.addEventListener("click", () => {
  unlockAudio();
  resetGame();
});

overlayButton.addEventListener("click", () => {
  unlockAudio();
  resetGame();
});

resetState();
updateHud();
drawFrame(ctx, state, { WIDTH, HEIGHT, clamp });
