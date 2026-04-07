import * as THREE from 'three';
import { EntityManager } from './EntityManager';
import { Tank } from '../entities/Tank';
import { Infantry } from '../entities/Infantry';

export class WaveSpawner {
  private waveTimer = 0;
  private waveInterval = 20.0; // seconds

  constructor(private entityManager: EntityManager) {}

  public update(dt: number) {
    this.waveTimer -= dt;
    if (this.waveTimer <= 0) {
      this.waveTimer = this.waveInterval;
      this.spawnWave();
    }
  }

  private spawnWave() {
    this.spawnForTeam(0, new THREE.Vector3(-200, 0, -200));
    this.spawnForTeam(1, new THREE.Vector3(200, 0, 200));
  }

  private spawnForTeam(team: number, pos: THREE.Vector3) {
    const lanes: ('top' | 'mid' | 'bot')[] = ['top', 'mid', 'bot'];
    
    // Spawn a group for each lane
    for (const lane of lanes) {
      // 1 Tank per lane
      const tank = new Tank(pos.clone(), team);
      tank.type = `tank_hull_${team}`;
      tank.laneAssignment = lane;
      this.entityManager.addUnit(tank);

      // 4 Infantry per lane
      for (let i = 0; i < 4; i++) {
        // slightly jitter position so they don't spawn entirely overlaid
        const jitterPos = pos.clone().add(new THREE.Vector3(Math.random()*4-2, 0, Math.random()*4-2));
        const inf = new Infantry(jitterPos, team);
        inf.type = `infantry_${team}`;
        inf.laneAssignment = lane;
        this.entityManager.addUnit(inf);
      }
    }
  }
}
