export class Match {
  constructor(CONFIG, COLORS, BallClass, PlayerClass) {
    this.config = CONFIG;
    this.colors = COLORS;
    this.BallClass = BallClass;
    this.PlayerClass = PlayerClass;

    this.score = { home: 0, away: 0 };
    this.half = 1;
    this.clock = 0;
    this.state = 'kickoff'; // 'kickoff', 'playing', 'goal', 'halfTime', 'fullTime'
    this.stateTimer = 2.5;
    this.commentary = 'Welcome to Rally Pitch! Press any key or click to start kick off.';
    this.lastScorer = '';
    this.lastScorerTeam = '';
    this.humanStamina = 1.0;
    this.lastPossessionTeam = null;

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
    this.players.push(new PlayerClass('home', 'keeper', 0, pLeft + 35, pMidY, CONFIG, COLORS));
    const homeOutfieldX = [pMidX - 180, pMidX - 120, pMidX - 220, pMidX - 90];
    const homeOutfieldY = [pMidY - 120, pMidY - 40, pMidY + 120, pMidY + 40];
    for (let i = 0; i < 4; i++) {
      this.players.push(new PlayerClass('home', 'outfield', i + 1, homeOutfieldX[i], homeOutfieldY[i], CONFIG, COLORS));
    }

    // Away Team (right side attacking left)
    this.players.push(new PlayerClass('away', 'keeper', 0, pRight - 35, pMidY, CONFIG, COLORS));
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
      p.kickCooldown = 0;
      p.firstTouchTimer = 0;
    }
    this.lastPossessionTeam = null;
  }

  pickPassTarget(team, from) {
    const teammates = this.players.filter(p => p.team === team && p !== from);
    if (teammates.length === 0) return null;

    const oppGoalX = team === 'home' ? this.config.margin + this.config.pitchWidth : this.config.margin;
    const oppGoalY = this.config.margin + this.config.pitchHeight / 2;

    let best = null;
    let minScore = Infinity;

    for (const t of teammates) {
      const distToGoal = Math.hypot(t.pos.x - oppGoalX, t.pos.y - oppGoalY);
      const distToBall = Math.hypot(t.pos.x - this.ball.pos.x, t.pos.y - this.ball.pos.y);
      const score = distToGoal - distToBall;
      if (score < minScore) {
        minScore = score;
        best = t;
      }
    }
    return best;
  }

  updateCommentary(event) {
    const lines = {
      pass: ['Nice link up play.', 'They keep the ball moving.', 'Visionary pass!', 'The possession continues.'],
      shot: ['He lets fly!', 'A thunderbolt towards goal!', 'Stinging effort!', 'Goes for the spectacular!'],
      save: ['Denied by the keeper!', 'What a save!', 'The keeper stands tall!', 'Miraculous stop!'],
      goal: ['GOAL! Pure class!', 'GOAL! The deadlock is broken!', 'GOAL! Unstoppable!', 'GOAL! A moment of brilliance!']
    };
    const choices = lines[event];
    if (choices) {
      this.commentary = choices[Math.floor(Math.random() * choices.length)];
    }
  }

  isGoalMouthClear(team) {
    const CONFIG = this.config;
    const oppTeam = team === 'home' ? 'away' : 'home';
    const goalX = team === 'home' ? CONFIG.margin + CONFIG.pitchWidth : CONFIG.margin;
    const goalY = CONFIG.margin + CONFIG.pitchHeight / 2;
    
    for (const p of this.players) {
      if (p.team === oppTeam) {
        const dist = this.distToSegment(p.pos, this.ball.pos, { x: goalX, y: goalY });
        if (dist < CONFIG.playerRadius * 3) return false;
      }
    }
    return true;
  }

  distToSegment(p, a, b) {
    const l2 = (a.x - b.x)**2 + (a.y - b.y)**2;
    if (l2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
    let t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * (b.x - a.x)), p.y - (a.y + t * (b.y - a.y)));
  }

  updateHuman(dt, input) {
    const CONFIG = this.config;
    const human = this.players.find(p => p.team === 'home' && p.role === 'outfield' && p.index === 1);
    if (!human) return;

    this.humanStamina = human.stamina;
    const axes = input.axes();
    const sprinting = input.isSprinting() && human.stamina > 0.05;

    if (sprinting) human.stamina = Math.max(0, human.stamina - CONFIG.staminaDrain * dt);
    else human.stamina = Math.min(1.0, human.stamina + CONFIG.staminaRecovery * dt);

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

    const pad = CONFIG.playerRadius + 4;
    human.pos.x = Math.max(CONFIG.margin + pad, Math.min(CONFIG.margin + CONFIG.pitchWidth - pad, human.pos.x));
    human.pos.y = Math.max(CONFIG.margin + pad, Math.min(CONFIG.margin + CONFIG.pitchHeight - pad, human.pos.y));

    const distToBall = Math.hypot(this.ball.pos.x - human.pos.x, this.ball.pos.y - human.pos.y);
    const reach = CONFIG.playerRadius + CONFIG.ballRadius + 8;

    if (distToBall <= reach && human.firstTouchTimer <= 0 && human.kickCooldown <= 0) {
      if (input.take('shoot')) {
        const goalX = CONFIG.margin + CONFIG.pitchWidth;
        const goalY = CONFIG.margin + CONFIG.pitchHeight / 2;
        let angle = Math.atan2(goalY - this.ball.pos.y, goalX - this.ball.pos.x);
        angle += (Math.random() - 0.5) * 2 * CONFIG.aimErrorRadians;
        this.ball.kick(angle, CONFIG.shotSpeed);
        human.kickAt(angle, CONFIG.shotSpeed, CONFIG);
        this.updateCommentary('shot');
        return 'kick';
      } else if (input.take('pass')) {
        const target = this.pickPassTarget('home', human);
        const angle = target ? Math.atan2(target.pos.y - this.ball.pos.y, target.pos.x - this.ball.pos.x) : human.facing;
        this.ball.kick(angle, CONFIG.passSpeed);
        human.kickAt(angle, CONFIG.passSpeed, CONFIG);
        this.updateCommentary('pass');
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

      let nearest = null;
      let minDist = Infinity;
      for (const p of outfield) {
        const d = Math.hypot(p.pos.x - this.ball.pos.x, p.pos.y - this.ball.pos.y);
        if (d < minDist) {
          minDist = d;
          nearest = p;
        }
      }

      for (const p of teamPlayers) {
        p.step(dt, this);
        if (p.role === 'keeper') continue;

        // Skip human controlled player
        if (team === 'home' && p.index === 1) continue;

        const distToBall = Math.hypot(this.ball.pos.x - p.pos.x, this.ball.pos.y - p.pos.y);
        const reach = CONFIG.playerRadius + CONFIG.ballRadius + 10;

        if (distToBall <= reach && p === nearest && p.firstTouchTimer <= 0 && p.kickCooldown <= 0) {
          const oppGoalX = team === 'home' ? CONFIG.margin + CONFIG.pitchWidth : CONFIG.margin;
          const oppGoalY = pMidY;
          
          const attackingThird = team === 'home' ? 
            this.ball.pos.x > CONFIG.margin + CONFIG.pitchWidth * 0.66 : 
            this.ball.pos.x < CONFIG.margin + CONFIG.pitchWidth * 0.33;

          if (attackingThird || this.isGoalMouthClear(team)) {
            let angle = Math.atan2(oppGoalY - this.ball.pos.y, oppGoalX - this.ball.pos.x);
            angle += (Math.random() - 0.5) * 2 * CONFIG.aimErrorRadians;
            this.ball.kick(angle, CONFIG.shotSpeed);
            p.kickAt(angle, CONFIG.shotSpeed, CONFIG);
            this.updateCommentary('shot');
          } else {
            const target = this.pickPassTarget(team, p);
            const angle = target ? Math.atan2(target.pos.y - this.ball.pos.y, target.pos.x - this.ball.pos.x) : p.facing;
            this.ball.kick(angle, CONFIG.passSpeed);
            p.kickAt(angle, CONFIG.passSpeed, CONFIG);
            this.updateCommentary('pass');
          }
        }
      }
    }
  }

  step(dt) {
    const CONFIG = this.config;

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

    this.clock += dt;
    if (this.half === 1 && this.clock >= CONFIG.halfLength) {
      this.state = 'halfTime';
      this.stateTimer = 3.5;
      this.commentary = 'Half time whistle blows!';
      return;
    } else if (this.half === 2 && this.clock >= CONFIG.halfLength) {
      this.state = 'fullTime';
      this.stateTimer = 999;
      this.commentary = 'Full time whistle! What a fantastic match.';
      return;
    }

    this.ball.step(dt, CONFIG);
    this.aiStep(dt);

    // Keeper catch logic
    for (const p of this.players) {
      if (p.role === 'keeper' && p.kickCooldown <= 0) {
        const dist = Math.hypot(this.ball.pos.x - p.pos.x, this.ball.pos.y - p.pos.y);
        const ballSpeed = Math.hypot(this.ball.vel.x, this.ball.vel.y);
        if (dist < CONFIG.keeperReachPixels && ballSpeed > 50) {
          this.ball.vel.x = 0;
          this.ball.vel.y = 0;
          this.updateCommentary('save');
          
          // Throw to nearest defender
          const teammates = this.players.filter(t => t.team === p.team && t.role === 'outfield');
          let nearestDef = teammates[0];
          let minD = Infinity;
          for (const t of teammates) {
            const d = Math.hypot(t.pos.x - p.pos.x, t.pos.y - p.pos.y);
            if (d < minD) {
              minD = d;
              nearestDef = t;
            }
          }
          if (nearestDef) {
            const angle = Math.atan2(nearestDef.pos.y - p.pos.y, nearestDef.pos.x - p.pos.x);
            this.ball.kick(angle, CONFIG.passSpeed);
            p.kickAt(angle, CONFIG.passSpeed, CONFIG);
          }
        }
      }
    }

    const pLeft = CONFIG.margin;
    const pRight = CONFIG.margin + CONFIG.pitchWidth;
    const pMidY = CONFIG.margin + CONFIG.pitchHeight / 2;
    const goalTop = pMidY - CONFIG.goalWidth / 2;
    const goalBottom = pMidY + CONFIG.goalWidth / 2;

    if (this.ball.pos.y >= goalTop && this.ball.pos.y <= goalBottom) {
      if (this.ball.pos.x <= pLeft - 4) {
        this.score.away++;
        this.state = 'goal';
        this.stateTimer = 2.8;
        this.lastScorer = 'Wanderers Striker';
        this.lastScorerTeam = 'away';
        this.updateCommentary('goal');
        this.resetPositions();
        return;
      }
      if (this.ball.pos.x >= pRight + 4) {
        this.score.home++;
        this.state = 'goal';
        this.stateTimer = 2.8;
        this.lastScorer = 'Rally Forward';
        this.lastScorerTeam = 'home';
        this.updateCommentary('goal');
        this.resetPositions();
        return;
      }
    }

    const bRadius = CONFIG.ballRadius;
    if (this.ball.pos.y < CONFIG.margin + bRadius) {
      this.ball.pos.y = CONFIG.margin + bRadius;
      this.ball.vel.y *= -0.5;
    } else if (this.ball.pos.y > CONFIG.margin + CONFIG.pitchHeight - bRadius) {
      this.ball.pos.y = CONFIG.margin + CONFIG.pitchHeight - bRadius;
      this.ball.vel.y *= -0.5;
    }

    if (this.ball.pos.x < CONFIG.margin + bRadius && (this.ball.pos.y < goalTop || this.ball.pos.y > goalBottom)) {
      this.ball.pos.x = CONFIG.margin + bRadius + 20;
      this.ball.vel.x *= -0.4;
    } else if (this.ball.pos.x > CONFIG.margin + CONFIG.pitchWidth - bRadius && (this.ball.pos.y < goalTop || this.ball.pos.y > goalBottom)) {
      this.ball.pos.x = CONFIG.margin + CONFIG.pitchWidth - bRadius - 20;
      this.ball.vel.x *= -0.4;
    }
  }
}
