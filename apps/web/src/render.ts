import * as THREE from "three";

/**
 * Phase 0 renderer: an orthographic camera and one instanced mesh for the block, so the sprite
 * layer stays a single draw call. Cells are placed on the documented 64 px grid; the atlas itself
 * arrives in Phase 1, so the block renders empty for now.
 */
export const CELL_PITCH = 64;

const COLS = 12;
const ROWS = 9;

export interface BlockView {
  renderer: THREE.WebGLRenderer;
  drawCalls: () => number;
}

export function createBlock(canvas: HTMLCanvasElement): BlockView {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#14171f");

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(0, 0, 10);

  const geometry = new THREE.PlaneGeometry(CELL_PITCH, CELL_PITCH);
  const material = new THREE.MeshBasicMaterial({ color: "#1d2129" });
  const cells = new THREE.InstancedMesh(geometry, material, COLS * ROWS);

  const matrix = new THREE.Matrix4();
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      // z-sorted by grid row, so a later row draws over an earlier one.
      const x = (col - (COLS - 1) / 2) * CELL_PITCH;
      const y = ((ROWS - 1) / 2 - row) * CELL_PITCH;
      matrix.setPosition(x, y, -row);
      cells.setMatrixAt(row * COLS + col, matrix);
    }
  }
  cells.instanceMatrix.needsUpdate = true;
  scene.add(cells);

  // The frustum is derived from the canvas aspect so cells stay square and the whole block fits at
  // any canvas size, rather than a fixed box that clips the block off-centre.
  function fitCamera(): void {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const halfHeight = Math.max(
      ((ROWS - 1) / 2 + 0.5) * CELL_PITCH,
      (((COLS - 1) / 2 + 0.5) * CELL_PITCH) / aspect,
    );
    const halfWidth = halfHeight * aspect;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
  }

  fitCamera();
  renderer.render(scene, camera);

  const observer = new ResizeObserver(() => {
    fitCamera();
    renderer.render(scene, camera);
  });
  observer.observe(canvas);

  return {
    renderer,
    drawCalls: () => renderer.info.render.calls,
  };
}
