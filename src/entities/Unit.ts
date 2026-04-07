import * as THREE from 'three';

export class Unit {
  public position = new THREE.Vector3();
  public velocity = new THREE.Vector3();
  public quaternion = new THREE.Quaternion();
  public turretQuaternion = new THREE.Quaternion(); // Independent aiming
  
  public maxSpeed = 10;
  public hp = 100;
  public maxHp = 100;
  public alive = true;
  
  public isAir = false;
  public canTargetAir = false;
  public isBuilding = false;
  public splashRadius = 0; // Default no splash
  
  // Identifying properties
  public type: string = 'base';
  public team: number = 0;
  public instanceId: number = -1;

  public attackRange = 20;
  public attackCooldown = 1.0;
  public lastAttackTime = 0;
  public collisionRadius = 2; // For separation
  public aggroRange = 60; // How far to look for enemies off path

  public laneAssignment: 'top' | 'mid' | 'bot' | 'none' = 'none';
  public waypointIndex: number = 0;

  // RPG Stats
  public level: number = 1;
  public xp: number = 0;
  public xpNext: number = 100;
  public xpValue: number = 25; // XP given to killer
  public goldValue: number = 15; // Gold given to killer
  public armor: number = 2;
  public dmgMin: number = 8;
  public dmgMax: number = 12;

  constructor(position: THREE.Vector3, team: number) {
    this.position.copy(position);
    this.team = team;
  }

  public gainXP(amount: number) {
    this.xp += amount;
    while (this.xp >= this.xpNext) {
      this.levelUp();
    }
  }

  private levelUp() {
    this.level++;
    this.xp -= this.xpNext;
    this.xpNext = Math.floor(this.xpNext * 1.2);
    
    // Boost stats
    this.maxHp += 20;
    this.hp = this.maxHp; // Heal on level up
    this.dmgMin += 2;
    this.dmgMax += 2;
    this.armor += 1;
    
    console.log(`Unit ${this.type} leveled up to ${this.level}!`);
  }

  public takeDamage(amount: number): number {
    const reducedDamage = Math.max(1, amount - this.armor);
    this.hp -= reducedDamage;
    return reducedDamage;
  }

  public update(dt: number) {
    if (this.hp <= 0) {
      this.alive = false;
      return;
    }
    
    // Basic kinematic integration
    this.position.addScaledVector(this.velocity, dt);

    // Look at movement direction
    if (this.velocity.lengthSq() > 0.1) {
      // Y is UP in this game engine
      const targetPos = this.position.clone().add(this.velocity);
      const dummyObj = new THREE.Object3D();
      dummyObj.position.copy(this.position);
      dummyObj.lookAt(targetPos);
      
      // Slerp towards desired direction for smooth rotation
      this.quaternion.slerp(dummyObj.quaternion, 10 * dt);
    }
    
    // Smoothly rest turret if not attacking (handled by slerp in AI if target present)
    // Here we provide a default slerp to hull orientation to avoid static snapping
    this.turretQuaternion.slerp(this.quaternion, 2 * dt);
  }
}
