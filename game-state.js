window.Galaga = window.Galaga || {};

(function (Galaga) {
  const WIDTH = 480;
  const HEIGHT = 640;
  const keys = new Set();

  const state = {
    game: {
      running: false,
      score: 0,
      level: 1,
      lives: 3,
    },
    player: {
      x: WIDTH / 2 - 20,
      y: HEIGHT - 72,
      width: 40,
      height: 42,
      speed: 310,
      cooldown: 0,
      invulnerable: 0,
      power: {
        mode: null,
        timer: 0,
        shield: 0,
      },
    },
    stars: [],
    playerBullets: [],
    enemyBullets: [],
    enemies: [],
    powerups: [],
    bursts: [],
    animationId: null,
    lastTime: 0,
    elapsed: 0,
    enemyDirection: 1,
    formationOffsetX: 0,
    formationOffsetY: 0,
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function isColliding(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  function createStars() {
    state.stars = Array.from({ length: 90 }, () => ({
      x: Math.random() * WIDTH,
      y: Math.random() * HEIGHT,
      size: Math.random() * 1.8 + 0.4,
      speed: Math.random() * 32 + 18,
      alpha: Math.random() * 0.55 + 0.3,
    }));
  }

  function createEnemies(level = state.game.level) {
    const rows = Math.min(3 + Math.floor(level / 2), 6);
    const cols = 8;
    const startX = 48;
    const startY = 74;
    const gapX = 48;
    const gapY = 42;

    state.enemies = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const kind = row === 0 ? "scout" : row < 3 ? "fighter" : "charger";
        state.enemies.push({
          homeX: startX + col * gapX,
          homeY: startY + row * gapY,
          x: startX + col * gapX,
          y: startY + row * gapY,
          width: 32,
          height: 26,
          row,
          kind,
          phase: Math.random() * Math.PI * 2,
          state: "formation",
          attackTime: 0,
          vx: 0,
          vy: 0,
          alive: true,
        });
      }
    }
  }

  function resetState() {
    state.game.running = false;
    state.game.score = 0;
    state.game.level = 1;
    state.game.lives = 3;

    state.player.x = WIDTH / 2 - state.player.width / 2;
    state.player.y = HEIGHT - 72;
    state.player.cooldown = 0;
    state.player.invulnerable = 1.2;
    state.player.power.mode = null;
    state.player.power.timer = 0;
    state.player.power.shield = 0;

    state.playerBullets = [];
    state.enemyBullets = [];
    state.powerups = [];
    state.bursts = [];
    state.enemyDirection = 1;
    state.formationOffsetX = 0;
    state.formationOffsetY = 0;
    state.elapsed = 0;

    createStars();
    createEnemies(1);
  }

  Galaga.WIDTH = WIDTH;
  Galaga.HEIGHT = HEIGHT;
  Galaga.keys = keys;
  Galaga.state = state;
  Galaga.clamp = clamp;
  Galaga.isColliding = isColliding;
  Galaga.createStars = createStars;
  Galaga.createEnemies = createEnemies;
  Galaga.resetState = resetState;
})(window.Galaga);
