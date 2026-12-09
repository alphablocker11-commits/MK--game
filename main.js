const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const fpsEl = document.getElementById('fps');

// إضافة طبقة وميض الدم
const flashLayer = document.createElement('div');
flashLayer.className = 'flash-red';
document.body.appendChild(flashLayer);

let DPR = Math.min(window.devicePixelRatio || 1, 2);
function resize() {
  canvas.width = Math.floor(window.innerWidth * DPR);
  canvas.height = Math.floor(window.innerHeight * DPR);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 100));
resize();

const GROUND_Y = () => canvas.height * 0.78;
const VIRTUAL_HEIGHT = 1080;
function scale() { return canvas.height / VIRTUAL_HEIGHT; }

// ============================================
// إعدادات اللعبة والمدخلات
// ============================================
let currentGameMode = localStorage.getItem('mk_game_mode') || 'pvc'; 
const gameModeSelect = document.getElementById('game-mode');
const p2Controls = document.getElementById('controls-p2');
const p2SizeRow = document.getElementById('size-p2-row');
gameModeSelect.value = currentGameMode;

function updateGameModeUI() {
  if (currentGameMode === 'pvc') {
    p2Controls.style.display = 'none';
    p2SizeRow.style.display = 'none';
  } else {
    p2Controls.style.display = 'block';
    p2SizeRow.style.display = 'flex';
  }
}
updateGameModeUI();

gameModeSelect.addEventListener('change', (e) => {
  currentGameMode = e.target.value;
  localStorage.setItem('mk_game_mode', currentGameMode);
  updateGameModeUI();
});

const inputs = {
  p1: { left: false, right: false, jump: false, punch: false, kick: false, block: false },
  p2: { left: false, right: false, jump: false, punch: false, kick: false, block: false }
};

// --- نظام التخصيص ---
let isEditing = false;
const savedLayout = JSON.parse(localStorage.getItem('mk_layout')) || {
  p1: { scale: 100, joyPos: {x: 0, y: 0}, btnPos: {x: 0, y: 0} },
  p2: { scale: 100, joyPos: {x: 0, y: 0}, btnPos: {x: 0, y: 0} }
};

function applyLayout() {
  ['p1', 'p2'].forEach(p => {
    const joy = document.querySelector(`#controls-${p} .joystick-container`);
    const btns = document.querySelector(`#controls-${p} .action-buttons`);
    if (joy && savedLayout[p].joyPos) joy.style.transform = `translate(${savedLayout[p].joyPos.x}px, ${savedLayout[p].joyPos.y}px) scale(${savedLayout[p].scale / 100})`;
    if (btns && savedLayout[p].btnPos) btns.style.transform = `translate(${savedLayout[p].btnPos.x}px, ${savedLayout[p].btnPos.y}px) scale(${savedLayout[p].scale / 100})`;
    document.getElementById(`size-val-${p}`).textContent = savedLayout[p].scale + '%';
  });
}

function makeDraggable(el, playerKey, type) {
  let startX, startY, initialX, initialY;
  el.addEventListener('touchstart', (e) => {
    if (!isEditing) return;
    e.preventDefault(); const touch = e.touches[0];
    startX = touch.clientX; startY = touch.clientY;
    initialX = savedLayout[playerKey][type].x; initialY = savedLayout[playerKey][type].y;
  }, {passive: false});
  window.addEventListener('touchmove', (e) => {
    if (!isEditing || !startX) return;
    e.preventDefault(); const touch = e.touches[0];
    savedLayout[playerKey][type].x = initialX + (touch.clientX - startX);
    savedLayout[playerKey][type].y = initialY + (touch.clientY - startY);
    applyLayout();
  }, {passive: false});
  window.addEventListener('touchend', () => {
    startX = null; if (isEditing) localStorage.setItem('mk_layout', JSON.stringify(savedLayout));
  });
}

makeDraggable(document.querySelector('#controls-p1 .joystick-container'), 'p1', 'joyPos');
makeDraggable(document.querySelector('#controls-p1 .action-buttons'), 'p1', 'btnPos');
makeDraggable(document.querySelector('#controls-p2 .joystick-container'), 'p2', 'joyPos');
makeDraggable(document.querySelector('#controls-p2 .action-buttons'), 'p2', 'btnPos');
applyLayout();

function setupJoystick(containerId, playerKey) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const stick = container.querySelector('.joystick-stick');
  let active = false; let center = { x: 0, y: 0 }; const maxDist = container.clientWidth * 0.3;
  function updatePosition(e) {
    if (!active || isEditing) return;
    const touch = e.touches ? e.touches[0] : e;
    let dx = touch.clientX - center.x; let dy = touch.clientY - center.y;
    const dist = Math.sqrt(dx * dx + dy * dy); const angle = Math.atan2(dy, dx);
    const moveDist = Math.min(dist, maxDist);
    stick.style.transform = `translate(${Math.cos(angle)*moveDist}px, ${Math.sin(angle)*moveDist}px)`;
    const threshold = maxDist * 0.3;
    inputs[playerKey].left = Math.cos(angle) * moveDist < -threshold;
    inputs[playerKey].right = Math.cos(angle) * moveDist > threshold;
    inputs[playerKey].jump = Math.sin(angle) * moveDist < -threshold;
  }
  container.addEventListener('touchstart', (e) => { if(isEditing) return; e.preventDefault(); active = true; const r = container.getBoundingClientRect(); center = { x: r.left + r.width/2, y: r.top + r.height/2 }; updatePosition(e); }, {passive: false});
  window.addEventListener('touchmove', (e) => { if(active) { e.preventDefault(); updatePosition(e); } }, {passive: false});
  window.addEventListener('touchend', () => { active = false; stick.style.transform = `translate(0px, 0px)`; inputs[playerKey].left = inputs[playerKey].right = inputs[playerKey].jump = false; });
}

function setupActionButtons(playerKey) {
  const bind = (id, key) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('touchstart', (e) => { if(isEditing) return; e.preventDefault(); inputs[playerKey][key] = true; btn.classList.add('active'); }, {passive: false});
    btn.addEventListener('touchend', (e) => { if(isEditing) return; e.preventDefault(); inputs[playerKey][key] = false; btn.classList.remove('active'); });
  };
  bind(`btn-punch-${playerKey}`, 'punch'); bind(`btn-kick-${playerKey}`, 'kick'); bind(`btn-block-${playerKey}`, 'block');
}

setupJoystick('joystick-p1', 'p1'); setupJoystick('joystick-p2', 'p2');
setupActionButtons('p1'); setupActionButtons('p2');

const settingsMenu = document.getElementById('settings-menu');
document.getElementById('settings-btn').addEventListener('click', () => { settingsMenu.classList.add('active'); document.body.classList.add('editing-mode'); isEditing = true; });
document.getElementById('close-settings').addEventListener('click', () => { settingsMenu.classList.remove('active'); document.body.classList.remove('editing-mode'); isEditing = false; localStorage.setItem('mk_layout', JSON.stringify(savedLayout)); });

document.querySelectorAll('.size-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.target; const action = btn.dataset.action;
    if (action === 'plus') savedLayout[target].scale = Math.min(savedLayout[target].scale + 10, 200);
    else savedLayout[target].scale = Math.max(savedLayout[target].scale - 10, 50);
    document.getElementById(`size-val-${target}`).textContent = savedLayout[target].scale + '%';
    applyLayout(); localStorage.setItem('mk_layout', JSON.stringify(savedLayout));
  });
});

// ============================================
// نظام جزيئات الدماء (Particles)
// ============================================
const particles = [];
function spawnBlood(x, y, dir) {
  for (let i = 0; i < 12; i++) {
    particles.push({
      x: x, y: y,
      vx: (Math.random() * 20 - 10) + (dir * 5),
      vy: Math.random() * -20 - 5,
      life: 1.0,
      size: Math.random() * 8 + 4,
      color: Math.random() > 0.5 ? '#ff0000' : '#cc0000'
    });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy;
    p.vy += 50 * dt; // الجاذبية
    p.life -= dt * 1.5;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawParticles(ctx) {
  const s = scale();
  particles.forEach(p => {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(p.x * s, GROUND_Y() - p.y * s, p.size * s * p.life, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1.0;
}

// ============================================
// كلاس المقاتل (فيزياء واقعية وسريعة)
// ============================================
class Fighter {
  constructor(x, facing, colors, isP1) {
    this.x = x; this.y = 0; this.vx = 0; this.vy = 0;
    this.facing = facing; this.onGround = true;
    this.hp = 100; this.maxHp = 100;
    this.state = 'idle'; this.animTime = 0; this.walkPhase = 0; 
    this.attackTimer = 0; this.hasHit = false; 
    this.hurtTimer = 0; 
    this.isP1 = isP1;
    this.colors = colors;
    this.width = 110;
    this.hitStun = 0; // وقت الاصابة (لا يمكنه التحرك)
  }

  update(dt, input, opponent) {
    // فيزياء أسرع وأثقل
    const SPEED = 800; 
    const JUMP_V = -1600; 
    const GRAVITY = 5000;

    if (this.attackTimer > 0) this.attackTimer -= dt;
    if (this.hurtTimer > 0) this.hurtTimer -= dt;
    if (this.hitStun > 0) this.hitStun -= dt;

    if (this.hitStun > 0) {
      this.state = 'hurt';
      this.vx *= 0.9; // فرملة عند الاصابة
    } else {
      if (input.block) { this.vx = 0; this.state = 'block'; }
      else if (this.attackTimer <= 0) {
        if (input.left) this.vx = -SPEED;
        else if (input.right) this.vx = SPEED;
        else this.vx = 0;
      }

      // قفز أفضل
      if (input.jump && this.onGround) { this.vy = JUMP_V; this.onGround = false; }

      // ضربات (يمكن الضرب في الهواء)
      if (input.punch && this.attackTimer <= 0) { this.attackTimer = 0.2; this.state = 'punch'; this.hasHit = false; }
      if (input.kick && this.attackTimer <= 0) { this.attackTimer = 0.3; this.state = 'kick'; this.hasHit = false; }
    }

    // تطبيق الفيزياء
    this.vy += GRAVITY * dt; 
    this.y += this.vy * dt; 
    this.x += this.vx * dt;

    if (this.y >= 0) { this.y = 0; this.vy = 0; this.onGround = true; }

    const margin = 100; const arenaWidth = 1920;
    if (this.x < margin) this.x = margin;
    if (this.x > arenaWidth - margin) this.x = arenaWidth - margin;
    if (opponent) this.facing = (opponent.x > this.x) ? 1 : -1;

    // --- التصادم الجسدي ---
    if (opponent) {
      const dist = Math.abs(this.x - opponent.x);
      const minDist = (this.width / 2) + (opponent.width / 2);
      if (dist < minDist) {
        const push = (minDist - dist) / 2;
        if (this.x < opponent.x) { this.x -= push; opponent.x += push; }
        else { this.x += push; opponent.x -= push; }
      }
    }

    // --- فحص إصابة الخصم ---
    if (this.attackTimer > 0 && !this.hasHit && opponent && this.hitStun <= 0) {
      const attackRange = this.state === 'kick' ? 200 : 160; 
      const dist = Math.abs(this.x - opponent.x);
      
      // إذا كان الخصم في نطاق الضربة (سواء كان على الأرض أو في الهواء)
      if (dist < attackRange && Math.abs(this.y - opponent.y) < 150) {
        if (opponent.state !== 'block') {
          const damage = this.state === 'kick' ? 15 : 8;
          opponent.hp = Math.max(0, opponent.hp - damage);
          opponent.hurtTimer = 0.3; 
          opponent.hitStun = 0.3; // منع الخصم من الحركة
          
          // ارتداد (Knockback) قوي
          opponent.vx = this.facing * 600; 
          if (!opponent.onGround) opponent.vy = -500; // رفسة في الهواء ترفع الخصم

          // توليد دماء
          spawnBlood(opponent.x - (this.facing * 50), opponent.y + 150, this.facing);
          
          // اهتزاز الشاشة والميض
          canvas.classList.add('shake-effect');
          flashLayer.classList.add('active');
          setTimeout(() => { canvas.classList.remove('shake-effect'); flashLayer.classList.remove('active'); }, 150);
          
          this.hasHit = true;
        } else {
          // تم الصد
          opponent.vx = this.facing * 200; // ارتداد بسيط للصد
          this.hasHit = true;
        }
      }
    }

    if (this.state !== 'punch' && this.state !== 'kick' && this.state !== 'block' && this.state !== 'hurt') {
      if (!this.onGround) this.state = 'jump';
      else if (this.vx !== 0) this.state = 'walk';
      else this.state = 'idle';
    }
    this.animTime += dt; this.walkPhase += dt * (this.state === 'walk' ? 15 : 5);
  }

  render(ctx) {
    const s = scale(); const cx = this.x * s; const cy = GROUND_Y() - this.y * s;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(this.facing * s, s);
    
    // وميض أبيض عند الاصابة
    if (this.hurtTimer > 0 && Math.floor(this.hurtTimer * 30) % 2 === 0) {
      ctx.filter = 'brightness(3) drop-shadow(0 0 20px red)';
    }

    const breathe = Math.sin(this.animTime * 3) * 3;
    const walkSwing = this.state === 'walk' ? Math.sin(this.walkPhase) : 0;
    const crouch = this.state === 'jump' ? -20 : 0;
    
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, this.y * scale() + 8, 55 - Math.min(this.y/20, 30), 12, 0, 0, Math.PI*2); ctx.fill();
    
    // رسم الأرجل
    if (this.state === 'kick') {
      // رفسة واضحة (الرجل تمتد للأمام)
      this.drawLeg(ctx, -18, 0, this.colors); 
      this.drawLeg(ctx, 18, -90, this.colors); // رفسة بزاوية 90 درجة
    } else {
      this.drawLeg(ctx, -18, walkSwing * 25 + crouch, this.colors); 
      this.drawLeg(ctx, 18, -walkSwing * 25 + crouch, this.colors);
    }

    this.drawBody(ctx, breathe, this.colors);
    
    // رسم الأذرع
    if (this.state === 'punch') { 
      this.drawArm(ctx, -10, -90, this.colors, 120); // لكمة واضحة جداً
      this.drawArm(ctx, 38, walkSwing * 20, this.colors, 0); 
    } else if (this.state === 'block') {
      this.drawArm(ctx, -20, -60, this.colors, 40); 
      this.drawArm(ctx, 20, -60, this.colors, 40); 
    } else { 
      this.drawArm(ctx, -38, -walkSwing * 20, this.colors, 0); 
      this.drawArm(ctx, 38, walkSwing * 20, this.colors, 0); 
    }
    
    this.drawHead(ctx, breathe, this.colors);
    ctx.restore();
  }
  
  drawLeg(ctx, xOff, angle, c) {
    ctx.save(); ctx.translate(xOff, -110); ctx.rotate(angle * Math.PI / 180);
    roundedRect(ctx, -14, 0, 28, 70, 14, c.outfit2, c.outline); 
    roundedRect(ctx, -12, 60, 24, 55, 12, c.outfit2, c.outline); 
    roundedRect(ctx, -18, 105, 36, 22, 10, c.outfit, c.outline);
    ctx.restore();
  }
  drawBody(ctx, breathe, c) {
    ctx.save(); ctx.translate(0, -110 + breathe); roundedRect(ctx, -42, -80, 84, 110, 26, c.outfit, c.outline); ctx.fillStyle = c.accent; ctx.fillRect(-40, -10, 80, 14); ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(0, -50, 10, 0, Math.PI*2); ctx.fill(); ctx.strokeStyle = c.outline; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }
  drawArm(ctx, xOff, angle, c, extend) {
    ctx.save(); ctx.translate(xOff, -180); ctx.rotate(angle * Math.PI / 180); 
    roundedRect(ctx, -12, 0, 24, 60, 12, c.skin, c.outline); 
    roundedRect(ctx, -10, 55, 20, 55, 10, c.skin, c.outline);
    ctx.fillStyle = c.skin; ctx.beginPath(); ctx.arc(0, 118 + extend, 16, 0, Math.PI*2); ctx.fill(); 
    ctx.strokeStyle = c.outline; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
  }
  drawHead(ctx, breathe, c) {
    ctx.save(); ctx.translate(0, -215 + breathe); roundedRect(ctx, -14, 10, 28, 30, 10, c.skin, c.outline); ctx.fillStyle = c.skin; ctx.beginPath(); ctx.ellipse(0, 0, 46, 52, 0, 0, Math.PI*2); ctx.fill(); ctx.strokeStyle = c.outline; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = c.hair; ctx.beginPath(); ctx.moveTo(-50, -10); ctx.quadraticCurveTo(-60, -80, -10, -70); ctx.quadraticCurveTo(20, -85, 55, -55); ctx.quadraticCurveTo(70, -20, 48, -5); ctx.quadraticCurveTo(40, -50, 0, -40); ctx.quadraticCurveTo(-40, -50, -50, -10); ctx.fill(); ctx.strokeStyle = c.outline; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = c.hairTip; ctx.beginPath(); ctx.moveTo(-45, -55); ctx.quadraticCurveTo(-30, -95, -5, -70); ctx.quadraticCurveTo(-25, -55, -45, -55); ctx.fill();
    this.drawEye(ctx, 18, -5, 14, 20, c); this.drawEye(ctx, -14, -5, 14, 20, c);
    ctx.strokeStyle = c.outline; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-8, 30); ctx.quadraticCurveTo(0, 36, 10, 30); ctx.stroke(); ctx.restore();
  }
  drawEye(ctx, x, y, w, h, c) {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, Math.PI*2); ctx.fill(); ctx.strokeStyle = c.outline; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#7a4dff'; ctx.beginPath(); ctx.arc(x + 2, y + 2, 8, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#1a0a2e'; ctx.beginPath(); ctx.arc(x + 2, y + 2, 4, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - 2, y - 4, 3, 0, Math.PI*2); ctx.fill();
  }
}

function roundedRect(ctx, x, y, w, h, r, fill, outline) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = 5; ctx.stroke(); }
}

function drawBackground(ctx) {
  const W = canvas.width; const H = canvas.height; const groundY = GROUND_Y();
  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY); skyGrad.addColorStop(0, '#2a1a5e'); skyGrad.addColorStop(0.4, '#7a4dff'); skyGrad.addColorStop(0.7, '#ff6ba8'); skyGrad.addColorStop(1, '#ffb26b'); ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, W, groundY);
  ctx.fillStyle = '#ffe5a0'; ctx.beginPath(); ctx.arc(W * 0.72, groundY * 0.55, W * 0.08, 0, Math.PI * 2); ctx.fill();
  drawMountains(ctx, groundY, H * 0.35, '#5a3a8a', 0.35); drawMountains(ctx, groundY, H * 0.22, '#3a2060', 0.55);
  const groundGrad = ctx.createLinearGradient(0, groundY, 0, H); groundGrad.addColorStop(0, '#4a2a6e'); groundGrad.addColorStop(1, '#1a0a2e'); ctx.fillStyle = groundGrad; ctx.fillRect(0, groundY, W, H - groundY); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(W, groundY); ctx.stroke();
}
function drawMountains(ctx, baseY, peakHeight, color, roughness) {
  const W = canvas.width; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, baseY); const steps = 12; for (let i = 0; i <= steps; i++) { const x = (W / steps) * i; const y = baseY - peakHeight - Math.sin(i * 1.7 + roughness * 5) * peakHeight * roughness; ctx.lineTo(x, y); } ctx.lineTo(W, baseY); ctx.closePath(); ctx.fill();
}

function drawUI(ctx, p1, p2) {
  const W = canvas.width; const barWidth = W * 0.35; const barHeight = W * 0.025; const padding = W * 0.04; const y = W * 0.04;
  
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(padding, y, barWidth, barHeight); 
  ctx.fillStyle = '#ffd166'; ctx.fillRect(padding, y, barWidth * (p1.hp/p1.maxHp), barHeight); 
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(padding, y, barWidth, barHeight);
  
  const p2X = W - padding - barWidth; 
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(p2X, y, barWidth, barHeight); 
  ctx.fillStyle = '#00d2ff'; ctx.fillRect(p2X + barWidth * (1 - p2.hp/p2.maxHp), y, barWidth * (p2.hp/p2.maxHp), barHeight); 
  ctx.strokeStyle = '#fff'; ctx.strokeRect(p2X, y, barWidth, barHeight);

  if (p1.hp === 0 || p2.hp === 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, canvas.height/2 - 100, canvas.width, 200);
    ctx.fillStyle = '#ff0000'; ctx.font = 'bold 120px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('K.O!', canvas.width/2, canvas.height/2);
    
    if (!window.isResetting) {
      window.isResetting = true;
      setTimeout(() => {
        p1.hp = 100; p2.hp = 100; p1.x = 600; p2.x = 1320; p1.hitStun = 0; p2.hitStun = 0;
        window.isResetting = false;
      }, 2500);
    }
  }
}

const p1 = new Fighter(600, 1, { skin: '#ffd7b5', hair: '#2b1a4a', hairTip: '#7a4dff', outfit: '#e63946', outfit2: '#1d3557', accent: '#ffd166', outline: '#1a0a2e' }, true);
const p2 = new Fighter(1320, -1, { skin: '#ffd7b5', hair: '#1d3557', hairTip: '#00d2ff', outfit: '#00d2ff', outfit2: '#0a192f', accent: '#ffd166', outline: '#1a0a2e' }, false);

// ذكاء اصطناعي سريع وشرس
let aiTimer = 0;
const aiInput = { left: false, right: false, jump: false, punch: false, kick: false, block: false };

function updateAI(dt) {
  if (currentGameMode !== 'pvc' || p2.hp === 0 || p2.hitStun > 0) return;
  aiTimer -= dt;
  aiInput.left = false; aiInput.right = false; aiInput.jump = false; aiInput.punch = false; aiInput.kick = false; aiInput.block = false;

  const dist = Math.abs(p1.x - p2.x);
  
  if (aiTimer <= 0) {
    if (dist > 220) {
      if (p1.x < p2.x) aiInput.left = true;
      else aiInput.right = true;
      aiTimer = 0.1; // يتحرك بسرعة
    } else {
      const action = Math.random();
      if (action < 0.5) aiInput.punch = true; // يلكم كثيراً
      else if (action < 0.8) aiInput.kick = true;
      else if (action < 0.9) aiInput.block = true;
      else aiInput.jump = true;
      aiTimer = 0.2 + Math.random() * 0.2;
    }
  }
}

let lastTime = performance.now(); let accumulator = 0; const FIXED_DT = 1 / 120; let fpsTimer = 0; let frameCount = 0;

function gameLoop(now) {
  requestAnimationFrame(gameLoop); let dt = (now - lastTime) / 1000; lastTime = now; if (dt > 0.25) dt = 0.25; accumulator += dt;
  while (accumulator >= FIXED_DT) { if(!isEditing && !window.isResetting) { update(FIXED_DT); updateParticles(FIXED_DT); } accumulator -= FIXED_DT; }
  render(); fpsTimer += dt; frameCount++; if (fpsTimer >= 0.5) { fpsEl.textContent = 'FPS: ' + Math.round(frameCount / fpsTimer); fpsTimer = 0; frameCount = 0; }
}

function update(dt) { 
  if (p1.hp > 0 && p2.hp > 0) {
    p1.update(dt, inputs.p1, p2); 
    if (currentGameMode === 'pvc') { updateAI(dt); p2.update(dt, aiInput, p1); } 
    else { p2.update(dt, inputs.p2, p1); }
  }
}

function render() { 
  drawBackground(ctx); 
  p1.render(ctx); 
  p2.render(ctx); 
  drawParticles(ctx); 
  drawUI(ctx, p1, p2); 
}
requestAnimationFrame(gameLoop);
