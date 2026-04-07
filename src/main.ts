import './style.css';
import * as THREE from 'three';
import { SceneManager } from './core/SceneManager';
import { EntityManager } from './core/EntityManager';
import { Base } from './entities/Base';
import { CommanderAI } from './ai/CommanderAI';
import { UIManager } from './ui/UIManager';
import { WaveSpawner } from './core/WaveSpawner';

import { Tower, Barrack } from './entities/Building';
import { createTankHullMesh, createTankTurretMesh, createInfantryMesh, createAirMesh, createTowerMesh, createBarrackMesh } from './assets/sprites';
import { createUnitIcon } from './assets/icons';

let sceneManager: SceneManager;
let entityManager: EntityManager;
let uiManager: UIManager;
let commanders: CommanderAI[] = [];
let waveSpawner: WaveSpawner;
let clock: THREE.Clock;
let isGameOver = false;
let base0: Base;
let base1: Base;

function init() {
  const container = document.getElementById('game-container');
  if (!container) return;

  sceneManager = new SceneManager(container);
  entityManager = new EntityManager(sceneManager.scene);
  uiManager = new UIManager(sceneManager);
  waveSpawner = new WaveSpawner(entityManager);
  clock = new THREE.Clock();

  const loading = document.getElementById('loading');
  if (loading) loading.style.display = 'none';

  const team1Color = 0xff3333; // Red
  const team2Color = 0x3333ff; // Blue

  // Register 3D Composite Meshes
  entityManager.registerMeshType('tank_hull_0', createTankHullMesh(team1Color), 500);
  entityManager.registerMeshType('tank_hull_1', createTankHullMesh(team2Color), 500);
  entityManager.registerMeshType('tank_turret_0', createTankTurretMesh(team1Color), 500);
  entityManager.registerMeshType('tank_turret_1', createTankTurretMesh(team2Color), 500);

  entityManager.registerMeshType('infantry_0', createInfantryMesh(team1Color), 1000);
  entityManager.registerMeshType('infantry_1', createInfantryMesh(team2Color), 1000);
  entityManager.registerMeshType('air_0', createAirMesh(team1Color), 200);
  entityManager.registerMeshType('air_1', createAirMesh(team2Color), 200);
  
  // Register Buildings
  entityManager.registerMeshType('tower_0', createTowerMesh(team1Color), 20);
  entityManager.registerMeshType('tower_1', createTowerMesh(team2Color), 20);
  entityManager.registerMeshType('barrack_0', createBarrackMesh(team1Color), 10);
  entityManager.registerMeshType('barrack_1', createBarrackMesh(team2Color), 10);

  // Register Floating Icons (Sprites)
  entityManager.registerIconType('tank_hull_0', createUnitIcon('tank', team1Color), 500);
  entityManager.registerIconType('tank_hull_1', createUnitIcon('tank', team2Color), 500);
  entityManager.registerIconType('tank_turret_0', new THREE.Texture(), 1); 
  entityManager.registerIconType('tank_turret_1', new THREE.Texture(), 1); 

  entityManager.registerIconType('infantry_0', createUnitIcon('infantry', team1Color), 1000);
  entityManager.registerIconType('infantry_1', createUnitIcon('infantry', team2Color), 1000);
  entityManager.registerIconType('air_0', createUnitIcon('air', team1Color), 200);
  entityManager.registerIconType('air_1', createUnitIcon('air', team2Color), 200);
  
  entityManager.registerIconType('tower_0', createUnitIcon('base', team1Color), 20);
  entityManager.registerIconType('tower_1', createUnitIcon('base', team2Color), 20);
  entityManager.registerIconType('barrack_0', createUnitIcon('base', team1Color), 10);
  entityManager.registerIconType('barrack_1', createUnitIcon('base', team2Color), 10);

  // Bases remain as boxes for now
  const bMesh1Obj = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({color: team1Color}));
  const bMesh2Obj = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({color: team2Color}));
  entityManager.registerMeshType('base_0', bMesh1Obj, 1);
  entityManager.registerMeshType('base_1', bMesh2Obj, 1);
  entityManager.registerIconType('base_0', createUnitIcon('base', team1Color), 1);
  entityManager.registerIconType('base_1', createUnitIcon('base', team2Color), 1);

  // Spawn Bases
  base0 = new Base(new THREE.Vector3(-200, 10, -200), 0);
  base0.type = 'base_0';
  entityManager.addUnit(base0);

  base1 = new Base(new THREE.Vector3(200, 10, 200), 1);
  base1.type = 'base_1';
  entityManager.addUnit(base1);

  // Spawn Defensive Towers
  const spawnTower = (pos: THREE.Vector3, team: number) => {
    const t = new Tower(pos, team);
    entityManager.addUnit(t);
  };

  // Red Team Towers
  spawnTower(new THREE.Vector3(-200, 0, -50), 0); // Top
  spawnTower(new THREE.Vector3(-70, 0, -70), 0);  // Mid
  spawnTower(new THREE.Vector3(-50, 0, -200), 0); // Bot

  // Blue Team Towers
  spawnTower(new THREE.Vector3(50, 0, 200), 1);   // Top
  spawnTower(new THREE.Vector3(70, 0, 70), 1);    // Mid
  spawnTower(new THREE.Vector3(200, 0, 50), 1);   // Bot

  // Spawn Final Barracks (Fortresses)
  const b0 = new Barrack(new THREE.Vector3(-150, 0, -150), 0);
  entityManager.addUnit(b0);
  const b1 = new Barrack(new THREE.Vector3(150, 0, 150), 1);
  entityManager.addUnit(b1);

  commanders = [];
  commanders.push(new CommanderAI(0));
  commanders.push(new CommanderAI(1));

  animate();
}

function animate() {
  requestAnimationFrame(animate);
  const rawDt = clock.getDelta();

  if (!isGameOver) {
    const dt = rawDt * uiManager.getSpeedModifier();

    // Check Win/Loss
    // Avoid checking on frame 1 to allow full initialization
    if (clock.getElapsedTime() > 1.0) {
      if (!base0.alive || !base1.alive) {
        isGameOver = true;
        const winner = base0.alive ? 'RED TEAM VICTORY' : 'BLUE TEAM VICTORY';
        console.log(`Game Over! Result: ${winner}`);
        uiManager.showGameOver(winner);
      }
    }

    // Handle unit spawning periodically based on gametime
    waveSpawner.update(dt);

    // Run AI
    const team0Units = entityManager.units.filter(u => u.team === 0);
    const team1Units = entityManager.units.filter(u => u.team === 1);
    commanders[0].update(dt, team0Units, team1Units, entityManager);
    commanders[1].update(dt, team1Units, team0Units, entityManager);

    entityManager.update(dt, sceneManager.camera);
  }

  uiManager.update(rawDt, entityManager); 
  sceneManager.render();
}

window.onload = init;
