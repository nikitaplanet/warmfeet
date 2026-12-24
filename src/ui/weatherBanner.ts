import type { WeatherPhase } from '../game/weather';

const TEXT: Record<WeatherPhase, string> = {
  calm: '',
  warning: '暴風雪快來了！快去和同伴擠在一起',
  blizzard: '暴風雪中，擠進同伴中間取暖',
};

// 上方置中的天氣橫幅：平靜時隱藏，pointer-events: none
export function createWeatherBanner() {
  const el = document.createElement('div');
  el.className = 'banner';
  document.body.append(el);
  let shown: WeatherPhase = 'calm';
  return {
    set(phase: WeatherPhase) {
      if (phase === shown) return;
      shown = phase;
      if (phase !== 'calm') el.textContent = TEXT[phase];
      el.classList.toggle('banner-on', phase !== 'calm');
      el.classList.toggle('banner-warn', phase === 'warning');
      document.body.classList.toggle('has-banner', phase !== 'calm');
    },
  };
}
