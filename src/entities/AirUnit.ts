import * as THREE from 'three';
import { Unit } from './Unit';

export class AirUnit extends Unit {
  public altitude = 15;

  constructor(position: THREE.Vector3, team: number) {
    super(position, team);
    this.type = 'air';
    this.maxSpeed = 20;
    this.hp = 80;
    this.maxHp = 80;
    this.attackRange = 45;
    this.attackCooldown = 0.8;
    this.collisionRadius = 6;

    this.armor = 5;
    this.dmgMin = 15;
    this.dmgMax = 25;
    this.xpValue = 50;
    this.goldValue = 30;
    
    this.isAir = true;
    this.canTargetAir = true;
    
    // Air units start at fixed altitude
    this.position.y = this.altitude;
  }

  public update(dt: number) {
    super.update(dt);
    // Maintain altitude
    this.position.y = this.altitude;
  }
}
