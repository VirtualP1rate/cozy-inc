import * as THREE from "three";

/**
 * Phase 0 renderer: an orthographic camera and one instanced mesh for the block, so the sprite
 * layer stays a single draw call. Cells are placed on the documented 64 px grid; the atlas itself
 * arrives in Phase 1, so the block renders empty for now.
 */
export const CELL_PITCH = 64;

export interface BlockView {
  renderer: THREE.WebGLRenderer;
  drawCalls: () => number;
}

export function createBlock(canvas: HTMLCanvasElement): BlockView {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#14171f");

  const camera = new THREE.OrthographicCamera(-400, 400, 300, -300, 0.1, 100);
  camera.position.set(0, 0, 10);

  const cols = 12;
  const rows = 9;
  const geometry = new THREE.PlaneGeometry(CELL_PITCH, CELL_PITCH);
  const material = new THREE.MeshBasicMaterial({ color: "#1d2129" });
  const cells = new THREE.InstancedMesh(geometry, material, cols * rows);

  const matrix = new THREE.Matrix4();
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      // z-sorted by grid row, so a later row draws over an earlier one.
      matrix.setPosition((col - cols / 2) * CELL_PITCH, (rows / 2 - row) * CELL_PITCH, -row);
      cells.setMatrixAt(row * cols + col, matrix);
    }
  }
  cells.instanceMatrix.needsUpdate = true;
  scene.add(cells);

  renderer.render(scene, camera);

  return {
    renderer,
    drawCalls: () => renderer.info.render.calls,
  };
}
