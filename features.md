# SkyWar MOBA Features

## Visuals & Rendering
- **2.5D Orthographic View**: Optimized top-down isometric perspective with no distortion.
- **Premium Shaders**: Units and buildings feature metallic surfaces with team-colored emissive glows.
- **Horizon Ground**: Expanded 2000x2000 ground plane to prevent "Blue Screen" void at edges.
- **Billboarding Icons**: Tactical unit markers (T, I, A) that remain legible at all zoom levels.

## Combat Mechanics
- **Independent Turrets**: Tank turrets rotate independently using smooth `slerp` interpolation.
- **Splash Damage**: AoE damage for tank shells impacting ground targets.
- **Dogfighting**: Air units prioritize aerial targets; fixed anti-air targeting logic.
- **Height Snapping**: Units dynamically follow procedural terrain height.

## Strategic Infrastructure
- **Defensive Towers**: Stationary towers with high-damage laser defense systems.
- **Barrack Fortresses**: Sub-objective buildings placed along lanes for strategic depth.
- **Tri-Lane Layout**: Fully populated top, mid, and bottom lanes with towers and barracks.
