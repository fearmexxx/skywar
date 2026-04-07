import * as THREE from 'three';
import { Unit } from '../entities/Unit';
import { EntityManager } from '../core/EntityManager';
import { redCommander, blueCommander } from '../core/PlayerState';

const WAYPOINTS = {
  top: [new THREE.Vector3(-200, 0, -200), new THREE.Vector3(-200, 0, 200), new THREE.Vector3(200, 0, 200)],
  mid: [new THREE.Vector3(-200, 0, -200), new THREE.Vector3(0, 0, 0), new THREE.Vector3(200, 0, 200)],
  bot: [new THREE.Vector3(-200, 0, -200), new THREE.Vector3(200, 0, -200), new THREE.Vector3(200, 0, 200)]
};

export class CommanderAI {
  public team: number;
  public state: string = 'idle';

  constructor(team: number) {
    this.team = team;
  }

  public update(dt: number, myUnits: Unit[], enemyUnits: Unit[], entityManager: EntityManager) {
    if (myUnits.length === 0) return;

    for (const unit of myUnits) {
      if (!unit.alive) continue;
      
      unit.lastAttackTime += dt;

      // 1. Separation force (Flocking)
      const separation = new THREE.Vector3();
      let neighborCount = 0;
      for (const friend of myUnits) {
        if (!friend.alive || friend === unit) continue;
        const distSq = unit.position.distanceToSquared(friend.position);
        const minSep = unit.collisionRadius + friend.collisionRadius + 4; // Slightly more padding
        if (distSq < minSep * minSep && distSq > 0.001) {
          const push = new THREE.Vector3().subVectors(unit.position, friend.position);
          push.normalize().divideScalar(Math.sqrt(distSq)); 
          separation.add(push);
          neighborCount++;
        }
      }
      if (neighborCount > 0) {
        separation.multiplyScalar(unit.maxSpeed * 3); // Stronger push
      }

      // 2. Find nearest enemy within aggro range
      let nearestEnemy = null;
      let minDistSq = Infinity;
      const aggroSq = unit.aggroRange * unit.aggroRange;

      // Tower/Building Logic: Stationary defense
      if (unit.isBuilding && unit.type.includes('tower')) {
        let towerTarget = null;
        let towerMinDistSq = 40 * 40; // Tower range 40
        for (const enemy of enemyUnits) {
          if (!enemy.alive) continue;
          const dSq = unit.position.distanceToSquared(enemy.position);
          if (dSq < towerMinDistSq) {
            towerMinDistSq = dSq;
            towerTarget = enemy;
          }
        }
        if (towerTarget) {
          if (unit.lastAttackTime >= unit.attackCooldown) {
            unit.lastAttackTime = 0;
            this.applyDamage(unit, towerTarget, 35); // Big tower hit
            entityManager.drawLaser(unit.position, towerTarget.position, unit.team === 0 ? 0xff0000 : 0x0000ff);
          }
        }
        unit.velocity.set(0, 0, 0);
        continue; // Skip the rest for buildings
      }

      for (const enemy of enemyUnits) {
        if (!enemy.alive) continue;
        
        // Target Filtering (Dogfighting / AA)
        if (enemy.isAir && !unit.canTargetAir) continue; // cannot shoot up
        
        const distSq = unit.position.distanceToSquared(enemy.position);
        
        // Priority adjustment
        let weight = 1.0;
        if (unit.isAir && enemy.isAir) weight = 0.5;
        if (enemy.isBuilding) weight = 0.4; // Prioritize objective units
        
        const weightedDistSq = distSq * weight;
        if (weightedDistSq < minDistSq && distSq <= aggroSq) {
          minDistSq = weightedDistSq;
          nearestEnemy = enemy;
        }
      }

      const targetVelocity = new THREE.Vector3();

      // 3. Action Logic: Attack or Move along Waypoints
      if (nearestEnemy) {
        // Turret Aiming Logic (shared for all units)
        const lookTarget = nearestEnemy.position.clone();
        if (!unit.isAir) lookTarget.y = unit.position.y; 
        
        const dummyTurret = new THREE.Object3D();
        dummyTurret.position.copy(unit.position);
        dummyTurret.lookAt(lookTarget);
        unit.turretQuaternion.slerp(dummyTurret.quaternion, 15 * dt);

        const actualDistSq = unit.position.distanceToSquared(nearestEnemy.position);
        const dist = Math.sqrt(actualDistSq);
        const dir = new THREE.Vector3().subVectors(nearestEnemy.position, unit.position);

        if (dist <= unit.attackRange) {
          targetVelocity.copy(separation);

          if (unit.lastAttackTime >= unit.attackCooldown) {
            unit.lastAttackTime = 0;
            const rawDmg = unit.dmgMin + Math.random() * (unit.dmgMax - unit.dmgMin);
            
            if (unit.splashRadius > 0) {
              const splashSq = unit.splashRadius * unit.splashRadius;
              for (const victim of enemyUnits) {
                if (!victim.alive) continue;
                const dSq = victim.position.distanceToSquared(nearestEnemy.position);
                if (dSq <= splashSq) {
                  const multiplier = victim === nearestEnemy ? 1.0 : 0.5;
                  this.applyDamage(unit, victim, rawDmg * multiplier);
                }
              }
            } else {
              this.applyDamage(unit, nearestEnemy, rawDmg);
            }

            const color = unit.team === 0 ? 0xff5555 : 0x5555ff;
            entityManager.drawLaser(unit.position, nearestEnemy.position, color);
          }
        } else {
          dir.normalize().multiplyScalar(unit.maxSpeed);
          targetVelocity.copy(dir).add(separation); 
        }
      } else {
        // Waypoint / Lane Logic
        if (unit.laneAssignment !== 'none') {
          const path = WAYPOINTS[unit.laneAssignment];
          const targetWpIndex = this.team === 0 ? unit.waypointIndex : (path.length - 1 - unit.waypointIndex);
          
          if (targetWpIndex >= 0 && targetWpIndex < path.length) {
            const wp = path[targetWpIndex];
            const distToWp = unit.position.distanceTo(wp);
            
            if (distToWp < 15) {
               unit.waypointIndex++;
            } else {
               const dir = new THREE.Vector3().subVectors(wp, unit.position);
               dir.normalize().multiplyScalar(unit.maxSpeed);
               targetVelocity.copy(dir).add(separation);
            }
          } else {
             targetVelocity.copy(separation);
          }
        } else {
          targetVelocity.copy(separation);
        }
      }

      // Clamp speed
      if (targetVelocity.length() > unit.maxSpeed) {
        targetVelocity.normalize().multiplyScalar(unit.maxSpeed);
      }
      unit.velocity.copy(targetVelocity);
    }
  }

  private applyDamage(attacker: Unit, target: Unit, amount: number) {
    target.takeDamage(amount);
    if (!target.alive) {
      attacker.gainXP(target.xpValue);
      const cmd = attacker.team === 0 ? redCommander : blueCommander;
      cmd.addGold(target.goldValue);
      cmd.addKill();
      const enemyCmd = target.team === 0 ? redCommander : blueCommander;
      enemyCmd.addLoss();
    }
  }
}
