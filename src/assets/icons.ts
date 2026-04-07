import * as THREE from 'three';

export function createUnitIcon(type: string, color: number): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Circular background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();

  // Border
  ctx.strokeStyle = new THREE.Color(color).getStyle();
  ctx.lineWidth = 10;
  ctx.stroke();

  // Icon symbol
  ctx.fillStyle = 'white';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 64px Arial';

  let symbol = '?';
  if (type.includes('tank')) symbol = 'T';
  if (type.includes('infantry')) symbol = 'I';
  if (type.includes('air')) symbol = 'A';
  if (type.includes('base')) symbol = 'B';

  ctx.fillText(symbol, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}
