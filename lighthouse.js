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
}
