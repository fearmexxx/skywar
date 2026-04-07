import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls';

export class SceneManager {
  public scene: THREE.Scene;
  public camera: THREE.OrthographicCamera;
  public renderer: THREE.WebGLRenderer;
  public controls: MapControls;
  private resizeListener: () => void;
  private frustumSize = 400;

  constructor(container: HTMLElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87CEEB); // Sky blue
    this.scene.fog = new THREE.Fog(0x87CEEB, 300, 1500);

    const aspect = window.innerWidth / window.innerHeight;
    // 2.5D Isometric Orthographic Camera
    this.camera = new THREE.OrthographicCamera(
        this.frustumSize * aspect / -2,
        this.frustumSize * aspect / 2,
        this.frustumSize / 2,
        this.frustumSize / -2,
        -1000, // Deep near plane to prevent clipping when panned
        2000
    );
    
    // Position for a standard Isometric view (45 deg Y, ~35 deg X)
    this.camera.position.set(200, 200, 200); 
    this.camera.lookAt(new THREE.Vector3(0, 0, 0));

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.controls = new MapControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.screenSpacePanning = false;

    // Zoom limits for Orthographic are handled by minZoom/maxZoom
    this.controls.minZoom = 0.5;
    this.controls.maxZoom = 3.0;
    
    this.controls.maxPolarAngle = Math.PI / 2.1; 

    this.setupLighting();
    this.setupTerrain();
    this.setupEnvironment();
    this.setupHorizon();

    const minPan = new THREE.Vector3(-300, 0, -300);
    const maxPan = new THREE.Vector3(300, 0, 300);
    const _v = new THREE.Vector3();

    this.controls.addEventListener('change', () => {
        _v.copy(this.controls.target);
        this.controls.target.clamp(minPan, maxPan);
        _v.sub(this.controls.target);
        this.camera.position.sub(_v);
    });

    this.resizeListener = this.onWindowResize.bind(this);
    window.addEventListener('resize', this.resizeListener, false);
  }

  private setupHorizon() {
    // Large background plane to prevent "Blue Screen" at edges
    const geometry = new THREE.PlaneGeometry(2000, 2000);
    const material = new THREE.MeshStandardMaterial({ color: 0x1b2e1b, roughness: 1.0 });
    const horizon = new THREE.Mesh(geometry, material);
    horizon.rotateX(-Math.PI / 2);
    horizon.position.y = -5; // Slightly below main terrain
    this.scene.add(horizon);
  }

  public static getTerrainHeight(x: number, z: number): number {
    return Math.sin(x/30) * Math.cos(z/20) * 2;
  }

  private setupLighting() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(100, 200, 50);
    this.scene.add(dirLight);
  }

  private setupTerrain() {
    // 500x500 terrain
    const geometry = new THREE.PlaneGeometry(500, 500, 32, 32);
    // Move up so Z is correctly horizontal in world space but wait,
    // Three.js standard is Y is up. We'll use Y as up and rotate plane to be horizontal.
    geometry.rotateX(-Math.PI / 2);
    
    // Add simple height variations
    const position = geometry.attributes.position;
    for(let i=0; i<position.count; i++) {
        const x = position.getX(i);
        const z = position.getZ(i);
        // extremely basic procedural noise alternative
        const y = Math.sin(x/30) * Math.cos(z/20) * 2;
        position.setY(i, y);
    }
    geometry.computeVertexNormals();

    const material = new THREE.MeshLambertMaterial({ map: this.createMapTexture() });
    const ground = new THREE.Mesh(geometry, material);
    this.scene.add(ground);
  }

  private createMapTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;

    // Grass background
    ctx.fillStyle = '#4B6E32';
    ctx.fillRect(0, 0, 1024, 1024);

    // Draw dirt lanes (Dirt color: #8B5A2B)
    ctx.strokeStyle = '#8B5A2B';
    ctx.lineWidth = 40;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const w = 1024;
    const pad = 100;

    // Mid lane
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(w - pad, w - pad);
    ctx.stroke();

    // Top lane
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(w - pad, pad);
    ctx.lineTo(w - pad, w - pad);
    ctx.stroke();

    // Bottom lane
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(pad, w - pad);
    ctx.lineTo(w - pad, w - pad);
    ctx.stroke();
    
    // Bases
    ctx.fillStyle = '#ff5555';
    ctx.beginPath();
    ctx.arc(pad, pad, 50, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5555ff';
    ctx.beginPath();
    ctx.arc(w - pad, w - pad, 50, 0, Math.PI * 2);
    ctx.fill();

    return new THREE.CanvasTexture(canvas);
  }

  private setupEnvironment() {
    const obstacleCount = 60;
    const worldSize = 500;

    for (let i = 0; i < obstacleCount; i++) {
        const x = (Math.random() - 0.5) * worldSize;
        const z = (Math.random() - 0.5) * worldSize;

        // Skip the dirt lanes (procedural check)
        // Pad = 100, so world -200 to 200. Lanes are roughly at corners/center
        const isNearBase = Math.abs(x) > 180 && Math.abs(z) > 180;
        const isNearMid = Math.abs(x - z) < 20;
        const isNearEdge = Math.abs(x + z) < 20;

        if (isNearBase || isNearMid || isNearEdge) continue;

        const isTree = Math.random() > 0.5;
        const groundY = SceneManager.getTerrainHeight(x, z);

        if (isTree) {
            // Tree
            const trunk = new THREE.Mesh(
                new THREE.CylinderGeometry(0.5, 0.8, 4),
                new THREE.MeshLambertMaterial({ color: 0x4d3319 })
            );
            const leaves = new THREE.Mesh(
                new THREE.ConeGeometry(3, 8, 8),
                new THREE.MeshLambertMaterial({ color: 0x2d4d19 })
            );
            leaves.position.y = 5;
            const tree = new THREE.Group();
            tree.add(trunk);
            tree.add(leaves);
            tree.position.set(x, groundY + 2, z);
            this.scene.add(tree);
        } else {
            // Rock
            const Rock = new THREE.Mesh(
                new THREE.SphereGeometry(1 + Math.random() * 2, 8, 8),
                new THREE.MeshLambertMaterial({ color: 0x808080 })
            );
            Rock.scale.y = 0.6;
            Rock.position.set(x, groundY + 1, z);
            this.scene.add(Rock);
        }
    }
  }

  public onWindowResize() {
    const aspect = window.innerWidth / window.innerHeight;
    this.camera.left = -this.frustumSize * aspect / 2;
    this.camera.right = this.frustumSize * aspect / 2;
    this.camera.top = this.frustumSize / 2;
    this.camera.bottom = -this.frustumSize / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  public render() {
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  public dispose() {
    this.controls.dispose();
    window.removeEventListener('resize', this.resizeListener);
    this.renderer.dispose();
  }
}
