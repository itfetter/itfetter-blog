function lighthouseAt(now, choice) {
  const month = now.getMonth();
  const hour = now.getHours();
  const season = ['spring', 'summer', 'autumn', 'winter'].includes(choice.season) ? choice.season :
    ['winter', 'spring', 'summer', 'autumn'][Math.floor((month + 1) % 12 / 3)];
  const period = ['day', 'night'].includes(choice.period) ? choice.period :
    hour >= 6 && hour < 18 ? 'day' : 'night';
  return {season, period};
}

function sceneLayer(parent, name, tag = 'i') {
  const layer = document.createElement(tag);
  layer.className = name;
  parent.append(layer);
  return layer;
}

function sceneTexture(parent, name, width, height) {
  const canvas = sceneLayer(parent, name, 'canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

// Each strip repeats exactly once. Only the transparent overlay moves.
function fallingLayer(parent, season, depth, count, random) {
  const drift = sceneLayer(parent, 'coast-drift');
  drift.style.setProperty('--wind', (depth + 1) * (season === 'winter' ? 0.66 : 1.6) + '%');
  drift.style.animationDuration = (5 - depth * 0.65) + 's';
  drift.style.animationDelay = -depth * 1.7 + 's';
  const width = 1280, height = 384;
  const ctx = sceneTexture(drift, 'coast-fall', width, height * 2);
  ctx.canvas.style.animationDuration = [19, 11, 7][depth] + 's';
  for (let i = 0; i < count; i++) {
    const x = random() * width, y = random() * height;
    const radius = (0.85 + random()) * [0.85, 1.45, 2.8][depth];
    const angle = random() * Math.PI;
    const autumn = season === 'autumn';
    const color = autumn ? ['#b84619', '#e49523', '#d56227'][i % 3] : '#ff9ebc';
    for (const offset of [-height, 0, height, height * 2]) {
      const cy = y + offset;
      if (cy < -16 || cy > height * 2 + 16) continue;
      if (season === 'winter') {
        const glow = ctx.createRadialGradient(x, cy, 0, x, cy, radius);
        glow.addColorStop(0, '#ffffffed');
        glow.addColorStop(0.4, '#ffffffa6');
        glow.addColorStop(1, '#ffffff00');
        ctx.fillStyle = glow;
        ctx.fillRect(x - radius, cy - radius, radius * 2, radius * 2);
      } else {
        ctx.save();
        ctx.translate(x, cy);
        ctx.rotate(angle);
        ctx.scale(radius, radius);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        if (autumn) {
          ctx.moveTo(0, -2);
          for (const [dx, dy] of [[0.5,-0.6],[1.5,-1],[1,0],[1.7,0.3],[0,1.2],[-1.7,0.3],[-1,0],[-1.5,-1],[-0.5,-0.6]]) {
            ctx.lineTo(dx, dy);
          }
        } else {
          ctx.ellipse(0, 0, 1.55, 0.85, 0, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

function paintSceneLayers(parent, season, period) {
  let seed = 100;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  const night = period === 'night';
  const sea = sceneLayer(parent, 'coast-sea');
  const waves = season === 'summer' ? 6 : night ? 4 : 3;
  for (let j = 0; j < waves; j++) {
    const ctx = sceneTexture(sea, 'coast-wave', 840, 130);
    ctx.canvas.style.animationDuration = (4 + j * 0.61) + 's';
    ctx.canvas.style.animationDelay = -j * 1.77 + 's';
    for (let i = 0; i < 68; i++) {
      const y = random();
      const x = (0.41 + (random() - 0.5) * (i < 35 ? 0.14 : 0.52)) * 1280;
      const length = (2 + random() * 12) * (1 + y);
      const glint = ctx.createLinearGradient(x - length, 0, x + length, 0);
      glint.addColorStop(0, 'transparent');
      glint.addColorStop(0.5, 'rgba(235,248,255,.85)');
      glint.addColorStop(1, 'transparent');
      ctx.fillStyle = glint;
      ctx.fillRect(x - length, y * 130, 2 * length, 0.6 + y);
    }
  }
  for (let i = 0; i < 10; i++) {
    sceneLayer(parent, 'coast-smoke').style.animationDelay = -i * 0.6 + 's';
  }
  if (night) {
    sceneLayer(parent, 'coast-lamp');
    for (let j = 0; j < 3; j++) {
      const ctx = sceneTexture(parent, 'coast-stars', 1024, 120);
      ctx.canvas.style.animationDelay = -j * 1.85 + 's';
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(1024 * (0.28 + 0.52 * random()), 120 * random(), 0.4 + random(), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (season === 'summer') {
      for (let i = 0; i < 12; i++) {
        const spark = sceneLayer(parent, 'coast-firefly');
        spark.style.left = (65 + random() * 33) + '%';
        spark.style.top = (68 + random() * 29) + '%';
        spark.style.animationDelay = -random() * 7 + 's';
      }
    }
  }
  const counts = {winter: night ? [32, 15] : [62, 27, 9], spring: [24, 14, 6], autumn: [12, 9, 4], summer: []};
  counts[season].forEach((count, depth) => fallingLayer(parent, season, depth, count, random));
}


function bannerText(page, settings) {
  const defaults = {
    home: [settings.title, settings.description],
    archive: ['文章归档', '个人开发、AI 工具体验和技术随手记。'],
    notes: ['开发笔记', '随手记下的开发做法、AI 实测和踩坑记录。'],
    projects: ['项目与实验', '记录小工具的实现过程、当前进度和下一步。'],
    about: ['你好，我是 ' + settings.author, '']
  };
  const banner = settings.banners?.[page];
  return {title:banner?.title || defaults[page][0], description:banner?.description || defaults[page][1]};
}

function bannerMotion(value) {
  return value === 'always' || value === 'off' ? value : 'auto';
}

function paintBanner(hero, settings, page, preview = false, now = new Date()) {
  const banner = settings.banners?.[page] || {};
  const home = page === 'home';
  const motion = home || banner.motion === 'inherit' ? settings.motion : banner.motion || 'off';
  const src = banner.image ? (preview ? '/admin' : '') + banner.image + '?size=preview' : '';
  if (hero.dataset.image !== src) {
    hero.dataset.image = src;
    hero.querySelector('.banner-image')?.remove();
    hero.classList.remove('custom-banner');
    if (src) {
      const image = new Image();
      image.className = 'banner-image';
      image.alt = '';
      image.onload = () => {
        if (image.parentNode === hero) hero.classList.add('custom-banner');
      };
      image.onerror = () => image.remove();
      hero.prepend(image);
      image.src = src;
    }
  }
  if (!home && !hero.querySelector('.hero-motion')) {
    sceneLayer(hero,'hero-motion','span').setAttribute('aria-hidden','true');
  }
  const resolve = key => !home && banner[key] && banner[key] !== 'inherit' ? banner[key] : settings[key];
  paintLighthouse(hero,{season:resolve('season'),period:resolve('period'),motion},now);
}

function paintLighthouse(hero, choice, now = new Date()) {
  const {season, period} = lighthouseAt(now, choice);
  const section = hero.dataset.section;
  if (section && section !== 'about') {
    hero.style.setProperty('--section-art', `url("./assets/${section}-${season}-${period}.jpg")`);
  } else if (!section && hero.dataset.season !== season) {
    const imageSrc = './assets/coast-' + season + '.jpg?v=beamless';
    hero.style.setProperty('--coast', 'url("' + imageSrc + '")');
    const image = new Image();
    image.onerror = () => {
      if (hero.dataset.season === season) hero.style.setProperty('--coast', 'url("./assets/coast.jpg?v=beamless")');
    };
    image.src = imageSrc;
  }
  hero.dataset.season = season;
  hero.dataset.period = period;
  const motion = bannerMotion(choice.motion);
  hero.dataset.motion = motion;

  const layer = hero.querySelector('.hero-motion');
  if (!layer) return;
  const ambient = !!hero.dataset.section || !!hero.dataset.image;
  const key = [season, period, motion, ambient].join('-');
  if (layer.dataset.scene === key) return;
  layer.replaceChildren();
  layer.classList.toggle('ambient',ambient);
  if (motion !== 'off') {
    if (!ambient) paintSceneLayers(layer, season, period);
    else if (season !== 'summer') fallingLayer(layer, season, 1, season === 'winter' ? 55 : 24, Math.random);
    else for (let i = 0; i < 14; i++) {
      const spark = sceneLayer(layer,'coast-firefly');
      spark.style.cssText = `left:${50+Math.random()*48}%;top:${10+Math.random()*80}%;animation-delay:-${i*.6}s`;
    }
  }
  layer.dataset.scene = key;
}
