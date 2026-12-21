function lighthouseAt(now, choice) {
  const month = now.getMonth();
  const hour = now.getHours();
  const season = ['spring','summer','autumn','winter'].includes(choice.season) ? choice.season :
    ['winter','spring','summer','autumn'][Math.floor((month+1)%12/3)];
  const period = ['day','night'].includes(choice.period) ? choice.period :
    hour >= 6 && hour < 18 ? 'day' : 'night';
  return {season,period};
}

function paintLighthouse(hero,choice,now=new Date()) {
  const {season,period} = lighthouseAt(now,choice);
  if (hero.dataset.season !== season) {
    hero.dataset.season = season;
    const image = new Image();
    image.onerror = () => {
      if (hero.dataset.season === season) hero.style.setProperty('--coast','url("./assets/coast.jpg?v=beamless")');
    };
    image.src = './assets/coast-'+season+'.jpg?v=beamless';
    hero.style.setProperty('--coast','url("'+image.src+'")');
  }
  hero.dataset.period = period;
  hero.dataset.motion = choice.motion === 'off' ? 'off' : 'on';
  const motion = hero.querySelector('.hero-motion');
  if (motion && !motion.firstElementChild) {
    const water = document.createElement('span');
    water.className = 'scene-water';
    const atmosphere = document.createElement('span');
    atmosphere.className = 'scene-atmosphere';
    for (let i = 0; i < 32; i++) {
      const particle = document.createElement('i');
      particle.style.setProperty('--x', (i * 37 % 101) + '%');
      particle.style.setProperty('--size', (2 + i * 7 % 5) + 'px');
      particle.style.setProperty('--duration', (7 + i * 11 % 12) + 's');
      particle.style.setProperty('--delay', -(i * 13 % 23) + 's');
      atmosphere.append(particle);
    }
    motion.append(water, atmosphere);
  }
}
