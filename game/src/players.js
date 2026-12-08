export class Player {
  constructor(team, role, index, homeX, homeY, CONFIG, COLORS) {
    this.team = team;
    this.role = role;
    this.index = index;
    this.homeX = homeX;
    this.homeY = homeY;
    this.pos = { x: homeX, y: homeY };
    this.vel = { x: 0, y: 0 };
    this.stamina = 1.0;
    this.facing = team === 'home' ? 0 : Math.PI;
    this.kickCooldown = 0;
    this.firstTouchTimer = 0;
    this.config = CONFIG;
    this.colors = COLORS;
  }

  step(dt, match) {
    const CONFIG = this.config;
    const ball = match.ball;

    // Decelerate cooldowns
    if (this.kickCooldown > 0) this.kickCooldown -= dt;
    if (this.firstTouchTimer > 0) this.firstTouchTimer -= dt;

    // First-touch timer logic: Detect if team gains possession
    const closest = nearestToBall(match.players, ball, this.team);
    const distToBall = Math.hypot(this.pos.x - ball.pos.x, this.pos.y - ball.pos.y);
    const hasPossession = distToBall < CONFIG.playerRadius + CONFIG.ballRadius + 12;

    if (hasPossession && match.lastPossessionTeam !== this.team) {
      this.firstTouchTimer = CONFIG.firstTouchSeconds || 0.12;
    }
    if (hasPossession) {
      match.lastPossessionTeam = this.team;
    }

    // AI Logic
    let targetX = this.homeX;
    let targetY = this.homeY;
    let isSprinting = false;

    const pMidY = CONFIG.margin + CONFIG.pitchHeight / 2;

    if (this.role === 'keeper') {
      // Position on the line between ball and goal centre
      const goalX = this.team === 'home' ? CONFIG.margin : CONFIG.margin + CONFIG.pitchWidth;
      const goalY = pMidY;
      
      const dx = ball.pos.x - goalX;
      const dy = ball.pos.y - goalY;
      const angle = Math.atan2(dy, dx);
      
      // Stay about 45 pixels out from goal centre
      const keeperDist = 45;
      targetX = goalX + Math.cos(angle) * keeperDist;
      targetY = goalY + Math.sin(angle) * keeperDist;

      // Keep within a reasonable box
      const boxW = CONFIG.penaltyBoxWidth || 180;
      if (this.team === 'home') {
        targetX = Math.min(CONFIG.margin + boxW * 0.7, targetX);
      } else {
        targetX = Math.max(CONFIG.margin + CONFIG.pitchWidth - boxW * 0.7, targetX);
      }
    } else {
      // Outfield AI
      const nearest = nearestToBall(match.players, ball, this.team);
      if (nearest === this) {
        // Pressing
        targetX = ball.pos.x;
        targetY = ball.pos.y;
        if (Math.hypot(targetX - this.pos.x, targetY - this.pos.y) > 90) {
          isSprinting = true;
        }
      } else {
        // Shape holding offset toward ball
        const pMidX = CONFIG.margin + CONFIG.pitchWidth / 2;
        const ballOffsetX = (ball.pos.x - pMidX) * 0.15;
        const ballOffsetY = (ball.pos.y - pMidY) * 0.15;
        targetX = this.homeX + ballOffsetX;
        targetY = this.homeY + ballOffsetY;
      }
    }

    // Stamina drain and recovery
    if (isSprinting && this.stamina > 0.05) {
      this.stamina = Math.max(0, this.stamina - CONFIG.staminaDrain * dt);
    } else {
      this.stamina = Math.min(1.0, this.stamina + CONFIG.staminaRecovery * dt);
      if (this.stamina < 0.05) isSprinting = false;
    }

    // Movement physics
    const speed = CONFIG.playerSpeed * (isSprinting ? CONFIG.sprintMultiplier : 1.0);
    const dx = targetX - this.pos.x;
    const dy = targetY - this.pos.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 4) {
      const vx = (dx / dist) * speed;
      const vy = (dy / dist) * speed;
      this.vel.x += (vx - this.vel.x) * Math.min(1, dt * 10);
      this.vel.y += (vy - this.vel.y) * Math.min(1, dt * 10);
      this.facing = Math.atan2(this.vel.y, this.vel.x);
    } else {
      this.vel.x *= 0.8;
      this.vel.y *= 0.8;
    }

    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;

    // Bound clamping
    const pad = CONFIG.playerRadius + 5;
    this.pos.x = Math.max(CONFIG.margin + pad, Math.min(CONFIG.margin + CONFIG.pitchWidth - pad, this.pos.x));
    this.pos.y = Math.max(CONFIG.margin + pad, Math.min(CONFIG.margin + CONFIG.pitchHeight - pad, this.pos.y));
  }

  kickAt(angle, speed, CONFIG) {
    if (this.kickCooldown > 0) return false;
    this.kickCooldown = CONFIG.kickCooldown;
    return true;
  }

  draw(ctx) {
    const r = this.config.playerRadius;
    const primary = this.team === 'home' ? this.colors.homePrimary : this.colors.awayPrimary;
    const secondary = this.team === 'home' ? this.colors.homeSecondary : this.colors.awaySecondary;
    const skin = '#fcd34d';

    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 0.9, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stamina ring
    ctx.strokeStyle = this.stamina < 0.3 ? '#ef4444' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * this.stamina));
    ctx.stroke();

    // Footballer drawing (approx 34px tall)
    // Feet/Boots (y=0)
    ctx.fillStyle = '#111827';
    ctx.fillRect(-7, -2, 5, 3); // Left boot
    ctx.fillRect(2, -2, 5, 3);  // Right boot

    // Shorts
    ctx.fillStyle = secondary;
    ctx.fillRect(-8, -9, 16, 7);

    // Shirt (Torso)
    ctx.fillStyle = primary;
    ctx.fillRect(-9, -24, 18, 15);

    // Shoulders & Sleeve bands
    ctx.fillRect(-11, -24, 22, 5); // Shoulders
    ctx.fillStyle = secondary;
    ctx.fillRect(-11, -22, 3, 3); // Left band
    ctx.fillRect(8, -22, 3, 3);  // Right band

    // Neck
    ctx.fillStyle = skin;
    ctx.fillRect(-2, -26, 4, 2);

    // Head
    ctx.beginPath();
    ctx.arc(0, -30, 5, 0, Math.PI * 2);
    ctx.fill();

    // Shirt Number
    ctx.fillStyle = secondary;
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.role === 'keeper' ? 'GK' : this.index, 0, -13);

    // Direction marker (triangle)
    ctx.save();
    ctx.rotate(this.facing);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(r + 3, 0);
    ctx.lineTo(r - 2, -4);
    ctx.lineTo(r - 2, 4);
    ctx.fill();
    ctx.restore();

    // Name tag
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '9px sans-serif';
    ctx.textAlign = 'center';
    const name = this.team === 'home' ? 'Rally' : 'Wander';
    ctx.fillText(`${name} ${this.index}`, 0, 16);

    ctx.restore();
  }
}

export function nearestToBall(players, ball, team) {
  const filtered = players.filter(p => p.team === team && p.role === 'outfield');
  if (filtered.length === 0) return null;

  let nearest = filtered[0];
  let minDist = Math.hypot(nearest.pos.x - ball.pos.x, nearest.pos.y - ball.pos.y);

  for (let i = 1; i < filtered.length; i++) {
    const p = filtered[i];
    const dist = Math.hypot(p.pos.x - ball.pos.x, p.pos.y - ball.pos.y);
    if (dist < minDist) {
      minDist = dist;
      nearest = p;
    }
  }
  return nearest;
}
