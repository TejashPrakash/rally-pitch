export class Ball {
  constructor(x, y) {
    this.pos = { x, y };
    this.vel = { x: 0, y: 0 };
    this.travelled = 0;
  }

  step(dt, CONFIG) {
    // Apply friction (exponential decay per second)
    const frictionFactor = Math.pow(CONFIG.ballFriction, dt);
    this.vel.x *= frictionFactor;
    this.vel.y *= frictionFactor;

    const speed = Math.hypot(this.vel.x, this.vel.y);
    const stopThreshold = 6;
    if (speed < stopThreshold) {
      this.vel.x = 0;
      this.vel.y = 0;
    } else {
      // Accumulate distance travelled for pattern rotation
      this.travelled += speed * dt;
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

    // Trail dots (if speed > 300 px/s)
    if (speed > 300) {
      const angle = Math.atan2(this.vel.y, this.vel.x);
      for (let i = 1; i <= 3; i++) {
        ctx.save();
        const dist = i * 12;
        const tx = this.pos.x - Math.cos(angle) * dist;
        const ty = this.pos.y - Math.sin(angle) * dist;
        const alpha = 0.4 / (i * 1.2);
        const dotR = r * (1 - i * 0.2);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(tx, ty, Math.max(2, dotR), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Soft dark shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    const shadowScale = Math.min(1.4, 1 + speed * 0.0003);
    ctx.ellipse(this.pos.x + 2, this.pos.y + 4, r * shadowScale * 1.1, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw ball body and pattern
    ctx.save();
    ctx.translate(this.pos.x, this.pos.y);

    // White ball body
    ctx.fillStyle = COLORS.ball || '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Thin outline
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = '#000000';
    ctx.stroke();

    // Rotate pattern based on distance travelled
    ctx.rotate(this.travelled / r);

    // Bold dark pentagon
    ctx.fillStyle = COLORS.ballPattern || '#1e293b';
    ctx.beginPath();
    const pentR = r * 0.45;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = Math.cos(a) * pentR;
      const py = Math.sin(a) * pentR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Two curved dark seams
    ctx.strokeStyle = COLORS.ballPattern || '#1e293b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-r * 0.3, 0, r * 0.7, -Math.PI / 3, Math.PI / 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.3, 0, r * 0.7, Math.PI - Math.PI / 3, Math.PI + Math.PI / 3);
    ctx.stroke();

    ctx.restore();
  }
}
