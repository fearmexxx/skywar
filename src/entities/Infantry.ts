import * as THREE from 'three';
import { Unit } from './Unit';

export class Infantry extends Unit {
  constructor(position: THREE.Vector3, team: number) {
    super(position, team);
    this.type = 'infantry';
    this.maxSpeed = 8;
    this.hp = 50;
    this.maxHp = 50;
    this.attackRange = 25;
    this.attackCooldown = 0.5;
    this.collisionRadius = 1.5;

    this.armor = 2;
    this.dmgMin = 10;
    this.dmgMax = 15;
    this.xpValue = 25;
    this.goldValue = 15;
  }

  public update(dt: number) {
    super.update(dt);
    // Infantry specific flocking rules or hiding behind cover could go here
  }
}
