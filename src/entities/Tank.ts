import * as THREE from 'three';
import { Unit } from './Unit';

export class Tank extends Unit {
  constructor(position: THREE.Vector3, team: number) {
    super(position, team);
    this.type = 'tank_hull'; // default to hull
    this.maxSpeed = 5;
    this.hp = 300;
    this.maxHp = 300;
    this.attackRange = 40;
    this.attackCooldown = 2.0;
    this.collisionRadius = 4;

    this.armor = 10;
    this.dmgMin = 25;
    this.dmgMax = 40;
    this.xpValue = 100;
    this.goldValue = 50;
    
    this.canTargetAir = true;
    this.splashRadius = 8;
  }

  public update(dt: number) {
    super.update(dt);
    // Tank specific update features like turret rotating towards enemy
  }
}
