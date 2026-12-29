// NASA Glenn, Velocity During Recovery. See docs/08-reference-register.md.
export const solver = "steady-round/1.0";
export const gravity = 9.80665;
export const nasa =
  "https://www.grc.nasa.gov/www/k-12/VirtualAero/BottleRocket/airplane/rktvrecv.html";
export function steady(
  mass: number,
  density: number,
  cd: number,
  target: number,
  area?: number,
) {
  const positive = (n: number) => Number.isFinite(n) && n > 0;
  if (
    ![mass, density, cd, target].every(positive) ||
    (area !== undefined && !positive(area))
  )
    return;
  const factor = (2 * mass * gravity) / (density * cd);
  const required = factor / (target * target);
  const diameter = Math.sqrt((4 * required) / Math.PI);
  const speed = area === undefined ? undefined : Math.sqrt(factor / area);
  if (
    ![factor, required, diameter].every(positive) ||
    (speed !== undefined && !positive(speed))
  )
    return;
  return { required, diameter, speed };
}
