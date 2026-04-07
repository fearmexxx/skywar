import * as THREE from 'three';
import { Unit } from '../entities/Unit';
import { SceneManager } from './SceneManager';

export class EntityManager {
  public units: Unit[] = [];
  public meshes: Record<string, THREE.InstancedMesh> = {};
  public iconMeshes: Record<string, THREE.InstancedMesh> = {};
  public scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public registerMeshType(type: string, mesh: THREE.Mesh, maxInstances: number) {
    const instancedMesh = new THREE.InstancedMesh(mesh.geometry, mesh.material, maxInstances);
    instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    instancedMesh.castShadow = true;
    instancedMesh.receiveShadow = true;
    this.scene.add(instancedMesh);
    this.meshes[type] = instancedMesh;
  }

  public registerIconType(type: string, texture: THREE.Texture, maxInstances: number) {
    const geometry = new THREE.PlaneGeometry(3, 3);
    const material = new THREE.MeshBasicMaterial({ 
      map: texture, 
      transparent: true, 
      depthTest: false,
      alphaTest: 0.5 
    });
    const instancedMesh = new THREE.InstancedMesh(geometry, material, maxInstances);
    instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(instancedMesh);
    this.iconMeshes[type] = instancedMesh;
  }

  public addUnit(unit: Unit) {
    this.units.push(unit);
  }

  public update(dt: number, camera: THREE.Camera) {
    // Group units by type
    const byType: Record<string, Unit[]> = {};
    for (const unit of this.units) {
      if (!unit.alive) continue;
      unit.update(dt);
      
      if (!byType[unit.type]) byType[unit.type] = [];
      unit.instanceId = byType[unit.type].length;
      byType[unit.type].push(unit);
    }

    // Update Instance Matrices
    const dummy = new THREE.Object3D();
    const iconDummy = new THREE.Object3D();
    const time = performance.now() * 0.001; // Current game time in seconds

    for (const type in this.meshes) {
      const instancedMesh = this.meshes[type];
      const iconMesh = this.iconMeshes[type];
      const unitsOfType = byType[type] || [];
      
      // For tanks, we also need to update the turret mesh
      const turretType = type.replace('hull', 'turret');
      const turretMesh = this.meshes[turretType];

      for (let i = 0; i < unitsOfType.length; i++) {
        const u = unitsOfType[i];
        
        // Procedural Animations
        let bobbing = 0;
        let swaying = 0;
        const groundHeight = SceneManager.getTerrainHeight(u.position.x, u.position.z);
        
        if (u.type.includes('infantry')) {
          // Walk sway
          if (u.velocity.lengthSq() > 0.1) {
            swaying = Math.sin(time * 15) * 0.2;
          }
        } else if (u.type.includes('air')) {
          // Air unit bobbing relative to altitude
          bobbing = Math.sin(time * 3) * 0.5;
        } else if (u.type.includes('tank')) {
          // Tank heavy bob
          bobbing = Math.sin(time * 5) * 0.1;
        } else if (u.isBuilding) {
          // Buildings are static
          bobbing = 0;
          swaying = 0;
        }

        dummy.position.copy(u.position);
        
        // Final vertical positioning
        if (u.type.includes('air')) {
           dummy.position.y = groundHeight + 15 + bobbing; // Maintain altitude
        } else if (u.isBuilding) {
           dummy.position.y = groundHeight; // No offset needed for the mesh bases
        } else {
           dummy.position.y = groundHeight + 0.5 + bobbing; // Snap to ground
        }
        
        dummy.quaternion.copy(u.quaternion);
        if (swaying !== 0) {
          const swayQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), swaying);
          dummy.quaternion.multiply(swayQuat);
        }
        
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(i, dummy.matrix);

        // Update Turret if this is a tank_hull
        if (turretMesh && u.type.includes('tank')) {
          dummy.quaternion.copy(u.turretQuaternion);
          dummy.updateMatrix();
          turretMesh.setMatrixAt(i, dummy.matrix);
        }

        // Update Icons
        if (iconMesh) {
          iconDummy.position.copy(u.position);
          iconDummy.position.y += u.isBuilding ? 20 : 10; // Float higher for buildings
          iconDummy.quaternion.copy(camera.quaternion); // Always face camera
          iconDummy.scale.set(1, 1, 1);
          iconDummy.updateMatrix();
          iconMesh.setMatrixAt(i, iconDummy.matrix);
        }
      }

      // Finalize Instance Counts
      if (!type.includes('turret')) {
        instancedMesh.count = unitsOfType.length;
      }
      // If this is a turret mesh, its count was already set by its corresponding hull unit loop
      // or will be if we change the logic to do it there.
      // Let's make it explicit here:
      const hullType = type.replace('turret', 'hull');
      if (type.includes('turret')) {
        instancedMesh.count = (byType[hullType] || []).length;
      }

      instancedMesh.instanceMatrix.needsUpdate = true;
      if (iconMesh) {
        iconMesh.count = unitsOfType.length;
        iconMesh.instanceMatrix.needsUpdate = true;
      }
    }

    // Basic cleanup of dead units (in a real scenario, use object pooling)
    this.units = this.units.filter(u => u.alive);

    // Render lasers
    if (this.laserGeometry) {
      if (this.laserCount > 0) {
        this.laserGeometry.setDrawRange(0, this.laserCount * 2);
        this.laserGeometry.attributes.position.needsUpdate = true;
        this.laserGeometry.attributes.color.needsUpdate = true;
      } else {
        this.laserGeometry.setDrawRange(0, 0);
      }
      this.laserCount = 0; // reset for next frame
    }
  }

  private laserGeometry: THREE.BufferGeometry | null = null;
  private laserMaterial: THREE.LineBasicMaterial | null = null;
  private laserMesh: THREE.LineSegments | null = null;
  private laserCount = 0;
  private maxLasers = 1000;

  public drawLaser(start: THREE.Vector3, end: THREE.Vector3, color: number) {
    if (!this.laserGeometry) {
      this.laserGeometry = new THREE.BufferGeometry();
      const positions = new Float32Array(this.maxLasers * 2 * 3);
      const colors = new Float32Array(this.maxLasers * 2 * 3);
      this.laserGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      this.laserGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      
      this.laserMaterial = new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.8 });
      this.laserMesh = new THREE.LineSegments(this.laserGeometry, this.laserMaterial);
      this.scene.add(this.laserMesh);
    }

    if (this.laserCount >= this.maxLasers) return;

    const positions = this.laserGeometry.attributes.position.array as Float32Array;
    const colors = this.laserGeometry.attributes.color.array as Float32Array;
    
    const i = this.laserCount * 6;
    positions[i] = start.x; positions[i+1] = start.y + 1.5; positions[i+2] = start.z;
    positions[i+3] = end.x; positions[i+4] = end.y + 1.5;   positions[i+5] = end.z;

    const c = new THREE.Color(color);
    colors[i] = c.r; colors[i+1] = c.g; colors[i+2] = c.b;
    colors[i+3] = c.r; colors[i+4] = c.g; colors[i+5] = c.b;

    this.laserCount++;
  }
}
