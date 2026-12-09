// ============================================
// MK Anime Fighter - المرحلة 1
// حلقة 120Hz + شخصية كرتونية + فيزياء
// ============================================

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const fpsEl = document.getElementById('fps');

// --- إعداد الدقة مع دعم Retina و 120Hz ---
let DPR = Math.min(window.devicePixelRatio || 1, 2);

function resize() {
  canvas.width = Math.floor(window.innerWidth * DPR);
  canvas.height = Math.floor(window.innerHeight * DPR);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  ctx.imageSmoothingEnabled = true;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 100));
resize();

// --- أرضية اللعبة (Y ثابت) ---
const GROUND_Y = () => canvas.height * 0.78;

// --- الأبعاد المنطقية للعبة (مقياس ثابت) ---
const VIRTUAL_HEIGHT = 1080; // نرسم كأن الشاشة 1080 طولاً

function scale() {
  return canvas.height / VIRTUAL_HEIGHT;
}

// ============================================
// الشخصية الكرتونية (Anime Fighter)
// ============================================
class Fighter {
  constructor(x, facing = 1, colors = null) {
    this.x = x;            // موضع أفقي
    this.y = 0;            // ارتفاع عن الأرض
    this.vx = 0;
    this.vy = 0;

    this.facing = facing;  // 1 = يمين, -1 = يسار
    this.onGround = true;
    this.hp = 100;

    this.w = 90;           // عرض الشخصية (منطقي)
    this.h = 260;          // طول الشخصية (منطقي)

    // ألوان كرتونية أنمية
    this.colors = colors || {
      skin:    '#ffd7b5',
      hair:    '#2b1a4a',
      hairTip: '#7a4dff',
      outfit:  '#e63946',
      outfit2: '#1d3557',
      accent:  '#ffd166',
      outline: '#1a0a2e'
    };

    // حالة الحركة
    this.state = 'idle';   // idle, walk, jump, attack, block
    this.animTime = 0;     // لتلويح الأطراف
    this.walkPhase = 0;
  }

  update(dt, input) {
    const SPEED = 520;       // سرعة المشي (وحدات/ثانية)
    const JUMP_V = -1150;    // قوة القفز
    const GRAVITY = 2800;    // الجاذبية

    // حركة أفقية
    if (input.left)  { this.vx = -SPEED; this.facing = -1; }
    else if (input.right) { this.vx = SPEED;  this.facing = 1; }
    else { this.vx = 0; }

    // قفز
    if (input.jump && this.onGround) {
      this.vy = JUMP_V;
      this.onGround = false;
    }

    // فيزياء
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    this.x += this.vx * dt;

    // تصادم مع الأرض
    if (this.y >= 0) {
      this.y = 0;
      this.vy = 0;
      this.onGround = true;
    }

    // حدود الشاشة
    const margin = 100;
    if (this.x < margin) this.x = margin;
    if (this.x > 1920 - margin) this.x = 1920 - margin;

    // تحديث الحالة والرسوم
    if (!this.onGround) this.state = 'jump';
    else if (this.vx !== 0) this.state = 'walk';
    else this.state = 'idle';

    this.animTime += dt;
    this.walkPhase += dt * (this.state === 'walk' ? 10 : 3);
  }

  // ============ الرسم الكرتوني الأنمي ============
  render(ctx) {
    const s = scale();
    const cx = this.x * s;
    const groundY = GROUND_Y();
    const cy = groundY - this.y * s;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(this.facing * s, s); // قلب حسب الاتجاه

    const breathe = Math.sin(this.animTime * 3) * 3;
    const walkSwing = this.state === 'walk' ? Math.sin(this.walkPhase) : 0;
    const crouch = this.state === 'jump' ? -20 : 0;

    // ------ ظل ------
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, this.y * scale() * 0 + 8, 55 - Math.min(this.y/20, 30), 12, 0, 0, Math.PI*2);
    ctx.fill();

    // ------ الساقان ------
    this.drawLeg(ctx, -18, walkSwing * 25 + crouch, this.colors);
    this.drawLeg(ctx,  18, -walkSwing * 25 + crouch, this.colors);

    // ------ الجسم ------
    this.drawBody(ctx, breathe, this.colors);

    // ------ الذراعان ------
    this.drawArm(ctx, -38, -walkSwing * 20, this.colors);
    this.drawArm(ctx,  38,  walkSwing * 20, this.colors);

    // ------ الرأس ------
    this.drawHead(ctx, breathe, this.colors);

    ctx.restore();
  }

  drawLeg(ctx, xOff, angle, c) {
    ctx.save();
    ctx.translate(xOff, -110);
    ctx.rotate(angle * Math.PI / 180);
    // فخذ
    roundedRect(ctx, -14, 0, 28, 70, 14, c.outfit2, c.outline);
    // سمانة
    roundedRect(ctx, -12, 60, 24, 55, 12, c.outfit2, c.outline);
    // حذاء
    roundedRect(ctx, -18, 105, 36, 22, 10, c.outfit, c.outline);
    ctx.restore();
  }

  drawBody(ctx, breathe, c) {
    // الجذع
    ctx.save();
    ctx.translate(0, -110 + breathe);
    roundedRect(ctx, -42, -80, 84, 110, 26, c.outfit, c.outline);
    // خط الحزام
    ctx.fillStyle = c.accent;
    ctx.fillRect(-40, -10, 80, 14);
    // شارة/زخرفة
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.arc(0, -50, 10, 0, Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  drawArm(ctx, xOff, angle, c) {
    ctx.save();
    ctx.translate(xOff, -180);
    ctx.rotate(angle * Math.PI / 180);
    // عضد
    roundedRect(ctx, -12, 0, 24, 60, 12, c.skin, c.outline);
    // ساعد
    roundedRect(ctx, -10, 55, 20, 55, 10, c.skin, c.outline);
    // قبضة
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(0, 118, 16, 0, Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  drawHead(ctx, breathe, c) {
    ctx.save();
    ctx.translate(0, -215 + breathe);

    // الرقبة
    roundedRect(ctx, -14, 10, 28, 30, 10, c.skin, c.outline);

    // الوجه
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 52, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 5;
    ctx.stroke();

    // الشعر الكرتوني (طبقات)
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.moveTo(-50, -10);
    ctx.quadraticCurveTo(-60, -80, -10, -70);
    ctx.quadraticCurveTo(20, -85, 55, -55);
    ctx.quadraticCurveTo(70, -20, 48, -5);
    ctx.quadraticCurveTo(40, -50, 0, -40);
    ctx.quadraticCurveTo(-40, -50, -50, -10);
    ctx.fill();
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4;
    ctx.stroke();

    // خصلات شعر ملونة (أنمي)
    ctx.fillStyle = c.hairTip;
    ctx.beginPath();
    ctx.moveTo(-45, -55);
    ctx.quadraticCurveTo(-30, -95, -5, -70);
    ctx.quadraticCurveTo(-25, -55, -45, -55);
    ctx.fill();

    // العينان (كبيرة، أنمي)
    this.drawEye(ctx, 18, -5, 14, 20, c);
    this.drawEye(ctx, -14, -5, 14, 20, c);

    // الفم
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, 30);
    ctx.quadraticCurveTo(0, 36, 10, 30);
    ctx.stroke();

    ctx.restore();
  }

  drawEye(ctx, x, y, w, h, c) {
    // بياض العين
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 3;
    ctx.stroke();

    // قزحية (بنفسجي أنمي)
    ctx.fillStyle = '#7a4dff';
    ctx.beginPath();
    ctx.arc(x + 2, y + 2, 8, 0, Math.PI*2);
    ctx.fill();

    // بؤبؤ
    ctx.fillStyle = '#1a0a2e';
    ctx.beginPath();
    ctx.arc(x + 2, y + 2, 4, 0, Math.PI*2);
    ctx.fill();

    // لمعة العين (مهمة للأنمي)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - 2, y - 4, 3, 0, Math.PI*2);
    ctx.fill();
  }
}

// --- أداة رسم مستطيل بزوايا دائرية + خطوط كرتونية ---
function roundedRect(ctx, x, y, w, h, r, fill, outline) {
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
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
}

// ============================================
// خلفية كرتونية أنمية (سماء + جبال + أرضية)
// ============================================
function drawBackground(ctx) {
  const W = canvas.width;
  const H = canvas.height;
  const groundY = GROUND_Y();

  // ----- السماء المتدرجة (غروب أنمي) -----
  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
  skyGrad.addColorStop(0,    '#2a1a5e');  // بنفسجي غامق
  skyGrad.addColorStop(0.4,  '#7a4dff');  // بنفسجي
  skyGrad.addColorStop(0.7,  '#ff6ba8');  // وردي
  skyGrad.addColorStop(1,    '#ffb26b');  // برتقالي
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, groundY);

  // ----- الشمس -----
  ctx.fillStyle = '#ffe5a0';
  ctx.beginPath();
  ctx.arc(W * 0.72, groundY * 0.55, W * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // ----- جبال بعيدة (طبقتان) -----
  drawMountains(ctx, groundY, H * 0.35, '#5a3a8a', 0.35);
  drawMountains(ctx, groundY, H * 0.22, '#3a2060', 0.55);

  // ----- الأرضية -----
  const groundGrad = ctx.createLinearGradient(0, groundY, 0, H);
  groundGrad.addColorStop(0, '#4a2a6e');
  groundGrad.addColorStop(1, '#1a0a2e');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, groundY, W, H - groundY);

  // خط الأرض الكرتوني
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(W, groundY);
  ctx.stroke();
}

function drawMountains(ctx, baseY, peakHeight, color, roughness) {
  const W = canvas.width;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const x = (W / steps) * i;
    const y = baseY - peakHeight - Math.sin(i * 1.7 + roughness * 5) * peakHeight * roughness;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, baseY);
  ctx.closePath();
  ctx.fill();
}

// ============================================
// المدخلات
// ============================================
const input = { left: false, right: false, jump: false };

window.addEventListener('keydown', e => {
  if (e.code === 'ArrowLeft'  || e.code === 'KeyA') input.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
  if (e.code === 'ArrowUp'    || e.code === 'KeyW' || e.code === 'Space') input.jump = true;
});
window.addEventListener('keyup', e => {
  if (e.code === 'ArrowLeft'  || e.code === 'KeyA') input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
  if (e.code === 'ArrowUp'    || e.code === 'KeyW' || e.code === 'Space') input.jump = false;
});

// ============================================
// الحلقة الرئيسية 120Hz
// ============================================
const player = new Fighter(960, 1);

let lastTime = performance.now();
let accumulator = 0;
const FIXED_DT = 1 / 120;   // 120 هرتز تحديث
const MAX_FRAME = 0.25;

// عدّاد FPS
let fpsTimer = 0;
let frameCount = 0;

function gameLoop(now) {
  requestAnimationFrame(gameLoop);

  let dt = (now - lastTime) / 1000;
  lastTime = now;

  if (dt > MAX_FRAME) dt = MAX_FRAME;
  accumulator += dt;

  while (accumulator >= FIXED_DT) {
    update(FIXED_DT);
    accumulator -= FIXED_DT;
  }

  render();

  // FPS
  fpsTimer += dt;
  frameCount++;
  if (fpsTimer >= 0.5) {
    const fps = Math.round(frameCount / fpsTimer);
    fpsEl.textContent = 'FPS: ' + fps;
    fpsTimer = 0;
    frameCount = 0;
  }
}

function update(dt) {
  player.update(dt, input);
}

function render() {
  // خلفية
  drawBackground(ctx);

  // الشخصية
  player.render(ctx);
}

requestAnimationFrame(gameLoop);