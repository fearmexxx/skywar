import * as THREE from 'three';
import { Unit } from './Unit';

export class Base extends Unit {
  constructor(position: THREE.Vector3, team: number) {
    super(position, team);
    this.type = 'base';
    this.maxSpeed = 0; // Buildings don't move
    this.hp = 5000;
    this.maxHp = 5000;
    this.collisionRadius = 15;
    this.attackRange = 60; // Provide some base defense
    this.attackCooldown = 0.5; // Fast firing laser defense
  }

  public update(dt: number) {
    // Override to prevent movement calculations if necessary,
    // though velocity is 0 so it's fine.
    super.update(dt);
  }
}
