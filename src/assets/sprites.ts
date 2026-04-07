import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const getPremiumMaterial = (teamColor: number) => {
  return new THREE.MeshStandardMaterial({
    color: teamColor,
    metalness: 0.8,
    roughness: 0.2,
    emissive: teamColor,
    emissiveIntensity: 0.3
  });
};

export function createTankHullMesh(teamColor: number) {
  const hull = new THREE.BoxGeometry(4, 1.5, 6);
  return new THREE.Mesh(hull, getPremiumMaterial(teamColor));
}

export function createTankTurretMesh(teamColor: number) {
  const turret = new THREE.BoxGeometry(2, 1, 2.5);
  const barrel = new THREE.BoxGeometry(0.4, 0.4, 4);
  barrel.translate(0, 0, 1.5); 

  const merged = BufferGeometryUtils.mergeGeometries([turret, barrel]);
  return new THREE.Mesh(merged, getPremiumMaterial(teamColor));
}

export function createInfantryMesh(teamColor: number) {
  const body = new THREE.BoxGeometry(1.2, 2.5, 0.8);
  const head = new THREE.SphereGeometry(0.5);
  head.translate(0, 1.5, 0);
  const weapon = new THREE.BoxGeometry(0.3, 0.3, 2);
  weapon.translate(0.5, 0.5, 1);

  const merged = BufferGeometryUtils.mergeGeometries([body, head, weapon]);
  return new THREE.Mesh(merged, getPremiumMaterial(teamColor));
}

export function createAirMesh(teamColor: number) {
  const body = new THREE.BoxGeometry(2, 1, 8);
  const wings = new THREE.BoxGeometry(10, 0.2, 3);
  wings.translate(0, 0, 1);
  const tail = new THREE.BoxGeometry(0.2, 2, 2);
  tail.translate(0, 1, -3);

  const merged = BufferGeometryUtils.mergeGeometries([body, wings, tail]);
  return new THREE.Mesh(merged, getPremiumMaterial(teamColor));
}

export function createTowerMesh(teamColor: number) {
  const base = new THREE.CylinderGeometry(5, 6, 2);
  const body = new THREE.CylinderGeometry(3, 4, 15, 6);
  body.translate(0, 8, 0);
  const head = new THREE.BoxGeometry(4, 3, 4);
  head.translate(0, 16, 0);

  const merged = BufferGeometryUtils.mergeGeometries([base, body, head]);
  return new THREE.Mesh(merged, getPremiumMaterial(teamColor));
}

export function createBarrackMesh(teamColor: number) {
  const foundation = new THREE.BoxGeometry(12, 1, 10);
  const building = new THREE.BoxGeometry(10, 8, 8);
  building.translate(0, 4, 0);
  const chimney = new THREE.CylinderGeometry(1, 1, 3);
  chimney.translate(3, 8, 0);

  const merged = BufferGeometryUtils.mergeGeometries([foundation, building, chimney]);
  return new THREE.Mesh(merged, getPremiumMaterial(teamColor));
}

