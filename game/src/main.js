'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const lineup = [
  { number: 1, name: 'Niko Fen', role: 'GK', rating: 78 },
  { number: 4, name: 'Juno Hale', role: 'LB', rating: 75 },
  { number: 5, name: 'Tavi Rook', role: 'CB', rating: 81 },
  { number: 3, name: 'Mara Venn', role: 'CB', rating: 79 },
  { number: 2, name: 'Ivo Senn', role: 'RB', rating: 74 },
  { number: 6, name: 'Sola Renn', role: 'DM', rating: 80 },
  { number: 8, name: 'Kairo Vale', role: 'CM', rating: 83 },
  { number: 10, name: 'Elio Wren', role: 'AM', rating: 86 },
  { number: 11, name: 'Mira Sol', role: 'LW', rating: 82 },
  { number: 9, name: 'Arin Vale', role: 'ST', rating: 88 },
  { number: 7, name: 'Cato Lux', role: 'RW', rating: 81 },
];
const state = {
  view: 'manager',
  training: 'technique',
  trainingApplied: false,
  formation: 0,
  tactic: 'balanced',
  wins: 4,
  draws: 1,
  losses: 2,
  match: null,
};
const formations = ['4—3—3', '3—4—3'];
const keys = new Set();
const canvas = $('#pitch');
const ctx = canvas.getContext('2d');
const pitch = { width: 1000, height: 520, left: 38, top: 42, right: 962, bottom: 478 };
const shotMode = new URLSearchParams(location.search).get('shot');
let lastFrame = 0;
let toastTimer;

function renderLineup() {
  $('#squad-strip').innerHTML = lineup.slice(5).map((player) => `
    <article class="player-card">
      <div class="player-card-top"><span class="player-number">${String(player.number).padStart(2, '0')}</span><span class="player-role">${player.role}</span></div>
      <strong>${player.name}</strong>
      <div class="player-rating"><span>FORM</span><b>${player.rating}</b></div>
      <div class="rating-bar"><i style="width:${player.rating}%"></i></div>
    </article>
  `).join('');
}

function setView(name) {
  state.view = name;
  $$('.view').forEach((view) => view.classList.toggle('active', view.id === `${name}-view`));
  $$('.rail-link').forEach((link) => link.classList.toggle('active', link.dataset.view === name && !link.dataset.scroll));
  if (name === 'match') {
    resizePitch();
    drawPitch();
  }
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function makePlayer(team, id, x, y, role, number, name) {
  return { team, id, x, y, homeX: x, homeY: y, role, number, name, pace: role === 'ST' ? 1.08 : 1 };
}

function createMatch(preview = false) {
  const homeCoords = [
    [78, 260], [210, 105], [214, 205], [214, 315], [210, 415],
    [365, 155], [382, 260], [365, 365], [585, 130], [628, 260], [585, 390],
  ];
  if (state.formation === 1) {
    homeCoords[1] = [340, 95];
    homeCoords[2] = [220, 205];
    homeCoords[3] = [220, 315];
    homeCoords[4] = [340, 425];
    homeCoords[5] = [440, 120];
    homeCoords[6] = [420, 260];
    homeCoords[7] = [440, 380];
    homeCoords[8] = [630, 140];
    homeCoords[9] = [650, 260];
    homeCoords[10] = [630, 380];
  }
  const awayCoords = [
    [922, 260], [790, 105], [786, 205], [786, 315], [790, 415],
    [635, 155], [618, 260], [635, 365], [415, 130], [372, 260], [415, 390],
  ];
  const home = homeCoords.map(([x, y], i) => makePlayer('home', i, x, y, lineup[i].role, lineup[i].number, lineup[i].name));
  const awayRoster = [
    ['GK', 1, 'Oren Voss'], ['LB', 3, 'Lio March'], ['CB', 4, 'Senn Kade'], ['CB', 5, 'Orla Finch'],
    ['RB', 2, 'Pax Vero'], ['DM', 6, 'Vera Quill'], ['CM', 8, 'Nell Raye'], ['AM', 10, 'Ash Venn'],
    ['LW', 11, 'Zev Mora'], ['ST', 9, 'Rin Sable'], ['RW', 7, 'Sol Kest'],
  ];
  const away = awayCoords.map(([x, y], i) => makePlayer('away', i, x, y, ...awayRoster[i]));
  const match = {
    home, away, controlled: 9, clock: 0, homeScore: 0, awayScore: 0,
    pulse: state.trainingApplied && state.training === 'chemistry' ? 30 : 18,
    pulseBoost: 0, time: 0, lastAwayShot: -14, lastAction: 0, tactic: state.tactic,
    paused: false, finished: false, shotCount: 0, fx: [],
    message: 'YOU’RE ON THE BALL. FIND THE SPACE.', event: 'READ THE RUN',
    eventCopy: 'Vesper’s back line is drifting. Switch the play, then attack the gap.',
    ball: { x: 628, y: 260, vx: 0, vy: 0, owner: 'home', ownerId: 9, receiver: null, shotTeam: null, travel: 0 },
    preview,
  };
  if (preview) {
    match.clock = 68.5;
    match.homeScore = 1;
    match.pulse = 60;
    match.ball.x = 752;
    match.ball.y = 236;
    match.home[9].x = 735;
    match.home[9].y = 252;
    match.home[10].x = 680;
    match.home[10].y = 345;
    match.away[2].x = 790;
    match.away[2].y = 221;
    match.away[3].x = 815;
    match.away[3].y = 308;
    match.away[0].y = 268;
    match.message = 'PULSE READY. ONE RUN CAN BREAK THE LINE.';
    match.event = 'THE WINDOW IS OPEN';
    match.eventCopy = 'Their keeper is leaning near post. Take one touch, then bend it far.';
  }
  return match;
}

function setTraining(name) {
  state.training = name;
  $$('.training-option').forEach((button) => button.classList.toggle('selected', button.dataset.training === name));
}

function applyTraining() {
  state.trainingApplied = true;
  const labels = {
    technique: 'FIRST TOUCH APPLIED · FINISHING EDGE +8%',
    press: 'RELENTLESS PRESS APPLIED · RECOVERY SPEED +10%',
    chemistry: 'TEAM RESONANCE APPLIED · PULSE STARTS 20% FULL',
  };
  $('#training-status').innerHTML = `<span>●</span> ${labels[state.training]}`;
  $('#apply-training').innerHTML = 'SESSION LOCKED IN <span>✓</span>';
  $('#apply-training').classList.add('applied');
  showToast('Training complete. The edge is yours tonight.');
}

function startMatch(preview = false) {
  state.match = createMatch(preview);
  $('#pause-overlay').classList.remove('show');
  $('#goal-flash').classList.remove('show');
  setView('match');
  updateMatchHud();
}

function updateMatchHud() {
  const m = state.match;
  if (!m) return;
  $('#home-score').textContent = m.homeScore;
  $('#away-score').textContent = m.awayScore;
  const mins = Math.min(90, Math.floor(m.clock));
  const secs = Math.floor((m.clock % 1) * 60);
  $('#match-clock').textContent = `${String(mins).padStart(2, '0')}′ ${String(secs).padStart(2, '0')}″`;
  $('#pulse-value').textContent = Math.floor(m.pulse);
  $('#pulse-fill').style.width = `${Math.min(100, m.pulse / 60 * 100)}%`;
  $('#pulse-live').textContent = m.pulse >= 60 ? 'READY' : 'BUILDING';
  $('#pulse-live').classList.toggle('ready', m.pulse >= 60);
  $('#pulse-button').classList.toggle('ready', m.pulse >= 60);
  $('#match-message').textContent = m.message;
  $('#event-title').textContent = m.event;
  $('#event-copy').textContent = m.eventCopy;
}

function setTactic(name) {
  state.tactic = name;
  if (state.match) state.match.tactic = name;
  $$('.tactic-option').forEach((button) => button.classList.toggle('active', button.dataset.tactic === name));
  const notes = {
    balanced: ['READ THE RUN', 'Vesper’s back line is drifting. Switch the play, then attack the gap.'],
    press: ['TURN UP THE HEAT', 'The front line is hunting as one. Win the second ball and go again.'],
    counter: ['LET THEM COME', 'Stay compact, then send the first pass into the space behind.'],
  };
  if (state.match) {
    [state.match.event, state.match.eventCopy] = notes[name];
    updateMatchHud();
  }
}

function drawPitch() {
  if (!ctx || !state.match) return;
  const m = state.match;
  const w = pitch.width;
  const h = pitch.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#23563d';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(11,36,29,.07)' : 'rgba(207,255,194,.035)';
    ctx.fillRect(i * w / 10, 0, w / 10, h);
  }
  const { left, top, right, bottom } = pitch;
  const fieldWidth = right - left;
  const fieldHeight = bottom - top;
  ctx.strokeStyle = 'rgba(232,255,233,.63)';
  ctx.lineWidth = 2;
  ctx.strokeRect(left, top, fieldWidth, fieldHeight);
  ctx.beginPath();
  ctx.moveTo(w / 2, top);
  ctx.lineTo(w / 2, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 67, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(235,255,236,.72)';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const side of ['left', 'right']) {
    const x = side === 'left' ? left : right - 148;
    ctx.strokeRect(x, h / 2 - 102, 148, 204);
    ctx.strokeRect(side === 'left' ? left : right - 62, h / 2 - 54, 62, 108);
    const goalX = side === 'left' ? left - 12 : right;
    ctx.fillStyle = 'rgba(230,246,236,.12)';
    ctx.fillRect(goalX, h / 2 - 42, 12, 84);
    ctx.strokeRect(goalX, h / 2 - 42, 12, 84);
    ctx.beginPath();
    ctx.arc(side === 'left' ? left + 102 : right - 102, h / 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(230,246,236,.22)';
  ctx.beginPath();
  ctx.arc(left + 148, h / 2, 56, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(right - 148, h / 2, 56, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();

  if (m.pulseBoost > 0) {
    ctx.save();
    ctx.globalAlpha = .12 + .1 * Math.sin(m.time * 14);
    ctx.strokeStyle = '#a48aff';
    ctx.lineWidth = 9;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(500 + i * 44, 50);
      ctx.lineTo(420 + i * 44, 470);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPlayers(m.away, '#fa816e', '#481f30', m.controlled, m);
  drawPlayers(m.home, '#76f2cf', '#12383b', m.controlled, m);
  drawEffects(m);
  drawBall(m);
}

function drawPlayers(players, fill, outline, controlled, m) {
  for (const player of players) {
    const isControlled = player.team === 'home' && player.id === controlled;
    const isCarrier = m.ball.owner === player.team && m.ball.ownerId === player.id;
    if (isControlled) {
      ctx.beginPath();
      ctx.arc(player.x, player.y, 22 + Math.sin(m.time * 5) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,.72)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (isCarrier) {
      ctx.beginPath();
      ctx.arc(player.x, player.y, 18, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245,205,121,.8)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 4, 12, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(4,13,16,.28)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(player.x, player.y, isControlled ? 13 : 11, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = outline;
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.font = '800 9px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), player.x, player.y + .5);
    if (isControlled || isCarrier || player.role === 'GK') {
      ctx.font = '700 8px Segoe UI, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.fillText(player.name.toUpperCase(), player.x, player.y - 20);
    }
  }
}

function drawBall(m) {
  const ball = m.ball;
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 4, 7, 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,.33)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#fff6db';
  ctx.fill();
  ctx.strokeStyle = '#6e785d';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 2, 0, Math.PI * 2);
  ctx.fillStyle = '#465750';
  ctx.fill();
}

function drawEffects(m) {
  for (const effect of m.fx) {
    const life = Math.max(0, effect.life / effect.maxLife);
    ctx.globalAlpha = life;
    ctx.beginPath();
    ctx.arc(effect.x, effect.y, effect.radius * (1.3 - life), 0, Math.PI * 2);
    ctx.strokeStyle = effect.color;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function nearest(players, x, y, predicate = () => true) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of players) {
    if (!predicate(player)) continue;
    const distance = Math.hypot(player.x - x, player.y - y);
    if (distance < bestDistance) { best = player; bestDistance = distance; }
  }
  return { player: best, distance: bestDistance };
}

function takePossession(team, player) {
  const m = state.match;
  if (!m || !player) return;
  m.ball.owner = team;
  m.ball.ownerId = player.id;
  m.ball.receiver = null;
  m.ball.vx = 0;
  m.ball.vy = 0;
  m.ball.shotTeam = null;
  m.ball.travel = 0;
  m.message = team === 'home' ? 'ON THE BALL. MAKE THE NEXT MOVE.' : 'VESPER HAVE IT. STEP IN AND WIN IT BACK.';
}

function releaseBall(player, targetX, targetY, speed, shotTeam = null, receiver = null) {
  const ball = state.match.ball;
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const distance = Math.max(1, Math.hypot(dx, dy));
  ball.x = player.x + (player.team === 'home' ? 14 : -14);
  ball.y = player.y;
  ball.vx = dx / distance * speed;
  ball.vy = dy / distance * speed;
  ball.owner = null;
  ball.ownerId = null;
  ball.receiver = receiver;
  ball.shotTeam = shotTeam;
  ball.travel = 0;
}

function passBall() {
  const m = state.match;
  const carrier = m.ball.owner === 'home' ? m.home.find((player) => player.id === m.ball.ownerId) : null;
  const user = m.home[m.controlled];
  if (!carrier) {
    const close = nearest(m.home, m.ball.x, m.ball.y);
    if (close.distance < 44) {
      takePossession('home', close.player);
      m.message = 'YOU HAVE THE BALL. SPACE TO PLAY IT.';
      return;
    }
    if (m.ball.owner === 'away' && Math.hypot(user.x - m.ball.x, user.y - m.ball.y) < 70 && m.time - m.lastAction > .55) {
      takePossession('home', user);
      m.lastAction = m.time;
      m.pulse = Math.min(60, m.pulse + 8);
      m.message = 'CLEAN INTERCEPTION. TURN UPFIELD.';
      m.event = 'THE MOMENT SHIFTS';
      m.eventCopy = 'You read the pass before it left the boot. Go straight at them.';
      return;
    }
    m.message = 'GET CLOSER TO THE BALL TO TAKE CONTROL.';
    return;
  }
  if (carrier.id !== user.id) {
    takePossession('home', user);
    m.message = 'SWITCHED TO YOUR CAPTAIN. NOW PICK THE PASS.';
    return;
  }
  if (m.time - m.lastAction < .28) return;
  const options = m.home.filter((player) => player.id !== carrier.id && player.role !== 'GK');
  const target = nearest(options, carrier.x + 110, carrier.y, (player) => player.x > carrier.x - 45).player || nearest(options, carrier.x, carrier.y).player;
  if (!target) return;
  releaseBall(carrier, target.x, target.y, 510, null, target.id);
  m.pulse = Math.min(60, m.pulse + 9);
  m.lastAction = m.time;
  m.message = `PASS TO ${target.name.toUpperCase()}. KEEP THE RHYTHM.`;
  m.event = 'A THREAD THROUGH TRAFFIC';
  m.eventCopy = `${target.name} is free between the lines. Move into the channel for the return.`;
}

function shootBall(targetY) {
  const m = state.match;
  const user = m.home[m.controlled];
  const carrier = m.ball.owner === 'home' ? m.home.find((player) => player.id === m.ball.ownerId) : null;
  if (!carrier || carrier.id !== user.id) {
    passBall();
    return;
  }
  if (m.time - m.lastAction < .4) return;
  const aimY = Number.isFinite(targetY) ? Math.max(218, Math.min(302, targetY)) : (m.shotCount % 2 ? 296 : 224);
  const finishBoost = state.trainingApplied && state.training === 'technique' ? 95 : 0;
  const shotSpeed = 690 + finishBoost + (m.pulseBoost > 0 ? 260 : 0);
  releaseBall(carrier, 990, aimY, shotSpeed, 'home');
  m.shotCount++;
  m.lastAction = m.time;
  m.message = m.pulseBoost > 0 ? 'PULSE SHOT! WATCH THE FAR CORNER.' : 'SHOT AWAY. FOLLOW THE REBOUND.';
  m.event = m.pulseBoost > 0 ? 'THE PULSE BREAKS THROUGH' : 'MAKE THE KEEPER MOVE';
  m.eventCopy = m.pulseBoost > 0 ? 'A run powered by the whole team. The finish is yours.' : 'Aim with the mouse at the far side of the goal for a better angle.';
  m.pulseBoost = Math.max(0, m.pulseBoost - .7);
}

function activatePulse() {
  const m = state.match;
  if (!m || m.pulse < 60 || m.pulseBoost > 0) {
    if (m) m.message = m.pulse < 60 ? 'BUILD PULSE WITH PASSES AND INTERCEPTIONS.' : 'PULSE BREAK IS ALREADY ACTIVE.';
    return;
  }
  m.pulse = 0;
  m.pulseBoost = 7;
  m.message = 'PULSE BREAK! TAKE THE RUN BEFORE THE LIGHT FADES.';
  m.event = 'PULSE BREAK IGNITED';
  m.eventCopy = 'Your midfield and front line move as one. Drive at the last defender.';
  addEffect(m.ball.x, m.ball.y, '#c2a8ff', 90);
}

function addEffect(x, y, color, radius = 48) {
  state.match.fx.push({ x, y, color, radius, life: .65, maxLife: .65 });
}

function scoreGoal(team) {
  const m = state.match;
  if (team === 'home') {
    m.homeScore++;
    m.pulse = Math.min(60, m.pulse + 15);
    m.message = 'GOAL! THE NORTHSTAR END IS ON ITS FEET.';
    m.event = 'AURORA PARK ERUPTS';
    m.eventCopy = 'That run was trained on Tuesday. Take a breath and set the press.';
    $('#goal-caption').textContent = `NORTHSTAR · ${Math.floor(m.clock)}′`;
  } else {
    m.awayScore++;
    m.message = 'VESPER FIND THE GAP. RESET AND GO AGAIN.';
    m.event = 'KEEP YOUR SHAPE';
    m.eventCopy = 'One mistake does not decide the night. Call for the ball and answer back.';
    $('#goal-caption').textContent = `VESPER CITY · ${Math.floor(m.clock)}′`;
  }
  addEffect(team === 'home' ? 900 : 100, 260, team === 'home' ? '#ffe49b' : '#ff816c', 170);
  $('#goal-flash').classList.add('show');
  setTimeout(() => $('#goal-flash').classList.remove('show'), 1100);
  const kickoff = m.home[6];
  kickoff.x = 500;
  kickoff.y = 260;
  m.home.forEach((player) => { if (player.id !== kickoff.id) { player.x = player.homeX; player.y = player.homeY; } });
  m.away.forEach((player) => { player.x = player.homeX; player.y = player.homeY; });
  m.ball = { x: 500, y: 260, vx: 0, vy: 0, owner: 'home', ownerId: kickoff.id, receiver: null, shotTeam: null, travel: 0 };
  m.controlled = 9;
  updateMatchHud();
}

function endMatch() {
  const m = state.match;
  if (!m || m.finished) return;
  m.finished = true;
  if (m.homeScore > m.awayScore) {
    state.wins++;
    $('#result-headline').innerHTML = 'A night to <em>remember.</em>';
  } else if (m.homeScore === m.awayScore) {
    state.draws++;
    $('#result-headline').innerHTML = 'The story is <em>unfinished.</em>';
  } else {
    state.losses++;
    $('#result-headline').innerHTML = 'The next chapter is <em>yours.</em>';
  }
  $('#result-home-score').textContent = m.homeScore;
  $('#result-away-score').textContent = m.awayScore;
  $('#result-shots').textContent = String(m.shotCount).padStart(2, '0');
  setView('result');
}

function movePlayer(player, targetX, targetY, speed, dt) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return;
  const step = Math.min(distance, speed * dt);
  player.x += dx / distance * step;
  player.y += dy / distance * step;
}

function stepMatch(dt) {
  const m = state.match;
  if (!m || m.finished || m.paused || m.preview) return;
  m.time += dt;
  m.clock = Math.min(90, m.clock + dt * .55);
  m.pulseBoost = Math.max(0, m.pulseBoost - dt);
  m.fx.forEach((effect) => { effect.life -= dt; });
  m.fx = m.fx.filter((effect) => effect.life > 0);
  const user = m.home[m.controlled];
  const trainingSpeed = state.trainingApplied && state.training === 'press' ? 1.1 : 1;
  const speed = 190 * user.pace * trainingSpeed * (m.pulseBoost > 0 ? 1.42 : 1);
  const horizontal = (keys.has('ArrowRight') || keys.has('d') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('a') ? 1 : 0);
  const vertical = (keys.has('ArrowDown') || keys.has('s') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('w') ? 1 : 0);
  if (horizontal || vertical) {
    const length = Math.hypot(horizontal, vertical);
    user.x += horizontal / length * speed * dt;
    user.y += vertical / length * speed * dt;
    user.x = Math.max(70, Math.min(930, user.x));
    user.y = Math.max(65, Math.min(455, user.y));
  }

  const ball = m.ball;
  const carrier = ball.owner ? (ball.owner === 'home' ? m.home : m.away).find((player) => player.id === ball.ownerId) : null;
  if (carrier) {
    ball.x = carrier.x + (carrier.team === 'home' ? 14 : -14);
    ball.y = carrier.y + 3;
    if (carrier.team === 'home' && carrier.id !== user.id) {
      movePlayer(carrier, Math.min(880, carrier.x + 60), carrier.y, 68, dt);
      if (carrier.x > 715 && m.time - m.lastAction > 2.2) shootBall();
    }
    if (carrier.team === 'away') {
      movePlayer(carrier, Math.max(135, carrier.x - 64), 260 + Math.sin(m.time * .8 + carrier.id) * 52, 74, dt);
      if (carrier.x < 370 && m.time - m.lastAwayShot > 18) {
        releaseBall(carrier, 12, 250 + (carrier.y - 260) * .25, 610, 'away');
        m.lastAwayShot = m.time;
      }
    }
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.vx *= Math.exp(-1.32 * dt);
    ball.vy *= Math.exp(-1.32 * dt);
    ball.travel += dt;
    if (ball.receiver !== null && ball.travel > .24) {
      const target = [...m.home, ...m.away].find((player) => player.id === ball.receiver && player.team === (ball.shotTeam ? 'away' : 'home'));
      if (target && Math.hypot(target.x - ball.x, target.y - ball.y) < 100) takePossession(target.team, target);
      else ball.receiver = null;
    }
    if (!ball.shotTeam && ball.owner === null) {
      const closest = nearest([...m.home, ...m.away], ball.x, ball.y);
      if (closest.distance < 18) takePossession(closest.player.team, closest.player);
    }
    if (ball.shotTeam === 'home' && ball.x > 918 && ball.y > 209 && ball.y < 311) {
      const keeper = m.away[0];
      if (Math.abs(keeper.y - ball.y) > 24) scoreGoal('home');
      else {
        ball.shotTeam = null;
        ball.vx = -ball.vx * .35;
        ball.vy += 90;
        m.message = 'SAVED! THE REBOUND IS STILL LIVE.';
        m.pulse = Math.min(60, m.pulse + 3);
      }
    } else if (ball.shotTeam === 'away' && ball.x < 82 && ball.y > 209 && ball.y < 311) {
      const keeper = m.home[0];
      if (Math.abs(keeper.y - ball.y) > 23) scoreGoal('away');
      else { ball.shotTeam = null; ball.vx = -ball.vx * .25; }
    }
    if (ball.y < 48 || ball.y > 472) {
      ball.vy *= -.62;
      ball.y = Math.max(48, Math.min(472, ball.y));
    }
    if (ball.x < 36 || ball.x > 964) {
      if (ball.shotTeam === 'home' && ball.x > 964 && (ball.y < 209 || ball.y > 311)) {
        ball.shotTeam = null; ball.vx = -ball.vx * .45; m.message = 'WIDE OF THE FAR POST. KEEP THE PRESSURE ON.';
      } else if (ball.shotTeam === 'away' && ball.x < 36 && (ball.y < 209 || ball.y > 311)) {
        ball.shotTeam = null; ball.vx = -ball.vx * .4;
      } else {
        ball.vx *= -.4;
        ball.x = Math.max(42, Math.min(958, ball.x));
      }
    }
  }

  for (const player of m.home) {
    if (player.id === user.id || (ball.owner === 'home' && ball.ownerId === player.id)) continue;
    if (ball.owner === 'away' && player.role !== 'GK') {
      const chaser = player.role === 'CB' || player.role === 'DM' || player.role === 'ST';
      movePlayer(player, chaser ? ball.x + 28 : player.homeX + (ball.x - 500) * .12, chaser ? ball.y : player.homeY + (ball.y - 260) * .12, chaser ? 75 : 30, dt);
    } else {
      const shift = ball.owner === 'home' ? Math.min(90, Math.max(-30, ball.x - 500) * .18) : 0;
      movePlayer(player, player.homeX + shift, player.homeY + (ball.y - 260) * .08, 26, dt);
    }
  }
  for (const player of m.away) {
    if (player.role === 'GK') {
      player.y += (Math.max(214, Math.min(306, ball.y)) - player.y) * Math.min(1, dt * .55);
      continue;
    }
    const shouldPress = ball.owner === 'home' || ball.owner === null;
    const activePress = m.tactic === 'press' || player.id === 5 || player.id === 6;
    if (shouldPress && (activePress || player.id === 2 || player.id === 3)) {
      movePlayer(player, ball.x + 35, ball.y, m.tactic === 'press' ? 83 : 55, dt);
    } else {
      movePlayer(player, player.homeX + (ball.x - 500) * .12, player.homeY + (ball.y - 260) * .1, 25, dt);
    }
  }
  if (ball.owner === 'home' && ball.ownerId === user.id) {
    const nearestDefender = nearest(m.away.slice(1), user.x, user.y);
    if (nearestDefender.distance < 22 && m.time - m.lastAction > .7 && m.tactic !== 'counter') {
      takePossession('away', nearestDefender.player);
      m.lastAction = m.time;
      m.message = 'TACKLED. TRACK BACK OR CUT THE NEXT PASS.';
      m.event = 'VESPER SPRING THE PRESS';
      m.eventCopy = 'The counter is on. Your back line needs a second to recover.';
    }
  } else if (ball.owner === 'away' && Math.hypot(user.x - ball.x, user.y - ball.y) < (m.tactic === 'press' ? 62 : 43) && m.time - m.lastAction > .65) {
    takePossession('home', user);
    m.lastAction = m.time;
    m.pulse = Math.min(60, m.pulse + 7);
    m.message = 'YOU WON IT BACK. TURN TOWARD GOAL.';
  }
  if (m.tactic === 'counter' && ball.owner === 'home') {
    m.home.filter((player) => player.id !== user.id && player.role !== 'GK').forEach((player) => {
      player.x = Math.min(900, player.x + 10 * dt);
    });
  }
  updateMatchHud();
  if (m.clock >= 90) endMatch();
}

function frame(timestamp) {
  const dt = Math.min(.05, Math.max(0, (timestamp - lastFrame) / 1000));
  lastFrame = timestamp;
  if (state.view === 'match') {
    stepMatch(dt);
    drawPitch();
  }
  requestAnimationFrame(frame);
}

function resizePitch() {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.max(1, Math.round(rect.width * ratio));
  const height = Math.max(1, Math.round(rect.width * pitch.height / pitch.width * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    ctx.setTransform(width / pitch.width, 0, 0, height / pitch.height, 0, 0);
  }
}

function finishForPreview() {
  const m = state.match;
  m.homeScore = 2;
  m.awayScore = 1;
  m.clock = 90;
  m.shotCount = 6;
  $('#result-home-score').textContent = '2';
  $('#result-away-score').textContent = '1';
  $('#result-shots').textContent = '06';
  $('#result-headline').innerHTML = 'A night to <em>remember.</em>';
  setView('result');
}

function handleCanvasClick(event) {
  if (!state.match || state.match.preview || state.match.paused) return;
  const rect = canvas.getBoundingClientRect();
  const y = (event.clientY - rect.top) / rect.height * pitch.height;
  const m = state.match;
  if (m.ball.owner === 'home' && m.ball.ownerId === m.controlled) {
    if (m.home[m.controlled].x > 525) shootBall(y);
    else passBall();
  } else {
    passBall();
  }
}

function bindEvents() {
  $$('.training-option').forEach((button) => button.addEventListener('click', () => setTraining(button.dataset.training)));
  $('#apply-training').addEventListener('click', applyTraining);
  $('#kickoff').addEventListener('click', () => startMatch());
  $('#nav-match').addEventListener('click', () => startMatch());
  $('#back-to-club').addEventListener('click', () => setView('manager'));
  $('#formation-toggle').addEventListener('click', () => {
    state.formation = (state.formation + 1) % formations.length;
    $('#formation-value').textContent = formations[state.formation];
    showToast(`Formation changed to ${formations[state.formation]}.`);
  });
  $$('.rail-link[data-scroll]').forEach((button) => button.addEventListener('click', () => {
    document.getElementById(button.dataset.scroll).scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
  $$('.tactic-option').forEach((button) => button.addEventListener('click', () => setTactic(button.dataset.tactic)));
  $('#pulse-button').addEventListener('click', activatePulse);
  $('#pause-match').addEventListener('click', () => {
    if (!state.match || state.match.preview) return;
    state.match.paused = !state.match.paused;
    $('#pause-overlay').classList.toggle('show', state.match.paused);
    $('#pause-match').innerHTML = state.match.paused ? '▶ <span>RESUME</span>' : 'Ⅱ <span>PAUSE</span>';
  });
  $('#resume-match').addEventListener('click', () => {
    if (!state.match) return;
    state.match.paused = false;
    $('#pause-overlay').classList.remove('show');
    $('#pause-match').innerHTML = 'Ⅱ <span>PAUSE</span>';
  });
  $('#continue-season').addEventListener('click', () => {
    state.trainingApplied = false;
    $('#training-status').innerHTML = '<span>●</span> SESSION READY · CHOOSE YOUR EDGE';
    $('#apply-training').innerHTML = 'APPLY SESSION <span>＋</span>';
    $('#apply-training').classList.remove('applied');
    setView('manager');
    showToast(`Season record updated · ${state.wins}W ${state.draws}D ${state.losses}L`);
  });
  $('#replay-match').addEventListener('click', () => startMatch());
  canvas.addEventListener('click', handleCanvasClick);
  window.addEventListener('resize', () => { resizePitch(); drawPitch(); });
  window.addEventListener('keydown', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (key === 'p' && state.view === 'match') $('#pause-match').click();
    if (key === 'f' && state.view === 'match') activatePulse();
    if (event.code === 'Space' && state.view === 'match' && !state.match?.paused) {
      const user = state.match.home[state.match.controlled];
      if (state.match.ball.owner === 'home' && state.match.ball.ownerId === user.id && user.x > 565) shootBall();
      else passBall();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(key)) keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys.delete(key);
  });
  window.addEventListener('blur', () => keys.clear());
}

function seedPreview() {
  if (shotMode === 'play' || shotMode === 'match') startMatch(true);
  else if (shotMode === 'end' || shotMode === 'result') {
    startMatch(true);
    finishForPreview();
  } else setView('manager');
  if (shotMode) {
    requestAnimationFrame(() => {
      resizePitch();
      if (state.match) drawPitch();
      requestAnimationFrame(() => { window.__shotReady = true; });
    });
  }
}

renderLineup();
bindEvents();
seedPreview();
resizePitch();
requestAnimationFrame(frame);

window.__game = {
  startMatch,
  setView,
  state,
  get score() { return state.match ? [state.match.homeScore, state.match.awayScore] : null; },
};
