import * as THREE from 'three';

export class InputManager {
  public raycaster = new THREE.Raycaster();
  public mouse = new THREE.Vector2();
  public keys: Record<string, boolean> = {};

  constructor(private camera: THREE.PerspectiveCamera, private domElement: HTMLElement) {
    window.addEventListener('keydown', (e) => this.keys[e.code] = true);
    window.addEventListener('keyup', (e) => this.keys[e.code] = false);
    
    this.domElement.addEventListener('mousemove', (e) => {
      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });
  }

  public getIntersection(objects: THREE.Object3D[]): THREE.Intersection | null {
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(objects, false);
    return intersects.length > 0 ? intersects[0] : null;
  }
}
