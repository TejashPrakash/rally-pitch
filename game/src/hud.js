export function drawHud(ctx, match, CONFIG, COLORS, width, height) {
  ctx.save();

  // Helper for rounded rectangles (supported everywhere)
  function drawRoundedRect(x, y, w, h, r, fillColor, strokeColor) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    if (strokeColor) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  const cx = width / 2;

  // 1. Top Centre Scoreboard Card
  const boardW = 340;
  const boardH = 68;
  const boardX = cx - boardW / 2;
  const boardY = 16;

  drawRoundedRect(boardX, boardY, boardW, boardH, 12, COLORS.uiBackground, 'rgba(255, 255, 255, 0.2)');

  // Team names and scores
  ctx.fillStyle = COLORS.homeSecondary;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('RALLY', boardX + 16, boardY + 22);

  ctx.fillStyle = COLORS.awaySecondary;
  ctx.textAlign = 'right';
  ctx.fillText('WANDERERS', boardX + boardW - 16, boardY + 22);

  // Score digits
  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score.home} - ${match.score.away}`, cx, boardY + 24);

  // Half indicator pill and Clock below score inside board
  const halfText = match.half === 1 ? '1ST HALF' : '2ND HALF';
  
  // Format MM:SS
  const totalSecs = Math.floor(match.clock);
  const mm = String(Math.floor(totalSecs / 60)).padStart(2, '0');
  const ss = String(Math.floor(totalSecs % 60)).padStart(2, '0');

  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`${halfText} · ${mm}:${ss}`, cx, boardY + 50);

  // 2. Commentary ticker line just under the scoreboard
  const tickerY = boardY + boardH + 10;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  ctx.fillRect(cx - 220, tickerY, 440, 22);
  drawRoundedRect(cx - 220, tickerY, 440, 22, 6, 'rgba(15, 23, 42, 0.75)', 'rgba(255, 255, 255, 0.1)');

  ctx.fillStyle = '#38bdf8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(match.commentary || 'Match underway at Rally Pitch...', cx, tickerY + 11);

  // 3. State Banners (Goal, Half Time, Full Time, Kick Off)
  if (match.state !== 'playing') {
    let bannerTitle = '';
    let bannerSub = '';

    if (match.state === 'kickoff') {
      bannerTitle = 'KICK OFF';
      bannerSub = match.half === 1 ? 'First half starting' : 'Second half starting';
    } else if (match.state === 'goal') {
      bannerTitle = 'GOAL!';
      bannerSub = match.lastScorer ? `${match.lastScorer} scores for ${match.lastScorerTeam.toUpperCase()}!` : 'Brilliant strike!';
    } else if (match.state === 'halfTime') {
      bannerTitle = 'HALF TIME';
      bannerSub = `Score: Rally ${match.score.home} - ${match.score.away} Wanderers`;
    } else if (match.state === 'fullTime') {
      bannerTitle = 'FULL TIME';
      const winner = match.score.home > match.score.away ? 'Rally wins!' : match.score.home < match.score.away ? 'Wanderers wins!' : 'It\'s a draw!';
      bannerSub = `Final: ${match.score.home} - ${match.score.away} — ${winner}`;
    }

    if (bannerTitle) {
      const bw = 460;
      const bh = 95;
      const bx = cx - bw / 2;
      const by = height / 2 - bh / 2 - 20;

      drawRoundedRect(bx, by, bw, bh, 16, 'rgba(8, 14, 20, 0.92)', 'rgba(255, 255, 255, 0.3)');

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bannerTitle, cx, by + 34);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(bannerSub, cx, by + 68);
    }
  }

  // 4. Bottom Left: Human Stamina Bar & Control Legend
  const stamX = 24;
  const stamY = height - 56;
  const barW = 180;
  const barH = 10;

  // Background panel for controls & stamina
  drawRoundedRect(stamX - 12, stamY - 28, barW + 28, 62, 10, COLORS.uiBackground, 'rgba(255, 255, 255, 0.15)');

  // Stamina label & bar
  ctx.fillStyle = COLORS.uiText;
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('YOU (STAMINA)', stamX, stamY - 20);

  // Stamina track
  drawRoundedRect(stamX, stamY - 2, barW, barH, 5, '#1e293b', null);

  // Stamina fill
  const humanStamina = match.humanStamina !== undefined ? match.humanStamina : 1.0;
  const fillW = Math.max(0, Math.min(barW, barW * humanStamina));
  const fillColor = humanStamina > 0.25 ? '#10b981' : '#ef4444';
  if (fillW > 0) {
    drawRoundedRect(stamX, stamY - 2, fillW, barH, 5, fillColor, null);
  }

  // Control legend line at bottom
  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('WASD move · SPACE pass · CLICK or J shoot · SHIFT sprint', stamX, height - 12);

  ctx.restore();
}
