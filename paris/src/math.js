export const PI = Math.PI
export const TAU = 2 * PI
export const { sin, cos, abs, atan2, hypot, min, max, sqrt, floor } = Math
export const clamp = (x, a, b) => min(b, max(a, x))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = t => t * t * (3 - 2 * t)
export function smoothstep(a, b, x) { return smooth(clamp((x - a) / (b - a), 0, 1)) }
export function damp(a, b, rate, dt) { return mix(a, b, 1 - Math.exp(-rate * dt)) }
export function turn(a, b, rate, dt) { return damp(a, a + atan2(sin(b - a), cos(b - a)), rate, dt) }
export function random(seed) {
  let n = seed >>> 0
  function r(lo = 0, hi = 1) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return lo + (hi - lo) * (n / 4294967296)
  }
  r.pick = arr => arr[floor(r() * arr.length)]
  r.chance = probability => r() < probability
  return r
}
export function tint(color, factor) {
  return (min(255, (color >> 16 & 255) * factor) << 16) |
    (min(255, (color >> 8 & 255) * factor) << 8) | min(255, (color & 255) * factor)
}
export function blend(a, b, t) {
  return (mix(a >> 16 & 255, b >> 16 & 255, t) << 16) |
    (mix(a >> 8 & 255, b >> 8 & 255, t) << 8) | mix(a & 255, b & 255, t)
}
export function quadratic(a,b,c,steps) {
  return Array.from({length:steps+1}, (_,i) => {
    const t=i/steps
    return a.map((v,j) => (1-t)*(1-t)*v + 2*t*(1-t)*b[j] + t*t*c[j])
  })
}
