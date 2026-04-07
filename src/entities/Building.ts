import * as THREE from 'three';
import { Unit } from './Unit';

export class Building extends Unit {
  constructor(position: THREE.Vector3, team: number) {
    super(position, team);
    this.maxHp = 1500;
    this.hp = 1500;
    this.armor = 20;
    this.isBuilding = true;
  }
}

export class Tower extends Building {
  public attackRange = 40;
  public attackDamage = 50;
  public attackCooldown = 0.8;
  public timer = 0;

  constructor(position: THREE.Vector3, team: number) {
    super(position, team);
    this.maxHp = 1000;
    this.hp = 1000;
    this.type = `tower_${team}`;
  }
}

export class Barrack extends Building {
  constructor(position: THREE.Vector3, team: number) {
    super(position, team);
    this.maxHp = 1200;
    this.hp = 1200;
    this.type = `barrack_${team}`;
  }
}
