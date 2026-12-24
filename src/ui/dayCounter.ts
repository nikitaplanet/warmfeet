// 右下角「第 N 天」：永遠顯示，pointer-events: none
export function createDayCounter() {
  const el = document.createElement('div');
  el.className = 'day-counter';
  document.body.append(el);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let shown = 0;
  return {
    set(day: number) {
      if (day === shown) return;
      const first = shown === 0;
      shown = day;
      el.textContent = `第 ${day} 天`;
      if (!first && !reduced.matches) {
        el.animate(
          [
            { transform: 'scale(1)', opacity: 0.6 },
            { transform: 'scale(1.12)', opacity: 1, offset: 0.3 },
            { transform: 'scale(1)', opacity: 1 },
          ],
          { duration: 700, easing: 'ease-out' },
        );
      }
    },
  };
}
