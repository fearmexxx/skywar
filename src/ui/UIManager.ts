import { EntityManager } from '../core/EntityManager';
import { SceneManager } from '../core/SceneManager';


export class UIManager {
  private team0Stats: HTMLElement;
  private team1Stats: HTMLElement;
  private fpsDisplay: HTMLElement;
  private minimapCtx: CanvasRenderingContext2D;
  private minimapCanvas: HTMLCanvasElement;
  private currentSpeed: number = 1.0;
  
  // Dashboard
  private goldEl: HTMLElement;
  private killsEl: HTMLElement;

  // Inspector
  private insType: HTMLElement;
  private insLevel: HTMLElement;
  private insHpFill: HTMLElement;
  private insAtk: HTMLElement;
  private insArm: HTMLElement;
  private insXp: HTMLElement;
  
  private lastTime = performance.now();
  private frames = 0;

  constructor(private sceneManager: SceneManager) {
    this.team0Stats = document.getElementById('team0-stats') as HTMLElement;
    this.team1Stats = document.getElementById('team1-stats') as HTMLElement;
    this.fpsDisplay = document.getElementById('fps-display') as HTMLElement;

    this.goldEl = document.getElementById('player-gold') as HTMLElement;
    this.killsEl = document.getElementById('player-kills') as HTMLElement;

    this.insType = document.getElementById('ins-type') as HTMLElement;
    this.insLevel = document.getElementById('ins-level') as HTMLElement;
    this.insHpFill = document.getElementById('ins-hp-fill') as HTMLElement;
    this.insAtk = document.getElementById('ins-atk') as HTMLElement;
    this.insArm = document.getElementById('ins-arm') as HTMLElement;
    this.insXp = document.getElementById('ins-xp') as HTMLElement;
    
    this.minimapCanvas = document.getElementById('minimap') as HTMLCanvasElement;
    this.minimapCtx = this.minimapCanvas.getContext('2d')!;
    
    const speedSlider = document.getElementById('speedSlider') as HTMLInputElement;
    const speedValue = document.getElementById('speedValue') as HTMLElement;
    if (speedSlider) {
      speedSlider.addEventListener('input', (e) => {
        this.currentSpeed = parseFloat((e.target as HTMLInputElement).value);
        if (speedValue) speedValue.innerText = this.currentSpeed + 'x';
      });
    }

    const restartBtn = document.getElementById('restart-btn');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        location.reload();
      });
    }

    // Mini-map clicking to pan camera
    this.minimapCanvas.addEventListener('mousedown', (e) => {
      const rect = this.minimapCanvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      // Coordinate mappings
      // Canvas is 0..200 (width, height)
      // Map is -250..250 (500x500)
      const worldSize = 500;
      const sizeMultiplier = this.minimapCanvas.width / worldSize;

      // reverse calculate
      const targetWorldX = (clickX / sizeMultiplier) - (worldSize / 2);
      const targetWorldZ = (clickY / sizeMultiplier) - (worldSize / 2);

      // Pan camera's target
      this.sceneManager.controls.target.set(targetWorldX, 0, targetWorldZ);
      // Pan camera itself
      this.sceneManager.camera.position.set(targetWorldX, this.sceneManager.camera.position.y, targetWorldZ + 150);
    });

    // Reveal UI
    document.querySelectorAll('.panel.hidden').forEach(el => el.classList.remove('hidden'));
  }

  public getSpeedModifier(): number {
    return this.currentSpeed;
  }

  public update(_dt: number, entityManager: EntityManager) {
    // 1. Calculate FPS
    this.frames++;
    const now = performance.now();
    if (now >= this.lastTime + 1000) {
      const fps = Math.round((this.frames * 1000) / (now - this.lastTime));
      this.fpsDisplay.innerText = `FPS: ${fps}`;
      this.frames = 0;
      this.lastTime = now;
    }

    // 2. Update Dashboard (Red Commander as default player view)
    import('../core/PlayerState').then(m => {
      this.goldEl.innerText = m.redCommander.gold.toString();
      this.killsEl.innerText = m.redCommander.totalKills.toString();
    });

    // 3. Compute team stats
    let count0 = 0;
    let count1 = 0;
    
    // Find unit nearest to camera target for inspector
    let nearestUnit = null;
    let minDistSq = Infinity;
    const camTarget = this.sceneManager.controls.target;

    for (const unit of entityManager.units) {
      if (unit.alive) {
        if (unit.team === 0) count0++;
        else count1++;

        const dSq = unit.position.distanceToSquared(camTarget);
        if (dSq < minDistSq) {
          minDistSq = dSq;
          nearestUnit = unit;
        }
      }
    }
    this.team0Stats.innerText = `Red Team: ${count0} units`;
    this.team1Stats.innerText = `Blue Team: ${count1} units`;

    // 4. Update Inspector
    if (nearestUnit && minDistSq < 5000) {
      this.insType.innerText = nearestUnit.type.replace('_0','').replace('_1','');
      this.insLevel.innerText = `LVL ${nearestUnit.level}`;
      this.insHpFill.style.width = `${(nearestUnit.hp / nearestUnit.maxHp) * 100}%`;
      this.insAtk.innerText = `${nearestUnit.dmgMin}-${nearestUnit.dmgMax}`;
      this.insArm.innerText = nearestUnit.armor.toString();
      this.insXp.innerText = `${nearestUnit.xp}/${nearestUnit.xpNext}`;
    }

    // 5. Render Minimap
    this.drawMinimap(entityManager);
  }

  public showGameOver(winnerText: string) {
    const overlay = document.getElementById('game-over-overlay');
    const subtitle = document.getElementById('game-over-subtitle');
    if (overlay && subtitle) {
      subtitle.innerText = winnerText;
      overlay.classList.remove('hidden');
    }
  }

  private drawMinimap(entityManager: EntityManager) {
    const width = this.minimapCanvas.width;
    const height = this.minimapCanvas.height;
    
    // Clear map
    this.minimapCtx.fillStyle = '#111';
    this.minimapCtx.fillRect(0, 0, width, height);

    // Map 500x500 terrain (world: -250 to 250) to Canvas (0 to 200)
    const worldSize = 500;
    const sizeMultiplier = width / worldSize;

    // Draw Units
    for (const unit of entityManager.units) {
      if (!unit.alive) continue;

      const mapX = (unit.position.x + worldSize / 2) * sizeMultiplier;
      // Note: Threejs Z is forward/back mapped to screen Y
      const mapY = (unit.position.z + worldSize / 2) * sizeMultiplier;

      this.minimapCtx.fillStyle = unit.team === 0 ? '#ff5555' : '#5555ff';
      // Make tanks larger
      const dotSize = unit.type.includes('tank') ? 3 : 1;
      this.minimapCtx.fillRect(mapX - dotSize/2, mapY - dotSize/2, dotSize, dotSize);
    }
  }
}
