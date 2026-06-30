window.Galaga = window.Galaga || {};

(function (Galaga) {
  function drawFrame(ctx, state, helpers) {
    const { WIDTH, HEIGHT, clamp } = helpers;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawBackground(ctx, WIDTH, HEIGHT);
    drawStars(ctx, state);
    drawPowerups(ctx, state);
    drawEnemies(ctx, state);
    drawBullets(ctx, state);
    drawPlayer(ctx, state);
    drawBursts(ctx, state, clamp);
  }

  function drawBackground(ctx, WIDTH, HEIGHT) {
    const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, "#030817");
    gradient.addColorStop(0.55, "#061427");
    gradient.addColorStop(1, "#100819");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawStars(ctx, state) {
    for (const star of state.stars) {
      ctx.globalAlpha = star.alpha;
      ctx.fillStyle = "#f6f8fb";
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawPowerups(ctx, state) {
    for (const powerup of state.powerups) {
      const color = powerup.type === "rapid" ? "#ffcf5a" : powerup.type === "spread" ? "#8db7ff" : "#33d6a6";
      ctx.save();
      ctx.translate(powerup.x + powerup.width / 2, powerup.y + powerup.height / 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = color;
      ctx.fillRect(-8, -8, 16, 16);
      ctx.fillStyle = "#07111f";
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }
  }

  function drawPlayer(ctx, state) {
    const player = state.player;
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) {
      ctx.globalAlpha = 0.42;
    }

    ctx.save();
    ctx.translate(player.x + player.width / 2, player.y + player.height / 2);

    ctx.fillStyle = "#33d6a6";
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(20, 18);
    ctx.lineTo(7, 12);
    ctx.lineTo(0, 23);
    ctx.lineTo(-7, 12);
    ctx.lineTo(-20, 18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#f6f8fb";
    ctx.fillRect(-5, -5, 10, 17);

    ctx.fillStyle = "#ffcf5a";
    ctx.beginPath();
    ctx.moveTo(-5, 22);
    ctx.lineTo(0, 32 + Math.sin(state.elapsed * 12) * 4);
    ctx.lineTo(5, 22);
    ctx.closePath();
    ctx.fill();

    if (player.power.shield > 0) {
      ctx.strokeStyle = "rgba(141, 183, 255, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawEnemies(ctx, state) {
    for (const enemy of state.enemies) {
      if (!enemy.alive) continue;

      const x = enemy.x;
      const y = enemy.y;
      const fill = enemy.kind === "scout" ? "#ff5f7d" : enemy.kind === "fighter" ? "#8db7ff" : "#ffcf5a";
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x + 16, y);
      ctx.lineTo(x + 31, y + 12);
      ctx.lineTo(x + 26, y + 26);
      ctx.lineTo(x + 19, y + 18);
      ctx.lineTo(x + 13, y + 18);
      ctx.lineTo(x + 6, y + 26);
      ctx.lineTo(x + 1, y + 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#07111f";
      ctx.fillRect(x + 9, y + 10, 5, 5);
      ctx.fillRect(x + 18, y + 10, 5, 5);

      if (enemy.kind === "charger") {
        ctx.strokeStyle = "rgba(255, 207, 90, 0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x + 16, y + 13, 18, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawBullets(ctx, state) {
    ctx.fillStyle = "#f6f8fb";
    for (const bullet of state.playerBullets) {
      ctx.save();
      ctx.translate(bullet.x + bullet.width / 2, bullet.y + bullet.height / 2);
      ctx.rotate(Math.atan2(bullet.vy, bullet.vx || 0));
      ctx.fillRect(-3, -8, 6, 16);
      ctx.restore();
    }

    ctx.fillStyle = "#ffcf5a";
    for (const bullet of state.enemyBullets) {
      ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
    }
  }

  function drawBursts(ctx, state, clamp) {
    for (const burst of state.bursts) {
      const alpha = clamp(burst.life / burst.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = burst.color;
      for (const particle of burst.particles) {
        ctx.fillRect(particle.x, particle.y, 3, 3);
      }
    }
    ctx.globalAlpha = 1;
  }

  Galaga.drawFrame = drawFrame;
})(window.Galaga);
