export class Match {
  constructor(CONFIG, COLORS, BallClass, PlayerClass) {
    this.config = CONFIG;
    this.colors = COLORS;
    this.BallClass = BallClass;
    this.PlayerClass = PlayerClass;

    this.score = { home: 0, away: 0 };
    this.half = 1;
    this.clock = 0; // counts up from 0 to CONFIG.halfLength
    this.state = 'kickoff'; // 'kickoff', 'playing', 'goal', 'halfTime', 'fullTime'
    this.stateTimer = 2.5; // duration for kickoff/goal banners
    this.commentary = 'Welcome to Rally Pitch! Press any key or click to start kick off.';
    this.lastScorer = '';
    this.lastScorerTeam = '';
    this.humanStamina = 1.0;

    const pMidX = CONFIG.margin + CONFIG.pitchWidth / 2;
    const pMidY = CONFIG.margin + CONFIG.pitchHeight / 2;

    this.ball = new BallClass(pMidX, pMidY);
    this.players = [];

    this.initPlayers();
  }

  initPlayers() {
    const CONFIG = this.config;
    const COLORS = this.colors;
    const PlayerClass = this.PlayerClass;

    const pLeft = CONFIG.margin;
    const pRight = CONFIG.margin + CONFIG.pitchWidth;
    const pMidX = pLeft + CONFIG.pitchWidth / 2;
    const pMidY = CONFIG.margin + CONFIG.pitchHeight / 2;

    this.players = [];

    // Home Team (left side attacking right)
    // Keeper (index 0)
    this.players.push(new PlayerClass('home', 'keeper', 0, pLeft + 35, pMidY, CONFIG, COLORS));
    // Outfield players (4)
    const homeOutfieldX = [pMidX - 180, pMidX - 120, pMidX - 220, pMidX - 90];
    const homeOutfieldY = [pMidY - 120, pMidY - 40, pMidY + 120, pMidY + 40];
    for (let i = 0; i < 4; i++) {
      this.players.push(new PlayerClass('home', 'outfield', i + 1, homeOutfieldX[i], homeOutfieldY[i], CONFIG, COLORS));
    }

    // Away Team (right side attacking left)
    // Keeper (index 0)
    this.players.push(new PlayerClass('away', 'keeper', 0, pRight - 35, pMidY, CONFIG, COLORS));
    // Outfield players (4)
    const awayOutfieldX = [pMidX + 180, pMidX + 120, pMidX + 220, pMidX + 90];
    const awayOutfieldY = [pMidY + 120, pMidY + 40, pMidY - 120, pMidY - 40];
    for (let i = 0; i < 4; i++) {
      this.players.push(new PlayerClass('away', 'outfield', i + 1, awayOutfieldX[i], awayOutfieldY[i], CONFIG, COLORS));
    }
  }

  resetPositions() {
    const CONFIG = this.config;
    const pMidX = CONFIG.margin + CONFIG.pitchWidth / 2;
    const pMidY = CONFIG.margin + CONFIG.pitchHeight / 2;

    this.ball.pos.x = pMidX;
    this.ball.pos.y = pMidY;
    this.ball.vel.x = 0;
    this.ball.vel.y = 0;

    const pLeft = CONFIG.margin;
    const pRight = CONFIG.margin + CONFIG.pitchWidth;

    for (const p of this.players) {
      if (p.role === 'keeper') {
        p.pos.x = p.team === 'home' ? pLeft + 35 : pRight - 35;
        p.pos.y = pMidY;
      } else {
        p.pos.x = p.homeX;
        p.pos.y = p.homeY;
      }
      p.vel.x = 0;
      p.vel.y = 0;
    }
  }

  pickPassTarget(team, fromPlayer) {
    const teammates = this.players.filter(p => p.team === team && p !== fromPlayer);
    if (teammates.length === 0) return null;

    // Pick teammate furthest ahead in attack direction or nearest in passing range
    const attackDir = team === 'home' ? 1 : -1;
    let best = teammates[0];
    let bestScore = best.pos.x * attackDir;

    for (const t of teammates) {
      const score = t.pos.x * attackDir;
      const dist = Math.hypot(t.pos.x - fromPlayer.pos.x, t.pos.y - fromPlayer.pos.y);
      if (score > bestScore && dist < this.config.passRange * 1.5) {
        best = t;
        bestScore = score;
      }
    }
    return best;
  }

  updateHuman(dt, input) {
    const CONFIG = this.config;
    // Human controls player index 1 of home team (index 0 is keeper)
    const human = this.players.find(p => p.team === 'home' && p.role === 'outfield' && p.index === 1) || this.players[1];
    if (!human) return;

    this.humanStamina = human.stamina;

    const axes = input.axes();
    const sprinting = input.isSprinting() && human.stamina > 0.05;

    if (sprinting) {
      human.stamina = Math.max(0, human.stamina - CONFIG.staminaDrain * dt);
    } else {
      human.stamina = Math.min(1.0, human.stamina + CONFIG.staminaRecovery * dt);
    }

    const speed = CONFIG.playerSpeed * (sprinting ? CONFIG.sprintMultiplier : 1.0);

    if (axes.x !== 0 || axes.y !== 0) {
      human.vel.x += (axes.x * speed - human.vel.x) * Math.min(1, dt * 12);
      human.vel.y += (axes.y * speed - human.vel.y) * Math.min(1, dt * 12);
      human.facing = Math.atan2(axes.y, axes.x);
    } else {
      human.vel.x *= 0.8;
      human.vel.y *= 0.8;
    }

    human.pos.x += human.vel.x * dt;
    human.pos.y += human.vel.y * dt;

    // Clamp inside pitch
    const pad = CONFIG.playerRadius + 4;
    human.pos.x = Math.max(CONFIG.margin + pad, Math.min(CONFIG.margin + CONFIG.pitchWidth - pad, human.pos.x));
    human.pos.y = Math.max(CONFIG.margin + pad, Math.min(CONFIG.margin + CONFIG.pitchHeight - pad, human.pos.y));

    // Check ball interaction / kick / pass
    const distToBall = Math.hypot(this.ball.pos.x - human.pos.x, this.ball.pos.y - human.pos.y);
    const reach = CONFIG.playerRadius + CONFIG.ballRadius + 8;

    if (distToBall <= reach) {
      if (input.take('shoot')) {
        const targetGoalX = CONFIG.margin + CONFIG.pitchWidth;
        const targetGoalY = CONFIG.margin + CONFIG.pitchHeight / 2;
        const angle = Math.atan2(targetGoalY - this.ball.pos.y, targetGoalX - this.ball.pos.x);
        this.ball.kick(angle, CONFIG.shotSpeed);
        human.kickAt(angle, CONFIG.shotSpeed, CONFIG);
        this.commentary = 'Rally fires a powerful shot toward goal!';
        return 'kick';
      } else if (input.take('pass')) {
        const target = this.pickPassTarget('home', human);
        const angle = target ? Math.atan2(target.pos.y - this.ball.pos.y, target.pos.x - this.ball.pos.x) : human.facing;
        this.ball.kick(angle, CONFIG.passSpeed);
        human.kickAt(angle, CONFIG.passSpeed, CONFIG);
        this.commentary = 'Crisp pass played out from the back.';
        return 'kick';
      }
    }
    return null;
  }

  aiStep(dt) {
    const CONFIG = this.config;
    const pMidY = CONFIG.margin + CONFIG.pitchHeight / 2;

    for (const team of ['home', 'away']) {
      const teamPlayers = this.players.filter(p => p.team === team);
      const outfield = teamPlayers.filter(p => p.role === 'outfield');

      // Find nearest outfield player to ball
      let nearest = outfield[0];
      let minDist = nearest ? Math.hypot(nearest.pos.x - this.ball.pos.x, nearest.pos.y - this.ball.pos.y) : Infinity;

      for (const p of outfield) {
        // Skip human controlled player (home index 1)
        if (team === 'home' && p.index === 1 && p.role === 'outfield') continue;

        const d = Math.hypot(p.pos.x - this.ball.pos.x, p.pos.y - this.ball.pos.y);
        if (d < minDist) {
          minDist = d;
          nearest = p;
        }
      }

      for (const p of teamPlayers) {
        // Run player step AI
        p.step(dt, this);

        // If outfield player is close to ball, kick / shoot / pass
        const distToBall = Math.hypot(this.ball.pos.x - p.pos.x, this.ball.pos.y - p.pos.y);
        const reach = CONFIG.playerRadius + CONFIG.ballRadius + 10;

        if (distToBall <= reach && p === nearest && p.kickCooldown <= 0) {
          const oppGoalX = team === 'home' ? CONFIG.margin + CONFIG.pitchWidth : CONFIG.margin;
          const oppGoalY = pMidY + (Math.random() * 60 - 30); // slight aim variance
          const angle = Math.atan2(oppGoalY - this.ball.pos.y, oppGoalX - this.ball.pos.x);

          const distToGoal = Math.abs(oppGoalX - this.ball.pos.x);
          const speed = distToGoal < 350 ? CONFIG.shotSpeed : CONFIG.passSpeed;

          this.ball.kick(angle, speed);
          p.kickAt(angle, speed, CONFIG);
          this.commentary = `${team === 'home' ? 'Rally' : 'Wanderers'} surges forward with intent!`;
        }
      }
    }
  }

  step(dt) {
    const CONFIG = this.config;

    // Handle state timers (kickoff, goal celebration, half time)
    if (this.state !== 'playing') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        if (this.state === 'kickoff' || this.state === 'goal') {
          this.state = 'playing';
          this.commentary = 'Action resumes across the pitch.';
        } else if (this.state === 'halfTime') {
          this.half = 2;
          this.clock = 0;
          this.state = 'kickoff';
          this.stateTimer = 3.0;
          this.resetPositions();
          this.commentary = 'Second half underway. Wanderers kick off.';
        }
      }
      return;
    }

    // Advance match clock
    this.clock += dt;

    // Check half time / full time
    if (this.half === 1 && this.clock >= CONFIG.halfLength) {
      this.state = 'halfTime';
      this.stateTimer = 3.5;
      this.commentary = 'Half time whistle blows!';
      return;
    } else if (this.half === 2 && this.clock >= CONFIG.halfLength) {
      this.state = 'fullTime';
      this.stateTimer = 999; // stay on full time
      this.commentary = 'Full time whistle! What a fantastic match.';
      return;
    }

    // Step Ball physics
    this.ball.step(dt, CONFIG);

    // Step AI and human
    this.aiStep(dt);

    // Goal detection
    const pLeft = CONFIG.margin;
    const pRight = CONFIG.margin + CONFIG.pitchWidth;
    const pMidY = CONFIG.margin + CONFIG.pitchHeight / 2;
    const goalTop = pMidY - CONFIG.goalWidth / 2;
    const goalBottom = pMidY + CONFIG.goalWidth / 2;

    if (this.ball.pos.y >= goalTop && this.ball.pos.y <= goalBottom) {
      // Left goal (Away scores)
      if (this.ball.pos.x <= pLeft - 4) {
        this.score.away++;
        this.state = 'goal';
        this.stateTimer = 2.8;
        this.lastScorer = 'Wanderers Striker';
        this.lastScorerTeam = 'away';
        this.commentary = 'GOAL! Wanderers find the net with a clinical finish!';
        this.resetPositions();
        return;
      }
      // Right goal (Home scores)
      if (this.ball.pos.x >= pRight + 4) {
        this.score.home++;
        this.state = 'goal';
        this.stateTimer = 2.8;
        this.lastScorer = 'Rally Forward';
        this.lastScorerTeam = 'home';
        this.commentary = 'GOAL! Rally scores a stunning goal!';
        this.resetPositions();
        return;
      }
    }

    // Ball out of bounds (side lines) -> throw-in / clamp
    const bRadius = CONFIG.ballRadius;
    if (this.ball.pos.y < CONFIG.margin + bRadius) {
      this.ball.pos.y = CONFIG.margin + bRadius;
      this.ball.vel.y *= -0.5;
    } else if (this.ball.pos.y > CONFIG.margin + CONFIG.pitchHeight - bRadius) {
      this.ball.pos.y = CONFIG.margin + CONFIG.pitchHeight - bRadius;
      this.ball.vel.y *= -0.5;
    }

    // End line out of goal mouth -> goal kick or corner
    if (this.ball.pos.x < CONFIG.margin + bRadius && (this.ball.pos.y < goalTop || this.ball.pos.y > goalBottom)) {
      this.ball.pos.x = CONFIG.margin + bRadius + 20;
      this.ball.vel.x *= -0.4;
    } else if (this.ball.pos.x > CONFIG.margin + CONFIG.pitchWidth - bRadius && (this.ball.pos.y < goalTop || this.ball.pos.y > goalBottom)) {
      this.ball.pos.x = CONFIG.margin + CONFIG.pitchWidth - bRadius - 20;
      this.ball.vel.x *= -0.4;
    }
  }
}
