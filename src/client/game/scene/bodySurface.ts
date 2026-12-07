import * as THREE from 'three';
import { splat, type HeightGrid } from './drape';
import { interactables } from './Interactable';

export function findCreature(): THREE.Object3D | null {
  for (const object of interactables) {
    if (object.userData.interactId === 'creature') return object;
  }
  return null;
}

function drawnMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  root.traverseVisible((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const materials = Array.isArray(o.material) ? o.material : [o.material];
    // The invisible interaction proxy box is not part of the body.
    if (materials.some((m: THREE.Material) => m.visible)) meshes.push(o);
  });
  return meshes;
}

/** Changes whenever the drawn body changes (placeholder swapped for the model, limbs attached). */
export function bodySignature(root: THREE.Object3D): string {
  return drawnMeshes(root)
    .map((m) => `${m.id}:${m.geometry.id}`)
    .join(',');
}

const vertex = new THREE.Vector3();

/**
 * Records the top surface of the creature's body, as currently posed, into the grid.
 * Skinned meshes report their posed vertices, so this follows the skeleton.
 */
export function sampleBody(
  root: THREE.Object3D,
  grid: HeightGrid,
  maxY = Infinity,
  /** Read every Nth vertex: cheaper repeated sampling while the body moves. */
  stride = 1
): void {
  root.updateMatrixWorld(true);
  for (const mesh of drawnMeshes(root)) {
    if (mesh instanceof THREE.SkinnedMesh) mesh.skeleton.update();
    const position = mesh.geometry.getAttribute('position');
    for (let i = 0; i < position.count; i += stride) {
      mesh.getVertexPosition(i, vertex);
      vertex.applyMatrix4(mesh.matrixWorld);
      splat(grid, vertex.x, Math.min(vertex.y, maxY), vertex.z);
    }
  }
}
