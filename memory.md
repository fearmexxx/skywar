# Session Memory: SkyWar 3D Development

## Critical Learnings & Bug Fixes

### 1. 2.5D Orthographic Perspective
- **Camera Near Plane**: For `OrthographicCamera` with `MapControls`, setting `near` to high negative numbers (e.g., `-1000`) is critical. Otherwise, the map clips when panning left/right at certain angles.
- **Fixed Angle**: Isometric (45, 35) provides the best tactical clarity.

### 2. Dual-Mesh Synchronization
- **Turret vs. Hull**: Tanks are split into hull and turret. We must track **turret instance counts** separately from hulls in `EntityManager.update`. Initial bug caused turrets to disappear due to reset-to-zero counts.

### 3. Initialization Stability
- **Win/Loss Race Condition**: Bases were detecting 'health <= 0' before units were initialized. A **1-second startup delay** in `src/main.ts` resolves the "Immediate Game Over" loop.
- **Pointer-events**: Fixed 'Play Again' button by ensuring the `.hidden` utility class also toggles `pointer-events: none`.

### 4. Terrain Adherence
- Units must query `static getTerrainHeight` every frame to avoid being buried by procedural peaks (up to 2 units high).
