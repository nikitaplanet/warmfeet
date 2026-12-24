// 僅在 ?debug 時使用的座標、距離、體溫與 HP 讀數
export function createDebugReadout(): (
  x: number,
  z: number,
  distance: number,
  temperature: number,
  hp: number,
) => void {
  const el = document.createElement('div');
  el.className = 'debug-readout';
  document.body.append(el);
  return (x, z, distance, temperature, hp) => {
    el.textContent = `x ${x.toFixed(2)}  z ${z.toFixed(2)}  dist ${distance.toFixed(2)}  temp ${temperature.toFixed(1)}  hp ${hp.toFixed(1)}`;
  };
}
