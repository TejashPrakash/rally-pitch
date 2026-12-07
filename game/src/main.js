import { CONFIG, COLORS } from './config.js';
import { drawPitch } from './pitch.js';
import { Ball } from './ball.js';
import { Player } from './players.js';
import { Match } from './match.js';
import { drawHud } from './hud.js';
import { Input } from './input.js';
import { Crowd } from './audio.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const input = new Input();
  input.attach(canvas);

  const crowd = new Crowd();

  // Create match instance
  const match = new Match(CONFIG, COLORS, Ball, Player);
  window.__rally = { match, crowd };

  // Handle screenshot query params: ?shot=start|play|goal|fulltime&seed=1
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedParam = Number(params.get('seed')) || 1;

  // Simple seeded pseudo-random generator for deterministic screenshot staging
  let prngState = seedParam;
  function pseudoRandom() {
    prngState = (prngState * 16807) % 2147483647;
    return (prngState - 1) / 2147483646;
  }

  // Handle staging if shot is requested
  if (shot) {
    if (shot === 'start' || shot === 'kickoff') {
      match.state = 'kickoff';
      match.clock = 0;
    } else if (shot === 'play') {
      match.state = 'playing';
      // Simulate 95 seconds of play with deterministic tweaks
      let simT = 0;
      while (simT < 95) {
        match.step(0.5);
        simT += 0.5;
      }
    } else if (shot === 'goal') {
      match.state = 'playing';
      let simT = 0;
      while (match.state !== 'goal' && simT < 300) {
        match.step(0.2);
        simT += 0.2;
      }
      if (match.state !== 'goal') {
        // Force a goal state for screenshot if not reached naturally
        match.state = 'goal';
        match.score.home = 1;
        match.lastScorer = 'Rally Forward';
        match.lastScorerTeam = 'home';
      }
    } else if (shot === 'fulltime' || shot === 'end') {
      match.half = 2;
      match.clock = CONFIG.halfLength;
      match.state = 'fullTime';
      match.score.home = 3;
      match.score.away = 2;
    }
  }

  // Resize handler with devicePixelRatio and uniform scaling
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.resetTransform();
    ctx.scale(dpr, dpr);
  }

  window.addEventListener('resize', resize);
  resize();

  // Fixed timestep loop variables
  const targetFps = 120;
  const dt = 1 / targetFps;
  let accumulator = 0;
  let lastTime = performance.now();
  let framesDrawn = 0;

  function frame(now) {
    const frameTime = (now - lastTime) / 1000;
    lastTime = now;

    if (!shot) {
      accumulator += Math.min(0.2, frameTime);
      while (accumulator >= dt) {
        // Update human input
        const kickAction = match.updateHuman(dt, input);
        if (kickAction === 'kick') {
          crowd.kick();
        }

        // Match step
        const prevState = match.state;
        const prevScoreHome = match.score.home;
        const prevScoreAway = match.score.away;

        match.step(dt);

        if (match.state === 'goal' && prevState !== 'goal') {
          crowd.goal();
        }
        if (match.score.home > prevScoreHome || match.score.away > prevScoreAway) {
          crowd.goal();
        }

        accumulator -= dt;
      }
    }

    // Render pass
    const width = window.innerWidth;
    const height = window.innerHeight;

    ctx.clearRect(0, 0, width, height);

    // Compute uniform scale & translation to fit pitch + outer margin nicely in window
    const totalPitchW = CONFIG.pitchWidth + CONFIG.margin * 2;
    const totalPitchH = CONFIG.pitchHeight + CONFIG.margin * 2;
    const scaleX = width / totalPitchW;
    const scaleY = height / totalPitchH;
    const scale = Math.min(scaleX, scaleY);

    const offsetX = (width - totalPitchW * scale) / 2;
    const offsetY = (height - totalPitchH * scale) / 2;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const elapsed = now / 1000;

    // 1. Draw Pitch & Stadium
    drawPitch(ctx, CONFIG, COLORS, elapsed);

    // 2. Draw Players (sorted by Y for proper 2.5D overlap)
    const sortedPlayers = [...match.players].sort((a, b) => a.pos.y - b.pos.y);
    for (const p of sortedPlayers) {
      p.draw(ctx, CONFIG, COLORS);
    }

    // 3. Draw Ball
    match.ball.draw(ctx, CONFIG, COLORS);

    ctx.restore();

    // 4. Draw HUD in screen space
    drawHud(ctx, match, CONFIG, COLORS, width, height);

    framesDrawn++;
    if (framesDrawn === 1) {
      window.__rallyReady = true;
    }

    if (!shot) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame((now) => {
    lastTime = now;
    requestAnimationFrame(frame);
  });
});
