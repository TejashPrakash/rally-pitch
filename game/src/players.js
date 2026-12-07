export class Player {
  constructor(team, role, index, homeX, homeY, CONFIG, COLORS) {
    this.team = team; // 'home' or 'away'
    this.role = role; // 'keeper' or 'outfield'
    this.index = index;
    this.homeX = homeX;
    this.homeY = homeY;
    this.pos = { x: homeX, y: homeY };
    this.vel = { x: 0, y: 0 };
    this.stamina = 1.0;
    this.facing = team === 'home' ? 0 : Math.PI;
    this.kickCooldown = 0;
    this.colors = COLORS;
    this.config = CONFIG;
  }

  step(dt, match) {
    const CONFIG = match.config || this.config;
    const ball = match.ball;

    // Cooldown decrement
    if (this.kickCooldown > 0) {
      this.kickCooldown = Math.max(0, this.kickCooldown - dt);
    }

    // Target position calculation based on role and match state
    let targetX = this.homeX;
    let targetY = this.homeY;
    let isSprinting = false;

    const pMidX = CONFIG.margin + CONFIG.pitchWidth / 2;
    const pMidY = CONFIG.margin + CONFIG.pitchHeight / 2;
    const pLeft = CONFIG.margin;
    const pRight = CONFIG.margin + CONFIG.pitchWidth;

    if (this.role === 'keeper') {
      // Keeper tracks the ball's Y within its penalty box range
      const boxDepth = 55;
      const keeperX = this.team === 'home' ? pLeft + boxDepth : pRight - boxDepth;
      const minY = pMidY - CONFIG.goalWidth / 2 - 15;
      const maxY = pMidY + CONFIG.goalWidth / 2 + 15;
      
      targetX = keeperX;
      targetY = Math.max(minY, Math.min(maxY, ball.pos.y));
    } else {
      // Outfield AI
      // Check if this player is the nearest outfield player on their team to the ball
      const teammates = match.players.filter(p => p.team === this.team && p.role === 'outfield');
      let nearest = teammates[0];
      let minDist = nearest ? Math.hypot(nearest.pos.x - ball.pos.x, nearest.pos.y - ball.pos.y) : Infinity;

      for (const t of teammates) {
        const d = Math.hypot(t.pos.x - ball.pos.x, t.pos.y - ball.pos.y);
        if (d < minDist) {
          minDist = d;
          nearest = t;
        }
      }

      if (nearest === this) {
        // Chase ball directly
        targetX = ball.pos.x;
        targetY = ball.pos.y;
        // Sprint if far from ball and has stamina
        const distToBall = Math.hypot(targetX - this.pos.x, targetY - this.pos.y);
        if (distToBall > 90 && this.stamina > 0.15) {
          isSprinting = true;
        }
      } else {
        // Hold shape with offset toward ball position
        const ballOffsetX = (ball.pos.x - pMidX) * 0.18;
        const ballOffsetY = (ball.pos.y - pMidY) * 0.18;
        targetX = this.homeX + ballOffsetX;
        targetY = this.homeY + ballOffsetY;
      }
    }

    // Stamina drain and recovery
    if (isSprinting) {
      this.stamina = Math.max(0, this.stamina - CONFIG.staminaDrain * dt);
    } else {
      this.stamina = Math.min(1.0, this.stamina + CONFIG.staminaRecovery * dt);
    }

    const currentSpeed = CONFIG.playerSpeed * (isSprinting && this.stamina > 0.05 ? CONFIG.sprintMultiplier : 1.0);

    // Move toward target (steering/seeking)
    const dx = targetX - this.pos.x;
    const dy = targetY - this.pos.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 3) {
      const vx = (dx / dist) * currentSpeed;
      const vy = (dy / dist) * currentSpeed;
      // Smooth velocity interpolation
      this.vel.x += (vx - this.vel.x) * Math.min(1, dt * 10);
      this.vel.y += (vy - this.vel.y) * Math.min(1, dt * 10);
      this.facing = Math.atan2(dy, dx);
    } else {
      this.vel.x *= 0.8;
      this.vel.y *= 0.8;
    }

    // Apply movement
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;

    // Pitch boundaries clamping
    const pad = CONFIG.playerRadius + 5;
    this.pos.x = Math.max(CONFIG.margin + pad, Math.min(CONFIG.margin + CONFIG.pitchWidth - pad, this.pos.x));
    this.pos.y = Math.max(CONFIG.margin + pad, Math.min(CONFIG.margin + CONFIG.pitchHeight - pad, this.pos.y));
  }

  kickAt(targetAngle, speed, CONFIG) {
    if (this.kickCooldown > 0) return false;
    this.kickCooldown = CONFIG.kickCooldown;
    return true;
  }

  draw(ctx, CONFIG, COLORS) {
    const r = CONFIG.playerRadius;

    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);

    // 1. Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, r + 2, r * 0.8, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Stamina ring if below 0.5
    if (this.stamina < 0.5) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (this.stamina * 2));
      ctx.stroke();
    }

    // 3. Kit colors
    const primary = this.team === 'home' ? COLORS.homePrimary : COLORS.awayPrimary;
    const secondary = this.team === 'home' ? COLORS.homeSecondary : COLORS.awaySecondary;

    // Shorts
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(0, 4, r * 0.7, 0, Math.PI);
    ctx.fill();

    // Shirt (Body)
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Collar / Details
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -2, r * 0.5, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Player Number / Role letter
    ctx.fillStyle = secondary;
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = this.role === 'keeper' ? 'GK' : String(this.index);
    ctx.fillText(label, 0, 0);

    // Head
    ctx.fillStyle = '#fde047'; // Skin tone
    ctx.beginPath();
    ctx.arc(0, -r - 3, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Directional boot / facing indicator
    ctx.save();
    ctx.rotate(this.facing);
    ctx.fillStyle = secondary;
    ctx.fillRect(r - 2, -3, 6, 6);
    ctx.restore();

    // Faint name / role tag below
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '8px system-ui, sans-serif';
    ctx.fillText(`${this.team[0].toUpperCase()}${this.index}`, 0, r + 11);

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
