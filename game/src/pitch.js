export function drawPitch(ctx, CONFIG, COLORS, t) {
  const canvas = ctx.canvas;
  const width = canvas.width;
  const height = canvas.height;

  // 1. Stadium background / stands
  ctx.fillStyle = '#080e14';
  ctx.fillRect(0, 0, width, height);

  // Stadium outer concourse & tiered stand bands
  const bandColors = ['#131c27', '#1a2636', '#223247'];
  const standMargin = Math.max(15, CONFIG.margin - 45);
  
  for (let i = 2; i >= 0; i--) {
    const inset = standMargin - i * 14;
    ctx.fillStyle = bandColors[i];
    ctx.fillRect(inset, inset, width - inset * 2, height - inset * 2);
  }

  // Deterministic crowd specks in stands
  const speckCols = ['#ef4444', '#3b82f6', '#eab308', '#ffffff', '#a855f7', '#22c55e'];
  const totalStandsWidth = width - standMargin * 2;
  const totalStandsHeight = height - standMargin * 2;
  
  // Use a pseudo-random generator based on fixed offsets
  for (let y = standMargin + 6; y < height - standMargin; y += 12) {
    for (let x = standMargin + 6; x < width - standMargin; x += 14) {
      // Skip inner pitch area
      if (
        x >= CONFIG.margin - 10 && x <= width - CONFIG.margin + 10 &&
        y >= CONFIG.margin - 10 && y <= height - CONFIG.margin + 10
      ) {
        continue;
      }
      // Deterministic hash based on coords
      const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const index = Math.floor(Math.abs(seed) * 100) % speckCols.length;
      
      // Tiny shimmer effect using t
      const shimmer = Math.sin(t * 2 + x + y);
      if (shimmer > 0.3) {
        ctx.fillStyle = speckCols[index];
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Pitch boundaries
  const pLeft = CONFIG.margin;
  const pTop = CONFIG.margin;
  const pWidth = CONFIG.pitchWidth;
  const pHeight = CONFIG.pitchHeight;
  const pRight = pLeft + pWidth;
  const pBottom = pTop + pHeight;
  const pMidX = pLeft + pWidth / 2;
  const pMidY = pTop + pHeight / 2;

  // 2. Mown grass with alternating vertical stripes
  const stripeWidth = 28;
  const numStripes = Math.ceil(pWidth / stripeWidth);
  
  for (let i = 0; i < numStripes; i++) {
    const sx = pLeft + i * stripeWidth;
    const sw = Math.min(stripeWidth, pRight - sx);
    ctx.fillStyle = (i % 2 === 0) ? COLORS.grassLight : COLORS.grassDark;
    ctx.fillRect(sx, pTop, sw, pHeight);
  }

  // Goal mouth shadow/darkening
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  const boxW = CONFIG.penaltyBoxWidth;
  const boxH = CONFIG.penaltyBoxHeight;
  const boxTop = pMidY - boxH / 2;
  ctx.fillRect(pLeft, boxTop, boxW, boxH);
  ctx.fillRect(pRight - boxW, boxTop, boxW, boxH);

  // 3. Pitch markings (White lines)
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 3;
  ctx.fillStyle = COLORS.line;

  // Outer touchline / boundary
  ctx.strokeRect(pLeft, pTop, pWidth, pHeight);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(pMidX, pTop);
  ctx.lineTo(pMidX, pBottom);
  ctx.stroke();

  // Centre circle & spot
  ctx.beginPath();
  ctx.arc(pMidX, pMidY, CONFIG.centreCircleRadius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(pMidX, pMidY, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes (Both ends)
  // Left penalty box
  ctx.strokeRect(pLeft, boxTop, boxW, boxH);
  // Right penalty box
  ctx.strokeRect(pRight - boxW, boxTop, boxW, boxH);

  // Six-yard boxes (Goal areas)
  const sixYardW = 60;
  const sixYardH = 150;
  const sixYardTop = pMidY - sixYardH / 2;
  // Left six-yard box
  ctx.strokeRect(pLeft, sixYardTop, sixYardW, sixYardH);
  // Right six-yard box
  ctx.strokeRect(pRight - sixYardW, sixYardTop, sixYardW, sixYardH);

  // Penalty spots
  const penDistFromGoal = 110;
  // Left penalty spot
  ctx.beginPath();
  ctx.arc(pLeft + penDistFromGoal, pMidY, 3, 0, Math.PI * 2);
  ctx.fill();
  // Right penalty spot
  ctx.beginPath();
  ctx.arc(pRight - penDistFromGoal, pMidY, 3, 0, Math.PI * 2);
  ctx.fill();

  // D-arcs outside penalty boxes
  const arcRadius = 70;
  // Left D-arc (facing right)
  ctx.beginPath();
  ctx.arc(pLeft + penDistFromGoal, pMidY, arcRadius, -Math.PI / 2.5, Math.PI / 2.5);
  ctx.stroke();
  // Right D-arc (facing left)
  ctx.beginPath();
  ctx.arc(pRight - penDistFromGoal, pMidY, arcRadius, Math.PI - Math.PI / 2.5, Math.PI + Math.PI / 2.5);
  ctx.stroke();

  // Corner arcs
  const cornerRadius = 16;
  // Top-left
  ctx.beginPath();
  ctx.arc(pLeft, pTop, cornerRadius, 0, Math.PI / 2);
  ctx.stroke();
  // Bottom-left
  ctx.beginPath();
  ctx.arc(pLeft, pBottom, cornerRadius, -Math.PI / 2, 0);
  ctx.stroke();
  // Top-right
  ctx.beginPath();
  ctx.arc(pRight, pTop, cornerRadius, Math.PI / 2, Math.PI);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.arc(pRight, pBottom, cornerRadius, Math.PI, Math.PI * 3 / 2);
  ctx.stroke();

  // 4. Goals and Net Mesh
  const goalW = CONFIG.goalWidth;
  const goalDepth = CONFIG.goalDepth;
  const goalTop = pMidY - goalW / 2;

  // Left Goal
  // Slightly darker shaded goal mouth
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fillRect(pLeft - goalDepth, goalTop, goalDepth, goalW);

  // Bright white net mesh inside goal box filling the goal depth
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1;
  for (let x = pLeft - goalDepth; x <= pLeft; x += 5) {
    ctx.beginPath();
    ctx.moveTo(x, goalTop);
    ctx.lineTo(x, goalTop + goalW);
    ctx.stroke();
  }
  for (let y = goalTop; y <= goalTop + goalW; y += 5) {
    ctx.beginPath();
    ctx.moveTo(pLeft - goalDepth, y);
    ctx.lineTo(pLeft, y);
    ctx.stroke();
  }

  // Two thick white posts and a crossbar drawn at the left end
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  // Top post to back
  ctx.moveTo(pLeft, goalTop);
  ctx.lineTo(pLeft - goalDepth, goalTop);
  // Bottom post to back
  ctx.moveTo(pLeft, goalTop + goalW);
  ctx.lineTo(pLeft - goalDepth, goalTop + goalW);
  // Back crossbar
  ctx.moveTo(pLeft - goalDepth, goalTop);
  ctx.lineTo(pLeft - goalDepth, goalTop + goalW);
  ctx.stroke();

  // Bright white goal line across the mouth
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(pLeft, goalTop);
  ctx.lineTo(pLeft, goalTop + goalW);
  ctx.stroke();

  // Right Goal
  // Slightly darker shaded goal mouth
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fillRect(pRight, goalTop, goalDepth, goalW);

  // Bright white net mesh inside goal box filling the goal depth
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1;
  for (let x = pRight; x <= pRight + goalDepth; x += 5) {
    ctx.beginPath();
    ctx.moveTo(x, goalTop);
    ctx.lineTo(x, goalTop + goalW);
    ctx.stroke();
  }
  for (let y = goalTop; y <= goalTop + goalW; y += 5) {
    ctx.beginPath();
    ctx.moveTo(pRight, y);
    ctx.lineTo(pRight + goalDepth, y);
    ctx.stroke();
  }

  // Two thick white posts and a crossbar drawn at the right end
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  // Top post to back
  ctx.moveTo(pRight, goalTop);
  ctx.lineTo(pRight + goalDepth, goalTop);
  // Bottom post to back
  ctx.moveTo(pRight, goalTop + goalW);
  ctx.lineTo(pRight + goalDepth, goalTop + goalW);
  // Back crossbar
  ctx.moveTo(pRight + goalDepth, goalTop);
  ctx.lineTo(pRight + goalDepth, goalTop + goalW);
  ctx.stroke();

  // Bright white goal line across the mouth
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(pRight, goalTop);
  ctx.lineTo(pRight, goalTop + goalW);
  ctx.stroke();
}
