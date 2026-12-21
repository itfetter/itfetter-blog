function lighthouseAt(now, choice) {
  const month = now.getMonth();
  const hour = now.getHours();
  const season = ['spring', 'summer', 'autumn', 'winter'].includes(choice.season) ? choice.season :
    ['winter', 'spring', 'summer', 'autumn'][Math.floor((month + 1) % 12 / 3)];
  const period = ['day', 'night'].includes(choice.period) ? choice.period :
    hour >= 6 && hour < 18 ? 'day' : 'night';
  return {season, period};
}

const sceneImages = new Map();
const sceneControllers = new WeakMap();
const reducedMotionQuery = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;

function loadSceneImage(src, onReady, onError) {
  let entry = sceneImages.get(src);
  if (!entry) {
    const img = new Image();
    entry = {img, loaded: false, failed: false, listeners: []};
    img.addEventListener('load', () => {
      entry.loaded = true;
      const list = entry.listeners.splice(0);
      for (const fn of list) fn.onReady(img);
    });
    img.addEventListener('error', () => {
      entry.failed = true;
      const list = entry.listeners.splice(0);
      for (const fn of list) fn.onError();
    });
    img.src = src;
    sceneImages.set(src, entry);
  }
  if (entry.loaded) {
    onReady(entry.img);
    return;
  }
  if (entry.failed) {
    onError();
    return;
  }
  entry.listeners.push({onReady, onError});
}

function hashSeed(index, salt) {
  const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453123;
  return value - Math.floor(value);
}

class LighthouseScene {
  constructor(hero) {
    this.hero = hero;
    this.motionEl = hero.querySelector('.hero-motion');
    this.canvas = this.motionEl ? this.motionEl.querySelector('.scene-canvas') : null;
    if (this.motionEl && !this.canvas) {
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'scene-canvas';
      this.canvas.setAttribute('aria-hidden', 'true');
      this.motionEl.append(this.canvas);
    }
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.image = null;
    this.imageSrc = '';
    this.season = 'summer';
    this.period = 'day';
    this.motion = 'on';
    this.inView = true;
    this.time = 0;
    this.lastFrame = 0;
    this.rafId = 0;
    this.disposed = false;

    this.clouds = this.createClouds();
    this.glints = this.createGlints();
    this.stars = this.createStars();
    this.birds = this.createBirds();
    this.smoke = this.createSmoke();
    this.particles = [];
    this.particleMode = '';

    this.onResize = () => this.resize();
    this.onVisibility = () => this.syncPlayback();
    this.onMotionPref = () => this.syncPlayback();

    this.resizeObserver = typeof ResizeObserver !== 'undefined' && this.canvas
      ? new ResizeObserver(this.onResize)
      : null;
    if (this.resizeObserver && this.canvas) this.resizeObserver.observe(this.canvas);

    this.intersectionObserver = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
        this.inView = entries.some((entry) => entry.isIntersecting);
        this.syncPlayback();
      }, {threshold: 0.01})
      : null;
    if (this.intersectionObserver) this.intersectionObserver.observe(this.hero);

    document.addEventListener('visibilitychange', this.onVisibility);
    if (reducedMotionQuery) {
      if (reducedMotionQuery.addEventListener) reducedMotionQuery.addEventListener('change', this.onMotionPref);
      else if (reducedMotionQuery.addListener) reducedMotionQuery.addListener(this.onMotionPref);
    }
    this.resize();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.intersectionObserver) this.intersectionObserver.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    if (reducedMotionQuery) {
      if (reducedMotionQuery.removeEventListener) reducedMotionQuery.removeEventListener('change', this.onMotionPref);
      else if (reducedMotionQuery.removeListener) reducedMotionQuery.removeListener(this.onMotionPref);
    }
    sceneControllers.delete(this.hero);
  }

  setState({season, period, motion, imageSrc}) {
    this.season = season;
    this.period = period;
    this.motion = motion;

    const mode = `${season}-${period}`;
    if (this.particleMode !== mode) {
      this.particleMode = mode;
      this.particles = this.createParticles(season, period);
    }

    if (imageSrc && this.imageSrc !== imageSrc) {
      this.imageSrc = imageSrc;
      this.image = null;
      const expectedSrc = imageSrc;
      loadSceneImage(expectedSrc, (img) => {
        if (this.disposed || this.imageSrc !== expectedSrc) return;
        this.image = img;
        this.renderFrame();
        this.syncPlayback();
      }, () => {
        if (this.disposed || this.imageSrc !== expectedSrc) return;
        const fallbackSrc = './assets/coast.jpg?v=beamless';
        if (expectedSrc === fallbackSrc) return;
        this.imageSrc = fallbackSrc;
        loadSceneImage(fallbackSrc, (img) => {
          if (this.disposed || this.imageSrc !== fallbackSrc) return;
          this.image = img;
          this.renderFrame();
          this.syncPlayback();
        }, () => {});
      });
    }

    this.resize();
    this.syncPlayback();
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(0, Math.round(rect.width));
    const height = Math.max(0, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (width === this.width && height === this.height && dpr === this.dpr) return;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(width * dpr));
    this.canvas.height = Math.max(1, Math.round(height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.shouldAnimate()) this.renderFrame();
  }

  shouldAnimate() {
    if (this.disposed || !this.canvas || !this.ctx || !this.hero.isConnected) return false;
    if (this.motion !== 'on' || !this.inView || document.hidden) return false;
    if (reducedMotionQuery && reducedMotionQuery.matches) return false;
    return this.width > 0 && this.height > 0;
  }

  syncPlayback() {
    if (this.shouldAnimate()) {
      this.start();
    } else {
      this.stop();
      if (this.ctx && this.width > 0 && this.height > 0 && this.motion !== 'on') {
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
    }
  }

  start() {
    if (this.rafId) return;
    this.lastFrame = performance.now();
    const tick = (now) => {
      if (!this.shouldAnimate()) {
        this.rafId = 0;
        if (!this.hero.isConnected) this.dispose();
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.time += dt;
      this.update(dt);
      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  getSceneBox() {
    const w = this.width;
    const h = this.height;
    const isMobileHero = this.hero.classList.contains('hero') && window.innerWidth <= 760;
    const bgW = isMobileHero ? Math.max(w, 560) : w;
    const bgH = h;
    const ox = w - bgW;
    const oy = 0;
    return {ox, oy, bgW, bgH};
  }

  createClouds() {
    return Array.from({length: 5}, (_, i) => ({
      x: 0.22 + hashSeed(i, 1) * 0.62,
      y: 0.1 + hashSeed(i, 2) * 0.31,
      rx: 0.065 + hashSeed(i, 3) * 0.055,
      ry: 0.025 + hashSeed(i, 4) * 0.022,
      speed: 0.0028 + hashSeed(i, 5) * 0.0032,
      alpha: 0.11 + hashSeed(i, 6) * 0.1,
      phase: hashSeed(i, 7) * Math.PI * 2,
    }));
  }

  createGlints() {
    return Array.from({length: 28}, (_, i) => {
      const depth = hashSeed(i, 11);
      return {
        offset: (hashSeed(i, 12) - 0.5) * 2,
        ny: 0.682 + depth * 0.3,
        width: 0.012 + depth * 0.036,
        speed: 0.9 + hashSeed(i, 13) * 1.9,
        phase: hashSeed(i, 14) * Math.PI * 2,
        drift: 0.0018 + hashSeed(i, 15) * 0.0035,
      };
    });
  }

  createStars() {
    return Array.from({length: 24}, (_, i) => ({
      nx: 0.16 + hashSeed(i, 21) * 0.41,
      ny: 0.04 + hashSeed(i, 22) * 0.39,
      r: 0.7 + hashSeed(i, 23) * 1.5,
      speed: 1.1 + hashSeed(i, 24) * 2.2,
      phase: hashSeed(i, 25) * Math.PI * 2,
      cross: i < 4,
    }));
  }

  createBirds() {
    return Array.from({length: 3}, (_, i) => ({
      nx: 0.28 + i * 0.13 + hashSeed(i, 31) * 0.04,
      ny: 0.15 + i * 0.065 + hashSeed(i, 32) * 0.04,
      scale: 0.68 + i * 0.18,
      speed: 0.0075 + i * 0.0022,
      flap: 2.8 + hashSeed(i, 33) * 1.1,
      phase: hashSeed(i, 34) * Math.PI * 2,
    }));
  }

  createSmoke() {
    return Array.from({length: 10}, (_, i) => ({
      age: i / 10,
      wobble: hashSeed(i, 41) * Math.PI * 2,
      spread: 0.6 + hashSeed(i, 42) * 0.55,
    }));
  }

  createParticles(season, period) {
    if (season === 'spring') {
      return Array.from({length: 40}, (_, i) => {
        const depth = 0.35 + hashSeed(i, 51) * 0.65;
        return {
          nx: 0.26 + hashSeed(i, 52) * 0.8,
          ny: hashSeed(i, 53),
          depth,
          size: 3.8 + depth * 6.0,
          vx: -(0.011 + depth * 0.017),
          vy: 0.032 + depth * 0.045,
          sway: 0.008 + hashSeed(i, 54) * 0.014,
          spin: hashSeed(i, 55) * Math.PI * 2,
          spinSpeed: (hashSeed(i, 56) > 0.5 ? 1 : -1) * (1.2 + hashSeed(i, 57) * 2.1),
          phase: hashSeed(i, 58) * Math.PI * 2,
          tone: hashSeed(i, 59),
        };
      });
    }
    if (season === 'autumn') {
      return Array.from({length: 36}, (_, i) => {
        const depth = 0.35 + hashSeed(i, 61) * 0.65;
        return {
          nx: 0.26 + hashSeed(i, 62) * 0.8,
          ny: hashSeed(i, 63),
          depth,
          size: 4.2 + depth * 6.6,
          vx: -(0.013 + depth * 0.022),
          vy: 0.038 + depth * 0.048,
          sway: 0.012 + hashSeed(i, 64) * 0.018,
          spin: hashSeed(i, 65) * Math.PI * 2,
          spinSpeed: (hashSeed(i, 66) > 0.5 ? 1 : -1) * (1.4 + hashSeed(i, 67) * 2.6),
          phase: hashSeed(i, 68) * Math.PI * 2,
          tone: hashSeed(i, 69),
        };
      });
    }
    if (season === 'winter') {
      return Array.from({length: 56}, (_, i) => {
        const depth = 0.28 + hashSeed(i, 71) * 0.72;
        return {
          nx: 0.12 + hashSeed(i, 72) * 0.96,
          ny: hashSeed(i, 73),
          depth,
          size: 1.2 + depth * 3.0,
          vx: -(0.008 + depth * 0.015),
          vy: 0.026 + depth * 0.056,
          sway: 0.007 + hashSeed(i, 74) * 0.012,
          phase: hashSeed(i, 75) * Math.PI * 2,
        };
      });
    }
    if (season === 'summer' && period === 'night') {
      return Array.from({length: 24}, (_, i) => ({
        baseX: 0.54 + hashSeed(i, 81) * 0.43,
        baseY: 0.57 + hashSeed(i, 82) * 0.38,
        nx: 0.54 + hashSeed(i, 81) * 0.43,
        ny: 0.57 + hashSeed(i, 82) * 0.38,
        rx: 0.018 + hashSeed(i, 83) * 0.036,
        ry: 0.022 + hashSeed(i, 84) * 0.045,
        speedX: 0.4 + hashSeed(i, 85) * 0.65,
        speedY: 0.45 + hashSeed(i, 86) * 0.72,
        pulse: 1.1 + hashSeed(i, 87) * 1.9,
        phase: hashSeed(i, 88) * Math.PI * 2,
        size: 1.6 + hashSeed(i, 89) * 2.2,
      }));
    }
    return Array.from({length: 20}, (_, i) => {
      const depth = 0.3 + hashSeed(i, 91) * 0.7;
      return {
        nx: 0.24 + hashSeed(i, 92) * 0.76,
        ny: 0.14 + hashSeed(i, 93) * 0.82,
        depth,
        size: 1.1 + depth * 1.9,
        vx: 0.005 + depth * 0.009,
        vy: -(0.004 + hashSeed(i, 94) * 0.008),
        sway: 0.004 + hashSeed(i, 95) * 0.006,
        phase: hashSeed(i, 96) * Math.PI * 2,
      };
    });
  }

  update(dt) {
    const t = this.time;
    const gust = Math.sin(t * 0.45) * 0.65 + Math.sin(t * 0.17 + 1.2) * 0.35;

    for (const cloud of this.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x > 0.98) cloud.x = 0.14;
    }

    if (this.period === 'day') {
      for (const bird of this.birds) {
        bird.nx += bird.speed * dt;
        if (bird.nx > 0.76) bird.nx = 0.2;
      }
    }

    for (const puff of this.smoke) {
      puff.age += dt * 0.16;
      if (puff.age >= 1) puff.age -= 1;
    }

    for (const p of this.particles) {
      if (this.season === 'summer' && this.period === 'night') {
        p.nx = p.baseX + Math.sin(t * p.speedX + p.phase) * p.rx;
        p.ny = p.baseY + Math.cos(t * p.speedY + p.phase * 1.3) * p.ry;
        continue;
      }
      if (this.season === 'summer') {
        p.nx += (p.vx + gust * 0.005 * p.depth) * dt;
        p.ny += (p.vy + Math.sin(t * 0.9 + p.phase) * p.sway) * dt;
        if (p.nx > 1.04) p.nx = 0.2;
        if (p.ny < 0.08) p.ny = 0.96;
        if (p.ny > 1.02) p.ny = 0.14;
        continue;
      }
      p.nx += (p.vx + gust * 0.014 * p.depth + Math.sin(t * 1.35 + p.phase) * p.sway) * dt;
      p.ny += p.vy * dt;
      if (p.spinSpeed) p.spin += p.spinSpeed * dt;
      if (p.ny > 1.06) {
        p.ny = -0.06;
        p.nx = 0.28 + Math.random() * 0.78;
      }
      if (p.nx < 0.06) {
        p.nx = 1.06;
      }
    }
  }

  renderFrame() {
    const ctx = this.ctx;
    if (!ctx || this.width <= 0 || this.height <= 0) return;
    ctx.clearRect(0, 0, this.width, this.height);
    const box = this.getSceneBox();

    if (this.image) {
      this.drawOcean(ctx, box);
    }
    this.drawWaterGlints(ctx, box);
    this.drawSky(ctx, box);
    this.drawArchitecture(ctx, box);
    this.drawParticles(ctx, box);
  }

  drawOcean(ctx, box) {
    const img = this.image;
    const natW = img.naturalWidth;
    const natH = img.naturalHeight / 2;
    const syBase = this.period === 'night' ? natH : 0;
    const {ox, oy, bgW, bgH} = box;
    const t = this.time;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ox, oy + bgH * 0.67);
    ctx.lineTo(ox + bgW * 0.452, oy + bgH * 0.67);
    // Dip smoothly beneath the sailboat hull so the boat stays crisp
    ctx.lineTo(ox + bgW * 0.460, oy + bgH * 0.715);
    ctx.lineTo(ox + bgW * 0.504, oy + bgH * 0.715);
    ctx.lineTo(ox + bgW * 0.514, oy + bgH * 0.67);
    ctx.lineTo(ox + bgW * 0.635, oy + bgH * 0.67);
    ctx.quadraticCurveTo(ox + bgW * 0.59, oy + bgH * 0.75, ox + bgW * 0.552, oy + bgH * 0.855);
    ctx.quadraticCurveTo(ox + bgW * 0.515, oy + bgH * 0.935, ox + bgW * 0.478, oy + bgH);
    ctx.lineTo(ox, oy + bgH);
    ctx.closePath();
    ctx.clip();

    const startY = Math.floor(bgH * 0.668);
    const endY = Math.ceil(bgH);
    const spanY = Math.max(1, endY - startY);
    const sliceH = bgH > 220 ? 3 : 2;
    const maxAmp = Math.max(1.8, Math.min(6.4, bgW * 0.0044));

    for (let y = startY; y < endY; y += sliceH) {
      const p = (y - startY) / spanY; // 0 horizon -> 1 foreground
      const persp = Math.pow(p, 1.5);
      const dx = (
        Math.sin(p * 18.0 - t * 1.45) * 0.62 +
        Math.sin(p * 33.0 + t * 0.95) * 0.25 +
        Math.sin(p * 7.5 - t * 0.62) * 0.3
      ) * maxAmp * persp;
      const dy = Math.cos(p * 14.0 - t * 1.15) * (p * 1.35);

      const srcY = syBase + ((y + dy) / bgH) * natH;
      const clampedSrcY = Math.max(syBase, Math.min(syBase + natH - 1, srcY));
      const drawH = Math.min(sliceH + 0.6, endY - y + 0.6);
      const srcH = Math.max(0.5, (drawH / bgH) * natH);
      const safeSrcH = Math.min(srcH, syBase + natH - clampedSrcY);

      ctx.drawImage(
        img,
        0, clampedSrcY, natW, safeSrcH,
        ox + dx - maxAmp, oy + y, bgW + maxAmp * 2, drawH
      );
    }

    ctx.restore();
  }

  drawWaterGlints(ctx, box) {
    const {ox, oy, bgW, bgH} = box;
    const t = this.time;
    const isAutumn = this.season === 'autumn';
    const isNight = this.period === 'night';
    const center = isAutumn ? 0.515 : (this.season === 'winter' ? 0.37 : 0.385);
    const spreadBase = isAutumn ? 0.095 : 0.088;

    let color = '255, 255, 255';
    if (isAutumn) color = isNight ? '255, 224, 150' : '255, 212, 130';
    else if (isNight) color = this.season === 'winter' ? '220, 238, 255' : '242, 232, 185';
    else if (this.season === 'winter') color = '235, 248, 255';

    ctx.save();
    for (const g of this.glints) {
      const shimmer = 0.5 + 0.5 * Math.sin(t * g.speed + g.phase);
      if (shimmer < 0.18) continue;
      const depth = (g.ny - 0.68) / 0.32;
      const spread = spreadBase * (0.45 + depth * 0.95);
      const gx = ox + (center + g.offset * spread + Math.sin(t * 0.7 + g.phase) * g.drift) * bgW;
      const gy = oy + g.ny * bgH;
      const gw = g.width * bgW * (0.7 + 0.5 * shimmer);
      const gh = Math.max(1, (1 + depth * 1.6) * (bgH / 340));
      const alpha = (isNight ? 0.52 : 0.42) * (shimmer - 0.15) * (0.45 + depth * 0.55);

      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gw * 0.55);
      grad.addColorStop(0, `rgba(${color}, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(gx - gw * 0.6, gy - gh, gw * 1.2, gh * 2);
    }

    // Subtle lapping surf highlights along the rocky shoreline
    const surfColor = isNight ? '195, 224, 255' : '255, 255, 255';
    for (let i = 0; i < 4; i++) {
      const wave = (t * 0.24 + i * 0.25) % 1;
      const alpha = Math.sin(wave * Math.PI) * (isNight ? 0.17 : 0.25);
      const sx = ox + (0.505 + wave * 0.042 + i * 0.011) * bgW;
      const sy = oy + (0.835 + i * 0.032 - wave * 0.015) * bgH;
      const rx = bgW * (0.024 + (1 - wave) * 0.02);
      const ry = Math.max(1.5, bgH * 0.008);
      ctx.strokeStyle = `rgba(${surfColor}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1, bgH * 0.004);
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, -0.32, Math.PI * 0.92, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSky(ctx, box) {
    const {ox, oy, bgW, bgH} = box;
    const t = this.time;
    const isNight = this.period === 'night';

    // Drifting translucent cloud wisps
    const cloudTint = isNight
      ? '150, 185, 235'
      : (this.season === 'autumn' ? '255, 212, 182' : (this.season === 'spring' ? '255, 238, 246' : '255, 255, 255'));
    ctx.save();
    for (const c of this.clouds) {
      const fade = Math.sin(((c.x - 0.14) / 0.84) * Math.PI);
      const alpha = c.alpha * Math.max(0, fade) * (isNight ? 0.55 : 0.85);
      if (alpha < 0.01) continue;
      const cx = ox + c.x * bgW;
      const cy = oy + (c.y + Math.sin(t * 0.25 + c.phase) * 0.006) * bgH;
      const rx = c.rx * bgW;
      const ry = c.ry * bgH;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / Math.max(1, rx));
      const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
      grad.addColorStop(0, `rgba(${cloudTint}, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${cloudTint}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (isNight) {
      // Asynchronously twinkling stars
      for (const s of this.stars) {
        const twinkle = 0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(t * s.speed + s.phase), 2);
        const sx = ox + s.nx * bgW;
        const sy = oy + s.ny * bgH;
        const r = s.r * (0.75 + 0.4 * twinkle) * Math.min(1.2, bgH / 320);
        ctx.fillStyle = `rgba(244, 249, 255, ${(twinkle * 0.88).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.6, r), 0, Math.PI * 2);
        ctx.fill();
        if (s.cross && twinkle > 0.55) {
          const arm = r * 3.8 * twinkle;
          ctx.strokeStyle = `rgba(232, 243, 255, ${((twinkle - 0.5) * 1.1).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }
      }

      // Occasional faint shooting star (~14s cycle)
      const meteorCycle = t % 14.5;
      if (meteorCycle < 0.85) {
        const progress = meteorCycle / 0.85;
        const ease = 1 - Math.pow(1 - progress, 2);
        const mx = ox + (0.24 + ease * 0.24) * bgW;
        const my = oy + (0.08 + ease * 0.14) * bgH;
        const tailX = mx - bgW * 0.055;
        const tailY = my - bgH * 0.032;
        const alpha = Math.sin(progress * Math.PI) * 0.72;
        const grad = ctx.createLinearGradient(mx, my, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(200, 226, 255, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }

      // Winter night gently breathing aurora ribbons
      if (this.season === 'winter') {
        for (let r = 0; r < 2; r++) {
          const breathe = 0.5 + 0.5 * Math.sin(t * (0.38 + r * 0.14) + r * 2.1);
          const alpha = 0.09 + breathe * 0.12;
          const x1 = ox + (0.22 + r * 0.06) * bgW;
          const x2 = ox + (0.45 + r * 0.04) * bgW;
          const yBase = oy + (0.39 + r * 0.05 + Math.sin(t * 0.3 + r) * 0.012) * bgH;
          ctx.beginPath();
          ctx.moveTo(x1, yBase);
          for (let i = 1; i <= 8; i++) {
            const u = i / 8;
            const px = x1 + (x2 - x1) * u;
            const py = yBase + Math.sin(u * Math.PI * 2.2 + t * 0.45 + r) * bgH * 0.035;
            ctx.lineTo(px, py);
          }
          const grad = ctx.createLinearGradient(x1, yBase, x2, yBase);
          grad.addColorStop(0, 'rgba(65, 232, 200, 0)');
          grad.addColorStop(0.5, `rgba(82, 238, 208, ${alpha.toFixed(3)})`);
          grad.addColorStop(1, 'rgba(105, 195, 255, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(6, bgH * 0.065);
          ctx.lineCap = 'round';
          ctx.filter = 'blur(8px)';
          ctx.stroke();
          ctx.filter = 'none';
        }
      }
    } else {
      // Minimal gliding distant seabirds on daytime scenes
      const birdColor = this.season === 'autumn' ? 'rgba(255, 242, 228, 0.72)' : 'rgba(255, 255, 255, 0.72)';
      ctx.strokeStyle = birdColor;
      ctx.lineCap = 'round';
      for (const b of this.birds) {
        const edgeFade = Math.sin(((b.nx - 0.2) / 0.56) * Math.PI);
        if (edgeFade <= 0.05) continue;
        const bx = ox + b.nx * bgW;
        const by = oy + (b.ny + Math.sin(t * 0.85 + b.phase) * 0.012) * bgH;
        const span = Math.max(4, bgW * 0.0085) * b.scale;
        const wingY = Math.sin(t * b.flap + b.phase) * span * 0.44;
        ctx.globalAlpha = Math.min(0.85, edgeFade * 1.2);
        ctx.lineWidth = Math.max(1, span * 0.13);
        ctx.beginPath();
        ctx.moveTo(bx - span, by + wingY * 0.55);
        ctx.quadraticCurveTo(bx - span * 0.45, by - span * 0.35 + wingY, bx, by);
        ctx.quadraticCurveTo(bx + span * 0.45, by - span * 0.35 + wingY, bx + span, by + wingY * 0.55);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  drawArchitecture(ctx, box) {
    const {ox, oy, bgW, bgH} = box;
    const t = this.time;
    const isNight = this.period === 'night';

    // Gentle curling chimney smoke rising from exact chimney tip
    const chimX = ox + 0.884 * bgW;
    const chimY = oy + 0.398 * bgH;
    const smokeRgb = isNight ? '186, 206, 236' : '248, 250, 253';
    ctx.save();
    for (const puff of this.smoke) {
      const a = puff.age;
      const sx = chimX + a * bgW * 0.048 + Math.sin(t * 0.9 + puff.wobble + a * 3.8) * bgW * 0.008 * a;
      const sy = chimY - a * bgH * 0.21;
      const r = bgH * (0.012 + a * 0.046) * puff.spread;
      const alpha = Math.sin(a * Math.PI) * (isNight ? 0.16 : 0.28);
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      grad.addColorStop(0, `rgba(${smokeRgb}, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${smokeRgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isNight) {
      // Warm breathing lantern core halo synced gently with the 11s sweep
      const pulse = 0.72 + 0.28 * Math.sin(t * ((Math.PI * 2) / 11));
      const lx = ox + 0.78 * bgW;
      const ly = oy + 0.315 * bgH;
      const lr = Math.max(18, bgH * 0.13);
      const lanternGrad = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr);
      lanternGrad.addColorStop(0, `rgba(255, 238, 178, ${(0.42 * pulse).toFixed(3)})`);
      lanternGrad.addColorStop(0.35, `rgba(255, 198, 108, ${(0.22 * pulse).toFixed(3)})`);
      lanternGrad.addColorStop(1, 'rgba(255, 178, 84, 0)');
      ctx.fillStyle = lanternGrad;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();

      // Subtle warm cottage window breathing glow
      const winPulse = 0.68 + 0.32 * Math.sin(t * 0.85 + 0.7);
      const windows = [
        [0.826, 0.555, 0.048],
        [0.894, 0.585, 0.044],
        [0.78, 0.54, 0.03],
      ];
      for (const [wx, wy, wr] of windows) {
        const x = ox + wx * bgW;
        const y = oy + wy * bgH;
        const rad = Math.max(8, bgH * wr);
        const wGrad = ctx.createRadialGradient(x, y, 0, x, y, rad);
        wGrad.addColorStop(0, `rgba(255, 214, 128, ${(0.22 * winPulse).toFixed(3)})`);
        wGrad.addColorStop(1, 'rgba(255, 182, 86, 0)');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawParticles(ctx, box) {
    const {ox, oy, bgW, bgH} = box;
    const t = this.time;
    const scaleFactor = Math.min(1.25, Math.max(0.55, bgH / 340));

    ctx.save();
    if (this.season === 'spring') {
      for (const p of this.particles) {
        const x = ox + p.nx * bgW;
        const y = oy + p.ny * bgH;
        const sz = p.size * scaleFactor;
        const flip = Math.cos(p.spin);
        const alpha = (0.35 + p.depth * 0.5) * (this.period === 'night' ? 0.78 : 0.95);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.spin * 0.65);
        ctx.scale(1, Math.max(0.28, Math.abs(flip)));
        ctx.fillStyle = p.tone > 0.5
          ? `rgba(255, 214, 230, ${Math.min(1, alpha + 0.12).toFixed(3)})`
          : `rgba(255, 166, 200, ${Math.min(1, alpha + 0.1).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, -sz * 0.5);
        ctx.bezierCurveTo(sz * 0.85, -sz * 0.65, sz * 0.95, sz * 0.45, 0, sz * 0.65);
        ctx.bezierCurveTo(-sz * 0.95, sz * 0.45, -sz * 0.85, -sz * 0.65, 0, -sz * 0.5);
        ctx.fill();
        ctx.restore();
      }
    } else if (this.season === 'autumn') {
      for (const p of this.particles) {
        const x = ox + p.nx * bgW;
        const y = oy + p.ny * bgH;
        const sz = p.size * scaleFactor;
        const flip = Math.cos(p.spin);
        const alpha = (0.4 + p.depth * 0.5) * (this.period === 'night' ? 0.78 : 0.95);
        const leafColor = p.tone > 0.66
          ? `rgba(206, 68, 38, ${Math.min(1, alpha + 0.12).toFixed(3)})`
          : (p.tone > 0.33 ? `rgba(232, 122, 42, ${Math.min(1, alpha + 0.12).toFixed(3)})` : `rgba(244, 176, 56, ${Math.min(1, alpha + 0.1).toFixed(3)})`);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.spin * 0.7);
        ctx.scale(1, Math.max(0.32, Math.abs(flip)));
        ctx.fillStyle = leafColor;
        ctx.beginPath();
        ctx.moveTo(0, -sz * 0.8);
        ctx.quadraticCurveTo(sz * 0.8, -sz * 0.1, 0, sz * 0.8);
        ctx.quadraticCurveTo(-sz * 0.8, -sz * 0.1, 0, -sz * 0.8);
        ctx.fill();
        ctx.restore();
      }
    } else if (this.season === 'winter') {
      // Gentle drifting coastal mist band
      const mistShift = Math.sin(t * 0.19) * bgW * 0.08;
      const mistAlpha = this.period === 'night' ? 0.11 : 0.18;
      const mx = ox + bgW * 0.56 + mistShift;
      const my = oy + bgH * 0.64;
      const mrx = bgW * 0.36;
      const mry = bgH * 0.14;
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(1, mry / Math.max(1, mrx));
      const mistGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, mrx);
      mistGrad.addColorStop(0, `rgba(214, 234, 255, ${mistAlpha})`);
      mistGrad.addColorStop(1, 'rgba(214, 234, 255, 0)');
      ctx.fillStyle = mistGrad;
      ctx.beginPath();
      ctx.arc(0, 0, mrx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (const p of this.particles) {
        const x = ox + p.nx * bgW;
        const y = oy + p.ny * bgH;
        const r = Math.max(0.7, p.size * scaleFactor);
        const alpha = (0.3 + p.depth * 0.58) * (this.period === 'night' ? 0.9 : 0.82);
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 1.9);
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(220, 238, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.season === 'summer' && this.period === 'night') {
      // Warm organic fireflies over the cliff flowers
      for (const p of this.particles) {
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * p.pulse + p.phase), 1.8);
        if (pulse < 0.08) continue;
        const x = ox + p.nx * bgW;
        const y = oy + p.ny * bgH;
        const r = p.size * scaleFactor * (0.85 + pulse * 0.45);
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 3.8);
        grad.addColorStop(0, `rgba(255, 248, 178, ${(0.82 * pulse).toFixed(3)})`);
        grad.addColorStop(0.35, `rgba(232, 248, 128, ${(0.34 * pulse).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(180, 232, 92, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Subtle sunlit sea-breeze motes on summer day
      for (const p of this.particles) {
        const pulse = 0.4 + 0.6 * Math.sin(t * 1.3 + p.phase);
        const x = ox + p.nx * bgW;
        const y = oy + p.ny * bgH;
        const r = Math.max(0.7, p.size * scaleFactor);
        ctx.fillStyle = `rgba(255, 253, 240, ${(0.34 * p.depth * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function paintLighthouse(hero, choice, now = new Date()) {
  const {season, period} = lighthouseAt(now, choice);
  const imageSrc = './assets/coast-' + season + '.jpg?v=beamless';
  if (hero.dataset.season !== season) {
    hero.dataset.season = season;
    hero.style.setProperty('--coast', 'url("' + imageSrc + '")');
    loadSceneImage(imageSrc, () => {}, () => {
      if (hero.dataset.season === season) hero.style.setProperty('--coast', 'url("./assets/coast.jpg?v=beamless")');
    });
  }
  hero.dataset.period = period;
  const motion = choice.motion === 'off' ? 'off' : 'on';
  hero.dataset.motion = motion;

  let controller = sceneControllers.get(hero);
  if (!controller && hero.querySelector('.hero-motion')) {
    controller = new LighthouseScene(hero);
    sceneControllers.set(hero, controller);
  }
  if (controller) {
    controller.setState({season, period, motion, imageSrc});
  }
}
