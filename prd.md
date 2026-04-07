**Product Requirements Document (PRD)**  
**Product Name:** Combined Arms Arena 3D  
**Version:** 1.0 (MVP)  
**Date:** April 2026  
**Author:** Grok (built for Brother MaxxNG)  
**Status:** Ready for Implementation  

### 1. Executive Summary
Combined Arms Arena 3D is a **browser-native, single-tab 3D real-time strategy/arena battle simulator** built with **Three.js** (v0.168+). It expands the previous 2D tank + infantry concept into full 3D combined-arms combat, adding **air combat units** (fighter drones/planes).  

Supports **up to 40 commanders** (20 human-controlled + 20 AI agents) in one browser session — no server, no networking, pure client-side simulation.  

**Core loop**: Command tanks, infantry squads, and air units on a 3D battlefield. Destroy enemy forces or capture objectives. Pure AI-vs-AI spectator mode runs at 3–5x speed for instant tournaments.  

**Tech stack**: Three.js + Vite (for build) → deployed instantly on **Vercel** as a static site.  
**Target launch**: One-click Vercel deploy from a public GitHub repo.  
**Unique value**: Massive chaotic battles (hundreds of units) with zero backend cost, emergent AI tactics, and instant play in any modern browser.

### 2. Product Goals & Objectives
- Deliver fun, tactical “tank + infantry + air” battles with high replayability via AI personalities.
- Prove Three.js can handle 40 commanders × ~20 units each (~800 total units) at 30–60 FPS using InstancedMesh + billboards.
- Enable local hotseat multiplayer (1–20 humans on one keyboard/mouse via click-to-control).
- Zero-cost hosting and deployment via Vercel.
- Provide ready-to-use **generated sprite assets** (billboard planes) and **custom shaders** for visual polish.

### 3. Target Users & Use Cases
- **Solo players**: 1 human + 39 AI (you vs the horde).
- **Party / couch co-op**: 2–20 humans sharing one device (hotseat).
- **AI enthusiasts / spectators**: 0 humans, watch 40 AIs battle at accelerated speed.
- **Developers / modders**: Easy to fork and tweak AI behaviors or add units.

Primary platform: Desktop Chrome/Edge/Firefox (mobile supported but with reduced max agents).

### 4. Key Features
- **3D Battlefield**: 500×500m terrain with heightmap, simple obstacles (trees/rocks), and fog of war optional.
- **Unit Roster**:
  - **Tanks** (heavy ground): Slow, high HP, turret rotation, splash shells.
  - **Infantry squads** (light ground): Fast, cheap, flocking movement, rifle fire.
  - **Air Units** (new!): Fighter drones/planes that fly at fixed altitude (Z = +15), strafe ground targets, dogfight other air units, limited fuel/altitude.
- **Commander System**: Each of 40 commanders owns 2 tanks + 10–15 infantry + 3–5 air units.
- **Control Modes**:
  - Human: Mouse click-select + right-click move/attack (RTS style) or direct WASD + mouse aim.
  - AI: Simple state-machine + steering behaviors (personalities: aggressive rush, defensive turtle, flanking air support).
- **Win Conditions**: Eliminate all enemy units/bases or control 3 capture points for 3 minutes.
- **Spectator Tools**: Speed slider (0.5x–5x), slow-mo replay, mini-map.
- **UI**: Three.js Overlay + HTML DOM (health bars, commander list, mode selector).

### 5. Gameplay Mechanics (Updated for 3D + Air)
- Physics: Simple velocity + steering (no full physics engine — Cannon.js or Ammo.js optional for MVP polish).
- Air combat: Units have `altitude` property; air units ignore ground obstacles but take extra damage from AA-capable tanks.
- Combined arms synergy: Infantry can hide in cover (terrain height), tanks provide AA fire, air scouts reveal fog.
- Resource lite: Each commander has gold for “reinforcements” (spawn new infantry/air every 30s cooldown).

### 6. Technical Architecture
- **Renderer**: Three.js (PerspectiveCamera, top-down angled view with OrbitControls or fixed RTS camera).
- **Performance Optimizations** (proven feasible per Three.js discourse benchmarks):
  - **InstancedMesh** for all same-type units per team (tanks, infantry, air planes).
  - Billboard sprites (PlaneGeometry + always-face-camera) for infantry/air to reduce poly count.
  - Object pooling for projectiles/explosions.
  - Spatial hashing for collision checks.
  - Expected: 800+ units at 40–60 FPS on mid-range laptop.
- **Code Structure** (Vite + vanilla TS/JS):
  - `src/main.ts` — scene setup, game loop (`requestAnimationFrame`).
  - `src/entities/` — Tank.ts, Infantry.ts, AirUnit.ts (extend base Unit with position, velocity, team, instanceId).
  - `src/ai/` — CommanderAI.ts (state machine).
  - `src/shaders/` — Custom GLSL files (see Section 8).
  - `src/assets/` — Procedural sprites + textures.
- **Input**: Mouse + keyboard (multi-player key remapping).
- **Save/Load**: localStorage for custom AI personalities.

### 7. Deployment on Vercel (Step-by-Step)
1. Create Vite + Three.js project: `npm create vite@latest combined-arms-3d -- --template vanilla-ts`.
2. Install deps: `npm i three @types/three`.
3. Add `vercel.json` (root):
   ```json
   {
     "buildCommand": "vite build",
     "outputDirectory": "dist",
     "framework": "vite"
   }
   ```
4. In `package.json` add:
   ```json
   "scripts": {
     "dev": "vite",
     "build": "vite build",
     "preview": "vite preview",
     "deploy": "vercel --prod"
   }
   ```
5. `npm install vercel --global` → `vercel login` → `npm run deploy`.
6. Vercel auto-detects, builds, and gives you a live URL (e.g., https://combined-arms-3d.vercel.app). Instant updates via Git push.

(Confirmed working pattern from multiple Three.js + Vercel tutorials.)

### 8. Generated Sprite & Shader Assets
All assets are **procedurally generated** or provided as ready-to-copy code (no external files needed for MVP). Place in `src/assets/` and `src/shaders/`.

#### 8.1 Sprite Assets (Billboard Planes — Performance-Friendly)
Use `PlaneGeometry` + `MeshBasicMaterial` (or ShaderMaterial) rotated to face camera.

**Tank Sprite** (procedural low-poly look):
```ts
// src/assets/createTankSprite.ts
import * as THREE from 'three';
export function createTankSprite(teamColor: number) {
  const group = new THREE.Group();
  // Hull
  const hullGeo = new THREE.BoxGeometry(4, 1.5, 8);
  const hullMat = new THREE.MeshLambertMaterial({ color: teamColor });
  const hull = new THREE.Mesh(hullGeo, hullMat);
  group.add(hull);
  // Turret
  const turret = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 4), hullMat);
  turret.position.set(0, 2, 0);
  group.add(turret);
  // Billboard flag for team
  const flag = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffffff }));
  flag.position.set(0, 4, 0);
  flag.scale.set(2, 2, 1);
  group.add(flag);
  return group;
}
```

**Infantry Sprite** (simple soldier billboard):
```ts
export function createInfantrySprite(teamColor: number) {
  const spriteMat = new THREE.SpriteMaterial({
    color: teamColor,
    transparent: true,
    depthTest: false
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(2, 3, 1); // tall thin soldier look
  return sprite;
}
```

**Air Unit Sprite** (fighter plane billboard):
```ts
export function createAirSprite(teamColor: number) {
  const planeGeo = new THREE.PlaneGeometry(8, 3);
  const planeMat = new THREE.MeshLambertMaterial({ color: teamColor, side: THREE.DoubleSide });
  const plane = new THREE.Mesh(planeGeo, planeMat);
  // Wings via child mesh or texture later
  return plane;
}
```

#### 8.2 Custom Shaders (GLSL — ready for ShaderMaterial)
**Explosion Shader** (particle burst with heat distortion):
```glsl
// src/shaders/explosion.vert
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

// src/shaders/explosion.frag
uniform vec3 uColor;
uniform float uTime;
varying vec2 vUv;
varying float vTime;
void main() {
  float alpha = 1.0 - length(vUv - 0.5) * 2.0;
  alpha *= sin(uTime * 20.0) * 0.5 + 0.5; // flicker
  gl_FragColor = vec4(uColor, alpha);
}
```

**Air Contrail / Jet Trail Shader**:
```glsl
// src/shaders/trail.frag
uniform float uTime;
void main() {
  float alpha = 1.0 - (vUv.y * 0.8); // fade along length
  vec3 color = mix(vec3(0.8, 0.8, 1.0), vec3(1.0, 0.4, 0.0), sin(uTime*10.0)*0.5+0.5);
  gl_FragColor = vec4(color, alpha * 0.7);
}
```

**Unit Selection Glow Shader** (outline pulse):
```glsl
// Simple vertex + fragment for outline effect on any unit
uniform float uPulse;
void main() {
  gl_FragColor = vec4(0.0, 1.0, 0.0, sin(uPulse * 8.0) * 0.5 + 0.5);
}
```

All shaders are instantiated like:
```ts
const material = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } /* etc */ },
  vertexShader: explosionVert,
  fragmentShader: explosionFrag,
  transparent: true
});
```

### 9. Performance & Scalability Targets
- Max 40 commanders × 20 units = ~800 units.
- Target: 40+ FPS on mid-2025 laptop (InstancedMesh + billboards proven to handle 1000–5000+ units in Three.js community examples).
- Fallback: Slider to cap agents at 10/20/40.

### 10. MVP Development Roadmap (2–3 Weeks Solo)
**Week 1**: Three.js scene + basic tank/infantry movement + InstancedMesh.
**Week 2**: Add air units + AI + shaders + sprites.
**Week 3**: UI, controls, Vercel deploy, polish & testing.

### 11. Risks & Mitigations
- **Performance** → Use InstancedMesh aggressively; profile with Three.js devtools.
- **Mobile** → Auto-reduce max agents.
- **Asset size** → All procedural → < 500 KB total bundle.

This PRD is complete and immediately actionable.  

**Next step**: I can generate the full starter GitHub repo structure + `index.html` / `main.ts` boilerplate (with the exact sprites and shaders wired in) or push the first Vercel-deployable prototype code.  

