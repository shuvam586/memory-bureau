import { COUNT, GLASS, INKS, PER_LAYER } from './poster.ts';

export const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const layer = (n: number) => `
  d = 9.; ink = vec3(1.);
  for (int i = ${n * PER_LAYER}; i < ${(n + 1) * PER_LAYER}; i++) {
    float e = cap(q, uSeg[i], uRad[i]);
    ink = mix(ink, uInk[i], clamp(.5 + .5 * (d - e) / soft, 0., 1.));
    d = melt(d, e, .36);
  }
  all = melt(all, d, .5 * uGather + .001);
  ink *= 1. - .1 * smoothstep(-.3, .1, d);
  cov = smoothstep(w, -w, d);
  ${n === 1 ? 'ink = mix(ink, ink * vec3(.62, .6, .9), dots(q, w) * .85);' : ''}
  page *= mix(vec3(1.), ink, cov);
  bare *= 1. - cov;`;

/** Distances are in cells. A frosted pixel samples the same scene bent, grainy and with very soft edges. */
export const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uCell; uniform float uGlass; uniform float uGather; uniform float uGround;
uniform vec2 uFade; uniform vec3 uCase;
uniform vec4 uSeg[${COUNT}]; uniform float uRad[${COUNT}]; uniform vec3 uInk[${INKS}];

float cap(vec2 p, vec4 s, float r) {
  vec2 a = p - s.xy, b = s.zw - s.xy;
  return length(a - b * clamp(dot(a, b) / max(dot(b, b), 1e-5), 0., 1.)) - r;
}
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float glass(vec2 p) {
  float d = 9.;
  for (int i = ${INKS}; i < ${INKS + GLASS}; i++) d = melt(d, cap(p, uSeg[i], uRad[i] - .06), .3);
  return d;
}
float dots(vec2 p, float w) {
  float size = .5 + .5 * sin(p.x * .9 - p.y * 1.35 + .6);
  return smoothstep(w * 11., -w * 11., length(fract(p * 11.) - .5) - mix(-.05, .46, size));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uCell - .5;
  float px = 1. / uCell, g = glass(p);
  vec2 n = vec2(glass(p + vec2(.01, 0.)) - g, glass(p + vec2(0., .01)) - g) / .01;
  float frost = smoothstep(px, -px, g) * uGlass, rim = smoothstep(-.2, 0., g);
  float grain = hash(floor(gl_FragCoord.xy)) - .5;
  vec2 q = p + frost * (n * rim * rim * -.42 + vec2(grain, hash(gl_FragCoord.yx + 7.) - .5) * .05);
  float w = mix(px * .75, .17, frost), soft = mix(.34, .6, frost), d, cov, all = 9., bare = 1.;
  vec3 ink, page = vec3(1.);
  ${layer(0)}${layer(1)}${layer(2)}

  // Three saturated inks multiply to soot. The darkest overlaps print as indigo instead.
  page = mix(page, vec3(.13, .08, .42) + page * .55, smoothstep(.5, .15, max(max(page.r, page.g), page.b)));
  // The inks multiply with each other as if on white; only what they leave bare shows the ground, black or white.
  float ground = uGround + (.2 - .36 * uGround) * smoothstep(w, -w, length(fract(q + .5) - .5) - .035);
  page -= bare * (1. - ground);
  page *= 1. - .16 * uGlass * (1. - frost) * exp(-9. * max(glass(p - vec2(.03, .07)), 0.));
  page = mix(page, vec3(1.), frost * (.2 + .16 * smoothstep(-.44, 0., g) * dot(n, vec2(-.5, -.8))));
  page -= frost * .05 * smoothstep(-.5, 0., g);
  float edge = smoothstep(-.035 - px, -.035 + px, g) * frost;
  page = mix(page, vec3(1.), edge * (.45 + .5 * abs(dot(n, vec2(.5, .8)))));

  // Leaving: a fourth ink wells up under the compass, swallows the rest, and is all that is left.
  vec3 burnt = vec3(.788, .278, .102);
  float disc = length((p - uCase.xy) * vec2(1., 1.034)) - uCase.z, // the case is drawn a touch wider than tall
    body = melt(all, disc, .5);
  float solid = smoothstep(px * .75, -px * .75, mix(disc, body, step(.001, uGather)));
  float near = max(max(uGather * 2.2 - 1.2, smoothstep(.12, -.03, disc)), solid * bare * (1. - frost)) * step(.001, uGather);
  page = mix(page, mix(vec3(uGround), burnt, solid), near);
  float shape = mix(1. - bare, solid, near);
  page += grain * .012;
  float a = mix(uFade.x, uFade.y, smoothstep(.0, .25, shape));
  gl_FragColor = vec4(clamp(page, 0., 1.) * a, a);
}`;
