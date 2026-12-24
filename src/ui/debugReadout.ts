// 僅在 ?debug 時使用的座標與體溫讀數
export function createDebugReadout(): (
  x: number,
  z: number,
  temperature: number,
) => void {
  const el = document.createElement('div');
  el.className = 'debug-readout';
  document.body.append(el);
  return (x, z, temperature) => {
    el.textContent = `x ${x.toFixed(2)}  z ${z.toFixed(2)}  temp ${temperature.toFixed(1)}`;
  };
}
