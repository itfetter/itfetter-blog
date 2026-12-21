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
    this.pointer = {tx: 0, ty: 0, x: 0, y: 0, active: false, lastMove: 0};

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
    this.onPointerMove = (event) => {
      const rect = this.hero.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      this.pointer.tx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      this.pointer.ty = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
      this.pointer.active = true;
      this.pointer.lastMove = performance.now();
    };
    this.onPointerLeave = () => {
      this.pointer.active = false;
    };

    this.hero.addEventListener('pointermove', this.onPointerMove, {passive: true});
    this.hero.addEventListener('pointerleave', this.onPointerLeave, {passive: true});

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
    this.hero.removeEventListener('pointermove', this.onPointerMove);
    this.hero.removeEventListener('pointerleave', this.onPointerLeave);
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
      this.update(dt, now);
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
    const isHero = this.hero.classList.contains('hero');
    const isMobileHero = isHero && window.innerWidth <= 760;
    const baseW = isMobileHero ? Math.max(w, 560) : w;
    const pad = Math.max(10, Math.round(w * 0.014));
    const parallaxPx = Math.min(pad, isMobileHero ? 4 : (isHero ? 7 : 5));
    const bgW = baseW + pad * 2;
    const bgH = h + pad * 2;
    const ox = (w - baseW) - pad + this.pointer.x * parallaxPx;
    const oy = -pad + this.pointer.y * parallaxPx * 0.55;
    return {ox, oy, bgW, bgH};
  }

  createClouds() {
    return Array.from({length: 5}, (_, i) => ({
      x: 0.2 + hashSeed(i, 1) * 0.65,
      y: 0.08 + hashSeed(i, 2) * 0.34,
      rx: 0.07 + hashSeed(i, 3) * 0.06,
      ry: 0.025 + hashSeed(i, 4) * 0.025,
      speed: 0.003 + hashSeed(i, 5) * 0.004,
      alpha: 0.1 + hashSeed(i, 6) * 0.1,
      phase: hashSeed(i, 7) * Math.PI * 2,
    }));
  }

  createGlints() {
    return Array.from({length: 34}, (_, i) => {
      const depth = hashSeed(i, 11);
      return {
        offset: (hashSeed(i, 12) - 0.5) * 2,
        ny: 0.678 + depth * 0.305,
        width: 0.012 + depth * 0.042,
        speed: 0.9 + hashSeed(i, 13) * 2.1,
        phase: hashSeed(i, 14) * Math.PI * 2,
        drift: 0.002 + hashSeed(i, 15) * 0.004,
      };
    });
  }

  createStars() {
    return Array.from({length: 30}, (_, i) => ({
      nx: 0.14 + hashSeed(i, 21) * 0.44,
      ny: 0.04 + hashSeed(i, 22) * 0.4,
      r: 0.6 + hashSeed(i, 23) * 1.5,
      speed: 1.0 + hashSeed(i, 24) * 2.4,
      phase: hashSeed(i, 25) * Math.PI * 2,
      cross: i < 5,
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
    return Array.from({length: 12}, (_, i) => ({
      age: i / 12,
      wobble: hashSeed(i, 41) * Math.PI * 2,
      spread: 0.6 + hashSeed(i, 42) * 0.6,
    }));
  }

  createParticles(season, period) {
    return Array.from({length: 48}, (_, i) => {
      const depth = 0.25 + hashSeed(i, 51) * 0.75;
      const bokeh = i >= 40;
      return {
        nx: 0.14 + hashSeed(i, 52) * 0.92,
        ny: hashSeed(i, 53),
        baseX: 0.54 + hashSeed(i, 81) * 0.44,
        baseY: 0.56 + hashSeed(i, 82) * 0.4,
        rx: 0.02 + hashSeed(i, 83) * 0.036,
        ry: 0.022 + hashSeed(i, 84) * 0.044,
        speedX: 0.35 + hashSeed(i, 85) * 0.65,
        speedY: 0.4 + hashSeed(i, 86) * 0.72,
        depth,
        bokeh,
        size: season === 'winter' ? (1.4 + depth * 3.6) : (1.5 + depth * 5.2),
        vx: -(0.012 + depth * 0.022),
        vy: 0.03 + depth * 0.055,
        sway: 0.009 + hashSeed(i, 54) * 0.016,
        spin: hashSeed(i, 55) * Math.PI * 2,
        spinSpeed: (hashSeed(i, 56) > 0.5 ? 1 : -1) * (1.2 + hashSeed(i, 57) * 2.5),
        pulse: 1.0 + hashSeed(i, 87) * 2.0,
        phase: hashSeed(i, 58) * Math.PI * 2,
        tone: hashSeed(i, 59),
      };
    });
  }

  update(dt, now) {
    const t = this.time;
    const idle = !this.pointer.active && (now - this.pointer.lastMove > 2200);
    const goalX = idle ? Math.sin(t * 0.45) * 0.55 : this.pointer.tx;
    const goalY = idle ? Math.sin(t * 0.32 + 0.8) * 0.4 : this.pointer.ty;
    this.pointer.x += (goalX - this.pointer.x) * Math.min(1, dt * 4);
    this.pointer.y += (goalY - this.pointer.y) * Math.min(1, dt * 4);

    const gust = Math.sin(t * 0.55) * 0.7 + Math.sin(t * 0.22 + 1.2) * 0.3;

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
      puff.age += dt * 0.17;
      if (puff.age >= 1) puff.age -= 1;
    }

    for (const p of this.particles) {
      if (this.season === 'summer' && this.period === 'night') {
        p.nx = p.baseX + Math.sin(t * p.speedX + p.phase) * p.rx;
        p.ny = p.baseY + Math.cos(t * p.speedY + p.phase * 1.3) * p.ry;
        continue;
      }
      if (this.season === 'summer') {
        p.nx += (0.006 + p.depth * 0.01 + gust * 0.005 * p.depth) * dt;
        p.ny += (-(0.004 + p.depth * 0.008) + Math.sin(t * 0.9 + p.phase) * 0.005) * dt;
        if (p.nx > 1.04) p.nx = 0.2;
        if (p.ny < 0.08) p.ny = 0.96;
        if (p.ny > 1.02) p.ny = 0.14;
        continue;
      }
      p.nx += (p.vx + gust * 0.015 * p.depth + Math.sin(t * 1.4 + p.phase) * p.sway) * dt;
      p.ny += p.vy * dt;
      p.spin += p.spinSpeed * dt;
      if (p.ny > 1.08) {
        p.ny = -0.06;
        p.nx = 0.24 + Math.random() * 0.84;
      }
      if (p.nx < 0.04) {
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
      const natW = this.image.naturalWidth;
      const natH = this.image.naturalHeight / 2;
      const syBase = this.period === 'night' ? natH : 0;
      ctx.drawImage(this.image, 0, syBase, natW, natH, box.ox, box.oy, box.bgW, box.bgH);
      this.drawOcean(ctx, this.image, syBase, natW, natH, box);
      this.drawWindSway(ctx, this.image, syBase, natW, natH, box);
      if (this.hero.dataset.canvasReady !== '1') this.hero.dataset.canvasReady = '1';
    }
    this.drawWaterGlints(ctx, box);
    this.drawSky(ctx, box);
    this.drawArchitecture(ctx, box);
    this.drawVolumetricLight(ctx, box);
    this.drawParticles(ctx, box);
  }

  drawOcean(ctx, img, syBase, natW, natH, box) {
    const {ox, oy, bgW, bgH} = box;
    const t = this.time;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ox, oy + bgH * 0.668);
    ctx.lineTo(ox + bgW * 0.452, oy + bgH * 0.668);
    // Dip smoothly beneath the sailboat hull so the boat stays crisp
    ctx.lineTo(ox + bgW * 0.460, oy + bgH * 0.715);
    ctx.lineTo(ox + bgW * 0.504, oy + bgH * 0.715);
    ctx.lineTo(ox + bgW * 0.514, oy + bgH * 0.668);
    ctx.lineTo(ox + bgW * 0.635, oy + bgH * 0.668);
    ctx.quadraticCurveTo(ox + bgW * 0.59, oy + bgH * 0.75, ox + bgW * 0.552, oy + bgH * 0.855);
    ctx.quadraticCurveTo(ox + bgW * 0.515, oy + bgH * 0.935, ox + bgW * 0.478, oy + bgH);
    ctx.lineTo(ox, oy + bgH);
    ctx.closePath();
    ctx.clip();

    const startY = Math.floor(bgH * 0.666);
    const endY = Math.ceil(bgH);
    const spanY = Math.max(1, endY - startY);
    const sliceH = bgH > 220 ? 3 : 2;
    const maxAmp = Math.max(2.2, Math.min(7.4, bgW * 0.0056));

    for (let y = startY; y < endY; y += sliceH) {
      const p = (y - startY) / spanY;
      const persp = Math.pow(p, 1.45);
      const dx = (
        Math.sin(p * 17.0 - t * 1.65) * 0.62 +
        Math.sin(p * 31.0 + t * 1.15) * 0.25 +
        Math.sin(p * 8.0 - t * 0.72) * 0.32
      ) * maxAmp * persp;
      const dy = Math.cos(p * 14.0 - t * 1.25) * (p * 1.55);

      const srcY = syBase + ((y + dy) / bgH) * natH;
      const clampedSrcY = Math.max(syBase, Math.min(syBase + natH - 1, srcY));
      const drawH = Math.min(sliceH + 0.7, endY - y + 0.7);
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

  drawWindSway(ctx, img, syBase, natW, natH, box) {
    const {ox, oy, bgW, bgH} = box;
    const t = this.time;
    const gust = Math.sin(t * 0.65) * 0.6 + Math.sin(t * 1.35 + 1.1) * 0.4;

    // 1) Upper-right tree canopy swaying smoothly (clear of lighthouse dome at 0.78)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ox + bgW * 0.818, oy);
    ctx.lineTo(ox + bgW, oy);
    ctx.lineTo(ox + bgW, oy + bgH * 0.36);
    ctx.lineTo(ox + bgW * 0.818, oy + bgH * 0.31);
    ctx.closePath();
    ctx.clip();

    const cSlices = 14;
    const cMaxY = 0.36;
    for (let i = 0; i < cSlices; i++) {
      const u = i / cSlices;
      const ny0 = u * cMaxY;
      const ny1 = Math.min(cMaxY, ((i + 1) / cSlices) * cMaxY);
      const sway = (Math.sin(t * 1.85 + u * 3.8) * 0.6 + gust * 0.65) * (1 - u * 0.75) * Math.max(2.2, bgW * 0.0048);
      ctx.drawImage(
        img,
        natW * 0.81, syBase + natH * ny0, natW * 0.19, natH * (ny1 - ny0 + 0.008),
        ox + bgW * 0.81 + sway, oy + bgH * ny0, bgW * 0.19 + 4, bgH * (ny1 - ny0 + 0.008)
      );
    }
    ctx.restore();

    // 2) Spring overhanging blossom tips above the lighthouse finial
    if (this.season === 'spring') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox + bgW * 0.56, oy, bgW * 0.27, bgH * 0.105);
      ctx.clip();
      const swayTop = (Math.sin(t * 1.65 + 0.7) * 0.6 + gust * 0.5) * Math.max(2.0, bgW * 0.0044);
      ctx.drawImage(
        img,
        natW * 0.55, syBase, natW * 0.29, natH * 0.105,
        ox + bgW * 0.55 + swayTop, oy, bgW * 0.29, bgH * 0.105
      );
      ctx.restore();
    }

    // 3) Foreground flowers / reeds / bushes gentle breeze ripple
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ox + bgW * 0.58, oy + bgH);
    ctx.quadraticCurveTo(ox + bgW * 0.62, oy + bgH * 0.76, ox + bgW * 0.76, oy + bgH * 0.68);
    ctx.lineTo(ox + bgW, oy + bgH * 0.66);
    ctx.lineTo(ox + bgW, oy + bgH);
    ctx.closePath();
    ctx.clip();

    const fSlices = 18;
    const fyStart = 0.67;
    for (let i = 0; i < fSlices; i++) {
      const p = i / fSlices;
      const ny0 = fyStart + p * (1 - fyStart);
      const ny1 = fyStart + ((i + 1) / fSlices) * (1 - fyStart);
      const wave = Math.sin(t * 2.1 + p * 6.5) * 0.55 + gust * 0.45;
      const sway = wave * Math.sin(p * Math.PI) * Math.max(1.8, bgW * 0.004);
      ctx.drawImage(
        img,
        natW * 0.56, syBase + natH * ny0, natW * 0.44, natH * (ny1 - ny0 + 0.01),
        ox + bgW * 0.56 + sway, oy + bgH * ny0, bgW * 0.44 + 4, bgH * (ny1 - ny0 + 0.01)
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
      if (shimmer < 0.16) continue;
      const depth = (g.ny - 0.68) / 0.32;
      const spread = spreadBase * (0.45 + depth * 0.95);
      const gx = ox + (center + g.offset * spread + Math.sin(t * 0.7 + g.phase) * g.drift) * bgW;
      const gy = oy + g.ny * bgH;
      const gw = g.width * bgW * (0.7 + 0.55 * shimmer);
      const gh = Math.max(1, (1.1 + depth * 1.6) * (bgH / 320));
      const alpha = (isNight ? 0.6 : 0.46) * (shimmer - 0.14) * (0.45 + depth * 0.55);

      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gw * 0.55);
      grad.addColorStop(0, `rgba(${color}, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(gx - gw * 0.6, gy - gh, gw * 1.2, gh * 2);
    }

    const surfColor = isNight ? '195, 224, 255' : '255, 255, 255';
    for (let i = 0; i < 4; i++) {
      const wave = (t * 0.25 + i * 0.25) % 1;
      const alpha = Math.sin(wave * Math.PI) * (isNight ? 0.2 : 0.28);
      const sx = ox + (0.5 + wave * 0.044 + i * 0.01) * bgW;
      const sy = oy + (0.835 + i * 0.032 - wave * 0.016) * bgH;
      const rx = bgW * (0.024 + (1 - wave) * 0.02);
      const ry = Math.max(1.5, bgH * 0.009);
      ctx.strokeStyle = `rgba(${surfColor}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1, bgH * 0.0045);
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, -0.32, Math.PI * 0.9, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSky(ctx, box) {
    const {ox, oy, bgW, bgH} = box;
    const t = this.time;
    const isNight = this.period === 'night';

    const cloudTint = isNight
      ? '150, 185, 235'
      : (this.season === 'autumn' ? '255, 212, 182' : (this.season === 'spring' ? '255, 238, 246' : '255, 255, 255'));
    ctx.save();
    for (const c of this.clouds) {
      const fade = Math.sin(((c.x - 0.14) / 0.84) * Math.PI);
      const alpha = c.alpha * Math.max(0, fade) * (isNight ? 0.52 : 0.82);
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
      for (const s of this.stars) {
        const twinkle = 0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(t * s.speed + s.phase), 2);
        const sx = ox + s.nx * bgW;
        const sy = oy + s.ny * bgH;
        const r = s.r * (0.75 + 0.4 * twinkle) * Math.min(1.15, bgH / 300);
        ctx.fillStyle = `rgba(244, 249, 255, ${(twinkle * 0.9).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.6, r), 0, Math.PI * 2);
        ctx.fill();
        if (s.cross && twinkle > 0.56) {
          const arm = r * 4.0 * twinkle;
          ctx.strokeStyle = `rgba(232, 243, 255, ${((twinkle - 0.5) * 1.15).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
        }
      }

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

      if (this.season === 'winter') {
        for (let r = 0; r < 2; r++) {
          const breathe = 0.5 + 0.5 * Math.sin(t * (0.4 + r * 0.14) + r * 2.1);
          const alpha = 0.12 + breathe * 0.15;
          const x1 = ox + (0.2 + r * 0.06) * bgW;
          const x2 = ox + (0.46 + r * 0.05) * bgW;
          const yBase = oy + (0.39 + r * 0.05 + Math.sin(t * 0.35 + r) * 0.015) * bgH;
          ctx.beginPath();
          ctx.moveTo(x1, yBase);
          for (let i = 1; i <= 8; i++) {
            const u = i / 8;
            ctx.lineTo(x1 + (x2 - x1) * u, yBase + Math.sin(u * Math.PI * 2.2 + t * 0.55 + r) * bgH * 0.038);
          }
          const grad = ctx.createLinearGradient(x1, yBase, x2, yBase);
          grad.addColorStop(0, 'rgba(65, 232, 200, 0)');
          grad.addColorStop(0.5, `rgba(82, 238, 208, ${alpha.toFixed(3)})`);
          grad.addColorStop(1, 'rgba(105, 195, 255, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(7, bgH * 0.07);
          ctx.lineCap = 'round';
          ctx.filter = 'blur(8px)';
          ctx.stroke();
          ctx.filter = 'none';
        }
      }
    } else {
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

    const chimX = ox + 0.884 * bgW;
    const chimY = oy + 0.398 * bgH;
    const smokeRgb = isNight ? '186, 206, 236' : '248, 250, 253';
    ctx.save();
    for (const puff of this.smoke) {
      const a = puff.age;
      const sx = chimX + a * bgW * 0.055 + Math.sin(t * 1.1 + puff.wobble + a * 4.2) * bgW * 0.009 * a;
      const sy = chimY - a * bgH * 0.22;
      const r = bgH * (0.013 + a * 0.048) * puff.spread;
      const alpha = Math.sin(a * Math.PI) * (isNight ? 0.18 : 0.3);
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      grad.addColorStop(0, `rgba(${smokeRgb}, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${smokeRgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isNight) {
      const winPulse = 0.65 + 0.35 * Math.sin(t * 1.2 + 0.6) * (0.85 + 0.15 * Math.sin(t * 3.7));
      const windows = [
        [0.826, 0.555, 0.055],
        [0.894, 0.585, 0.05],
        [0.78, 0.54, 0.032],
      ];
      for (const [wx, wy, wr] of windows) {
        const x = ox + wx * bgW;
        const y = oy + wy * bgH;
        const rad = Math.max(8, bgH * wr);
        const wGrad = ctx.createRadialGradient(x, y, 0, x, y, rad);
        wGrad.addColorStop(0, `rgba(255, 216, 130, ${(0.28 * winPulse).toFixed(3)})`);
        wGrad.addColorStop(1, 'rgba(255, 180, 82, 0)');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawVolumetricLight(ctx, box) {
    const {ox, oy, bgW, bgH} = box;
    const t = this.time;
    const isNight = this.period === 'night';

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    if (!isNight) {
      const rayColor = this.season === 'autumn'
        ? '255, 212, 135'
        : (this.season === 'spring' ? '255, 235, 244' : '255, 250, 224');
      const srcX = this.season === 'autumn' ? ox + 0.54 * bgW : ox + 0.44 * bgW;
      const srcY = this.season === 'autumn' ? oy + 0.44 * bgH : oy - 0.14 * bgH;
      for (let i = 0; i < 4; i++) {
        const sway = Math.sin(t * (0.28 + i * 0.07) + i * 1.4) * bgW * 0.045;
        const pulse = 0.55 + 0.45 * Math.sin(t * (0.42 + i * 0.11) + i * 2.1);
        const alpha = (this.season === 'autumn' ? 0.13 : 0.10) * pulse;
        const targetX = ox + (0.20 + i * 0.115) * bgW + sway;
        const spread = bgW * (0.048 + i * 0.012);
        const grad = ctx.createLinearGradient(srcX, srcY, targetX, oy + bgH);
        grad.addColorStop(0, `rgba(${rayColor}, 0)`);
        grad.addColorStop(0.24, `rgba(${rayColor}, ${(alpha * 1.1).toFixed(3)})`);
        grad.addColorStop(0.62, `rgba(${rayColor}, ${(alpha * 0.48).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rayColor}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(srcX - bgW * 0.022, srcY);
        ctx.lineTo(srcX + bgW * 0.022, srcY);
        ctx.lineTo(targetX + spread, oy + bgH);
        ctx.lineTo(targetX - spread, oy + bgH);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // 3D rotating Fresnel lighthouse beam + cloud wash + soft lens flare
      const lx = ox + 0.780 * bgW;
      const ly = oy + 0.315 * bgH;
      const theta = t * 0.62;
      const towardCam = Math.max(0, Math.sin(theta));
      const reachLeft = Math.max(0.18, Math.cos(theta) * 0.5 + 0.55);
      const tilt = Math.sin(theta * 0.5) * 0.14;
      const beamLen = bgW * (0.44 + reachLeft * 0.24);
      const beamHalf = bgH * (0.16 + (1 - towardCam) * 0.06);

      const mainAlpha = 0.24 + reachLeft * 0.26;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(-0.08 + tilt);
      const coneGrad = ctx.createLinearGradient(0, 0, -beamLen, 0);
      coneGrad.addColorStop(0, `rgba(255, 244, 198, ${(mainAlpha * 1.15).toFixed(3)})`);
      coneGrad.addColorStop(0.28, `rgba(255, 222, 140, ${(mainAlpha * 0.55).toFixed(3)})`);
      coneGrad.addColorStop(0.72, `rgba(255, 205, 112, ${(mainAlpha * 0.16).toFixed(3)})`);
      coneGrad.addColorStop(1, 'rgba(255, 196, 100, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(-beamLen, -beamHalf);
      ctx.quadraticCurveTo(-beamLen * 1.04, 0, -beamLen, beamHalf);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.filter = 'blur(9px)';
      ctx.fill();

      const backAlpha = 0.1 + (1 - reachLeft) * 0.14;
      const backLen = bgW * 0.2;
      const backGrad = ctx.createLinearGradient(0, 0, backLen, 0);
      backGrad.addColorStop(0, `rgba(255, 232, 168, ${backAlpha.toFixed(3)})`);
      backGrad.addColorStop(1, 'rgba(255, 212, 126, 0)');
      ctx.fillStyle = backGrad;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(backLen, -bgH * 0.08);
      ctx.lineTo(backLen, bgH * 0.08);
      ctx.lineTo(0, 3);
      ctx.closePath();
      ctx.fill();
      ctx.filter = 'none';
      ctx.restore();

      const cloudLit = Math.pow(reachLeft, 2) * 0.22;
      const wash = ctx.createRadialGradient(ox + 0.56 * bgW, oy + 0.26 * bgH, 0, ox + 0.56 * bgW, oy + 0.26 * bgH, bgW * 0.22);
      wash.addColorStop(0, `rgba(255, 228, 158, ${cloudLit.toFixed(3)})`);
      wash.addColorStop(1, 'rgba(255, 210, 120, 0)');
      ctx.fillStyle = wash;
      ctx.beginPath();
      ctx.arc(ox + 0.56 * bgW, oy + 0.26 * bgH, bgW * 0.22, 0, Math.PI * 2);
      ctx.fill();

      const flare = Math.pow(towardCam, 3);
      const haloR = Math.max(24, bgH * (0.14 + flare * 0.12));
      const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, haloR);
      halo.addColorStop(0, `rgba(255, 250, 224, ${(0.55 + flare * 0.4).toFixed(3)})`);
      halo.addColorStop(0.28, `rgba(255, 214, 122, ${(0.28 + flare * 0.25).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(255, 180, 82, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly, haloR, 0, Math.PI * 2);
      ctx.fill();

      if (flare > 0.08) {
        const armX = bgW * (0.045 + flare * 0.085);
        const armY = Math.max(12, bgH * (0.06 + flare * 0.07));
        const hGrad = ctx.createLinearGradient(lx - armX, ly, lx + armX, ly);
        hGrad.addColorStop(0, 'rgba(255, 240, 190, 0)');
        hGrad.addColorStop(0.5, `rgba(255, 248, 214, ${(flare * 0.52).toFixed(3)})`);
        hGrad.addColorStop(1, 'rgba(255, 240, 190, 0)');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.ellipse(lx, ly, armX, Math.max(2, bgH * 0.012), 0, 0, Math.PI * 2);
        ctx.fill();

        const vGrad = ctx.createLinearGradient(lx, ly - armY, lx, ly + armY);
        vGrad.addColorStop(0, 'rgba(255, 240, 190, 0)');
        vGrad.addColorStop(0.5, `rgba(255, 248, 214, ${(flare * 0.36).toFixed(3)})`);
        vGrad.addColorStop(1, 'rgba(255, 240, 190, 0)');
        ctx.fillStyle = vGrad;
        ctx.beginPath();
        ctx.ellipse(lx, ly, Math.max(2, bgW * 0.0045), armY, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  drawParticles(ctx, box) {
    const {ox, oy, bgW, bgH} = box;
    const t = this.time;
    const isNight = this.period === 'night';
    const pxShift = this.pointer.x * 12;
    const pyShift = this.pointer.y * 7;
    const scaleFactor = Math.min(1.25, Math.max(0.6, bgH / 320));

    ctx.save();
    if (this.season === 'winter') {
      const mistShift = Math.sin(t * 0.19) * bgW * 0.08;
      const mistAlpha = isNight ? 0.11 : 0.18;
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
    }

    for (const p of this.particles) {
      const par = p.bokeh ? 1.35 : (p.depth * 0.45);
      const x = ox + p.nx * bgW + pxShift * par;
      const y = oy + p.ny * bgH + pyShift * par;

      if (this.season === 'spring') {
        const sz = (p.bokeh ? p.size * 2.0 : p.size) * scaleFactor;
        const flip = Math.cos(p.spin);
        const alpha = p.bokeh ? 0.24 : (0.4 + p.depth * 0.5) * (isNight ? 0.8 : 0.96);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.spin * 0.65);
        ctx.scale(1, Math.max(0.28, Math.abs(flip)));
        if (p.bokeh) ctx.filter = 'blur(3px)';
        ctx.fillStyle = p.tone > 0.5
          ? `rgba(255, 214, 230, ${alpha.toFixed(3)})`
          : `rgba(255, 166, 200, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, -sz * 0.5);
        ctx.bezierCurveTo(sz * 0.85, -sz * 0.65, sz * 0.95, sz * 0.45, 0, sz * 0.65);
        ctx.bezierCurveTo(-sz * 0.95, sz * 0.45, -sz * 0.85, -sz * 0.65, 0, -sz * 0.5);
        ctx.fill();
        ctx.filter = 'none';
        ctx.restore();
      } else if (this.season === 'autumn') {
        const sz = (p.bokeh ? p.size * 1.95 : p.size) * scaleFactor;
        const flip = Math.cos(p.spin);
        const alpha = p.bokeh ? 0.25 : (0.45 + p.depth * 0.5) * (isNight ? 0.8 : 0.96);
        const leafColor = p.tone > 0.66
          ? `rgba(210, 70, 40, ${alpha.toFixed(3)})`
          : (p.tone > 0.33 ? `rgba(234, 124, 44, ${alpha.toFixed(3)})` : `rgba(246, 180, 58, ${alpha.toFixed(3)})`);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.spin * 0.7);
        ctx.scale(1, Math.max(0.32, Math.abs(flip)));
        if (p.bokeh) ctx.filter = 'blur(3px)';
        ctx.fillStyle = leafColor;
        ctx.beginPath();
        ctx.moveTo(0, -sz * 0.8);
        ctx.quadraticCurveTo(sz * 0.8, -sz * 0.1, 0, sz * 0.8);
        ctx.quadraticCurveTo(-sz * 0.8, -sz * 0.1, 0, -sz * 0.8);
        ctx.fill();
        ctx.filter = 'none';
        ctx.restore();
      } else if (this.season === 'winter') {
        const r = (p.bokeh ? p.size * 1.45 : p.size * 0.62) * scaleFactor;
        const alpha = p.bokeh ? 0.28 : (0.35 + p.depth * 0.55);
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 2);
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(220, 238, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r * 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (isNight) {
        if (p.tone < 0.42 && !p.bokeh) continue;
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * p.pulse + p.phase), 1.7);
        if (pulse < 0.08) continue;
        const fx = ox + p.nx * bgW + pxShift * par;
        const fy = oy + p.ny * bgH + pyShift * par;
        const r = (p.bokeh ? 4.8 : 2.3) * scaleFactor * (0.85 + pulse * 0.5);
        const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, r * 3.8);
        grad.addColorStop(0, `rgba(255, 248, 180, ${((p.bokeh ? 0.5 : 0.88) * pulse).toFixed(3)})`);
        grad.addColorStop(0.35, `rgba(228, 248, 124, ${((p.bokeh ? 0.2 : 0.36) * pulse).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(180, 232, 92, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fx, fy, r * 3.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        if (!p.bokeh && p.tone < 0.45) continue;
        const pulse = 0.4 + 0.6 * Math.sin(t * 1.3 + p.phase);
        const r = (p.bokeh ? 6.5 : 1.7) * scaleFactor;
        const alpha = (p.bokeh ? 0.22 : 0.42) * p.depth * pulse;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 1.8);
        grad.addColorStop(0, `rgba(255, 252, 232, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 248, 210, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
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
