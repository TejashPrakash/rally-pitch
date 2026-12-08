export class Ball {
  constructor(x, y) {
    this.pos = { x, y };
    this.vel = { x: 0, y: 0 };
    this.spin = 0;
  }

  step(dt, CONFIG) {
    // Apply friction (exponential decay per second)
    const frictionFactor = Math.pow(CONFIG.ballFriction, dt);
    this.vel.x *= frictionFactor;
    this.vel.y *= frictionFactor;

    const speed = Math.hypot(this.vel.x, this.vel.y);
    if (speed < 6) {
      this.vel.x = 0;
      this.vel.y = 0;
    } else {
      // Update rolling spin based on distance travelled
      this.spin += (speed * dt) / CONFIG.ballRadius;
    }

    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
  }

  kick(angle, speed) {
    this.vel.x = Math.cos(angle) * speed;
    this.vel.y = Math.sin(angle) * speed;
  }

  draw(ctx, CONFIG, COLORS) {
    const r = CONFIG.ballRadius;
    const speed = Math.hypot(this.vel.x, this.vel.y);

    // Trail of three fading white dots behind ball when speed > 300 px/s
    if (speed > 300) {
      ctx.save();
      const angle = Math.atan2(this.vel.y, this.vel.x);
      for (let i = 1; i <= 3; i++) {
        const trailDist = i * 12;
        const tx = this.pos.x - Math.cos(angle) * trailDist;
        const ty = this.pos.y - Math.sin(angle) * trailDist;
        const alpha = 0.4 / (i * 1.2);
        const dotR = r * (1 - i * 0.2);

        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(tx, ty, Math.max(2, dotR), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Soft dark shadow offset under the ball
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    const shadowScale = Math.min(1.4, 1 + speed * 0.0003);
    ctx.ellipse(this.pos.x + 2, this.pos.y + 7, r * shadowScale * 1.1, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Main ball body and rotating pattern
    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);

    // White base circle
    ctx.fillStyle = COLORS.ball;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Thin white outline
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    // Rotate pattern and seams as the ball travels/spins
    ctx.rotate(this.spin);

    // Bold dark pentagon in the middle
    ctx.fillStyle = COLORS.ballPattern;
    ctx.beginPath();
    const pentRadius = r * 0.42;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = Math.cos(a) * pentRadius;
      const py = Math.sin(a) * pentRadius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Two dark curved seams
    ctx.strokeStyle = COLORS.ballPattern;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-r * 0.3, 0, r * 0.7, -Math.PI / 3, Math.PI / 3);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(r * 0.3, 0, r * 0.7, Math.PI - Math.PI / 3, Math.PI + Math.PI / 3);
    ctx.stroke();

    ctx.restore();
  }
}
