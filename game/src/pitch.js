export function drawPitch(ctx, CONFIG, COLORS, t) {
  const { width, height } = ctx.canvas;
  const pLeft = CONFIG.margin;
  const pTop = CONFIG.margin;
  const pWidth = CONFIG.pitchWidth;
  const pHeight = CONFIG.pitchHeight;
  const pRight = pLeft + pWidth;
  const pBottom = pTop + pHeight;
  const pMidX = pLeft + pWidth / 2;
  const pMidY = pTop + pHeight / 2;

  // --- Helper Functions ---

  function drawStadium() {
    // Deep dark background for the whole world
    ctx.fillStyle = '#05080a';
    ctx.fillRect(0, 0, width, height);

    // Three tiered crowd bands
    const bands = [
      { color: '#0c1219', inset: 10 },
      { color: '#111922', inset: 25 },
      { color: '#16212d', inset: 40 }
    ];

    bands.forEach(band => {
      ctx.fillStyle = band.color;
      ctx.fillRect(band.inset, band.inset, width - band.inset * 2, height - band.inset * 2);
    });

    // Deterministic spectator specks
    const crowdColors = ['#e11d48', '#2563eb', '#d97706', '#059669', '#7c3aed', '#ffffff', '#94a3b8'];
    const spacing = 12;
    
    for (let y = 5; y < height; y += spacing) {
      for (let x = 5; x < width; x += spacing) {
        // Only draw specks if outside the pitch area (plus a small buffer)
        if (x > pLeft - 20 && x < pRight + 20 && y > pTop - 20 && y < pBottom + 20) continue;

        // Deterministic "random" selection based on coordinates
        const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const hash = Math.abs(seed) % 1;
        
        if (hash > 0.6) {
          const colorIdx = Math.floor(hash * 100) % crowdColors.length;
          // Subtle shimmer for the crowd
          const shimmer = Math.sin(t * 1.5 + x * 0.1 + y * 0.1);
          ctx.globalAlpha = 0.6 + shimmer * 0.2;
          ctx.fillStyle = crowdColors[colorIdx];
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    ctx.globalAlpha = 1.0;
  }

  function drawGrass() {
    const stripeWidth = 40;
    const numStripes = Math.ceil(pWidth / stripeWidth);

    for (let i = 0; i < numStripes; i++) {
      const x = pLeft + i * stripeWidth;
      const w = Math.min(stripeWidth, pRight - x);
      ctx.fillStyle = (i % 2 === 0) ? COLORS.grassLight : COLORS.grassDark;
      ctx.fillRect(x, pTop, w, pHeight);
    }
  }

  function drawMarkings() {
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Touchlines and Goal-lines
    ctx.strokeRect(pLeft, pTop, pWidth, pHeight);

    // Halfway line
    ctx.beginPath();
    ctx.moveTo(pMidX, pTop);
    ctx.lineTo(pMidX, pBottom);
    ctx.stroke();

    // Centre circle and spot
    ctx.beginPath();
    ctx.arc(pMidX, pMidY, CONFIG.centreCircleRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = COLORS.line;
    ctx.beginPath();
    ctx.arc(pMidX, pMidY, 4, 0, Math.PI * 2);
    ctx.fill();

    // Penalty Areas
    const penW = CONFIG.penaltyBoxWidth;
    const penH = CONFIG.penaltyBoxHeight;
    const penY = pMidY - penH / 2;

    // Left Penalty Box
    ctx.strokeRect(pLeft, penY, penW, penH);
    // Right Penalty Box
    ctx.strokeRect(pRight - penW, penY, penW, penH);

    // Six-yard Boxes
    const sixW = 60; // Approx 5.5m
    const sixH = CONFIG.goalWidth + 100; // Wider than goal
    const sixY = pMidY - sixH / 2;

    // Left Six-yard box
    ctx.strokeRect(pLeft, sixY, sixW, sixH);
    // Right Six-yard box
    ctx.strokeRect(pRight - sixW, sixY, sixW, sixH);

    // Penalty Spots
    const penDist = 110; // Approx 11m
    ctx.beginPath();
    ctx.arc(pLeft + penDist, pMidY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pRight - penDist, pMidY, 4, 0, Math.PI * 2);
    ctx.fill();

    // Penalty Arcs (D)
    const arcRadius = CONFIG.centreCircleRadius;
    // Left D
    ctx.beginPath();
    ctx.arc(pLeft + penDist, pMidY, arcRadius, -0.65, 0.65);
    ctx.stroke();
    // Right D
    ctx.beginPath();
    ctx.arc(pRight - penDist, pMidY, arcRadius, Math.PI - 0.65, Math.PI + 0.65);
    ctx.stroke();

    // Corner Arcs
    const cornerR = 15;
    // Top Left
    ctx.beginPath(); ctx.arc(pLeft, pTop, cornerR, 0, Math.PI / 2); ctx.stroke();
    // Bottom Left
    ctx.beginPath(); ctx.arc(pLeft, pBottom, cornerR, -Math.PI / 2, 0); ctx.stroke();
    // Top Right
    ctx.beginPath(); ctx.arc(pRight, pTop, cornerR, Math.PI / 2, Math.PI); ctx.stroke();
    // Bottom Right
    ctx.beginPath(); ctx.arc(pRight, pBottom, cornerR, Math.PI, Math.PI * 3 / 2); ctx.stroke();
  }

  function drawGoals() {
    const goalW = CONFIG.goalWidth;
    const goalD = CONFIG.goalDepth;
    const goalY = pMidY - goalW / 2;

    function drawGoal(x, isLeft) {
      const direction = isLeft ? -1 : 1;
      const mouthX = x;
      const backX = x + (goalD * direction);

      // 1. Shaded goal mouth
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.fillRect(isLeft ? backX : mouthX, goalY, goalD, goalW);

      // 2. Net mesh
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1;
      const netStep = 6;
      
      // Vertical net lines
      for (let nx = 0; nx <= goalD; nx += netStep) {
        ctx.beginPath();
        ctx.moveTo(mouthX + nx * direction, goalY);
        ctx.lineTo(mouthX + nx * direction, goalY + goalW);
        ctx.stroke();
      }
      // Horizontal net lines
      for (let ny = 0; ny <= goalW; ny += netStep) {
        ctx.beginPath();
        ctx.moveTo(mouthX, goalY + ny);
        ctx.lineTo(backX, goalY + ny);
        ctx.stroke();
      }

      // 3. Goal line (White)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(mouthX, goalY);
      ctx.lineTo(mouthX, goalY + goalW);
      ctx.stroke();

      // 4. Thick white posts and crossbar
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.lineCap = 'square';
      
      ctx.beginPath();
      // Top post
      ctx.moveTo(mouthX, goalY);
      ctx.lineTo(backX, goalY);
      // Bottom post
      ctx.moveTo(mouthX, goalY + goalW);
      ctx.lineTo(backX, goalY + goalW);
      // Back crossbar (which is vertical in this 2D top-down view)
      ctx.moveTo(backX, goalY);
      ctx.lineTo(backX, goalY + goalW);
      ctx.stroke();
    }

    drawGoal(pLeft, true);
    drawGoal(pRight, false);
  }

  // --- Execution ---
  drawStadium();
  drawGrass();
  drawMarkings();
  drawGoals();
}
