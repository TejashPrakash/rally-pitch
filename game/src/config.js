export const COLORS = {
  background: '#0b131a',
  grassLight: '#1b4d3e',
  grassDark: '#143b2f',
  line: '#ffffff',
  goalPosts: '#f1f5f9',
  net: 'rgba(255, 255, 255, 0.15)',
  homePrimary: '#0f766e',
  homeSecondary: '#fdf8f6',
  awayPrimary: '#581c87',
  awaySecondary: '#fbbf24',
  ball: '#ffffff',
  ballPattern: '#1e293b',
  uiText: '#f8fafc',
  uiBackground: 'rgba(15, 23, 42, 0.85)'
};

export const CONFIG = {
  // pitch
  pitchWidth: 1120,
  pitchHeight: 700,
  margin: 90,
  centreCircleRadius: 92,
  penaltyBoxWidth: 180,
  penaltyBoxHeight: 330,
  goalWidth: 180,
  goalDepth: 34,

  // teams
  teamSize: 5,
  keepersCount: 1,
  outfieldCount: 4,
  playerRadius: 13,
  playerSpeed: 196,
  sprintMultiplier: 1.45,
  staminaDrain: 0.22,
  staminaRecovery: 0.12,
  aimErrorRadians: 0.06,
  keeperReachPixels: 62,
  firstTouchSeconds: 0.12,
  passLeadSeconds: 0.18,

  // ball
  ballRadius: 8,
  ballFriction: 0.86,
  passSpeed: 560,
  shotSpeed: 900,
  passRange: 260,
  kickCooldown: 0.35,

  // match
  halfLength: 180,
  halvesCount: 2
};
