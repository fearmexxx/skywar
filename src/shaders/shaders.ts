export const explosionVert = `
varying vec2 vUv;
varying float vTime;
uniform float uTime;
void main() {
  vUv = uv;
  vTime = uTime;
  vec3 pos = position;
  pos *= (1.0 + sin(uTime * 10.0) * 0.3); // pulse
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

export const explosionFrag = `
uniform vec3 uColor;
uniform float uTime;
varying vec2 vUv;
varying float vTime;
void main() {
  float alpha = 1.0 - length(vUv - 0.5) * 2.0;
  alpha *= sin(uTime * 20.0) * 0.5 + 0.5; // flicker
  gl_FragColor = vec4(uColor, alpha);
}
`;

export const trailFrag = `
uniform float uTime;
varying vec2 vUv;
void main() {
  float alpha = 1.0 - (vUv.y * 0.8); // fade along length
  vec3 color = mix(vec3(0.8, 0.8, 1.0), vec3(1.0, 0.4, 0.0), sin(uTime*10.0)*0.5+0.5);
  gl_FragColor = vec4(color, alpha * 0.7);
}
`;
