import { BlurPass } from '@react-three/drei/materials/BlurPass';
import { MeshReflectorMaterial } from '@react-three/drei/materials/MeshReflectorMaterial';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ROOM } from './layout';
import { flagstoneFloor, repeatedSet } from './textures';

const RESOLUTION = 512;
const BLUR: [number, number] = [400, 120];
const DEPTH = {
  minDepthThreshold: 0.4,
  maxDepthThreshold: 1.4,
  depthScale: 0.8,
  depthToBlurRatioBias: 0.25,
};

interface Props {
  /** Render the mirror image every N frames. 0 disables the mirror pass and uses a plain wet-stone material. */
  interval: number;
}

/**
 * The wet stone floor. Based on drei's MeshReflectorMaterial component, with one addition:
 * the mirror image (a second render of the scene) can be refreshed every Nth frame or switched off,
 * because that pass is the single most expensive thing the game draws.
 */
export function WetFloor({ interval }: Props) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const meshRef = useRef<THREE.Mesh>(null);
  const frame = useRef(0);
  const width = ROOM.maxX - ROOM.minX;
  const depth = ROOM.maxZ - ROOM.minZ;
  const maps = useMemo(
    () => repeatedSet(flagstoneFloor(), width / 4, depth / 4),
    [width, depth]
  );
  const mirrored = interval > 0;

  const mirror = useMemo(() => {
    if (!mirrored) return null;
    const parameters = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      type: THREE.HalfFloatType,
    };
    const fbo1 = new THREE.WebGLRenderTarget(
      RESOLUTION,
      RESOLUTION,
      parameters
    );
    fbo1.depthBuffer = true;
    fbo1.depthTexture = new THREE.DepthTexture(RESOLUTION, RESOLUTION);
    fbo1.depthTexture.format = THREE.DepthFormat;
    fbo1.depthTexture.type = THREE.UnsignedShortType;
    const fbo2 = new THREE.WebGLRenderTarget(
      RESOLUTION,
      RESOLUTION,
      parameters
    );
    const blurpass = new BlurPass({
      gl,
      resolution: RESOLUTION,
      width: BLUR[0],
      height: BLUR[1],
      ...DEPTH,
    });
    const textureMatrix = new THREE.Matrix4();
    const material = new MeshReflectorMaterial();
    // The class reads its own fields inside setters, so values must be applied after construction.
    material.setValues({
      map: maps.map,
      bumpMap: maps.bumpMap,
      bumpScale: 1.5,
      roughnessMap: maps.roughnessMap,
      roughness: 0.9,
      metalness: 0.35,
      color: '#8f8780',
    });
    Object.assign(material, {
      mirror: 0.6,
      mixBlur: 0.9,
      mixStrength: 3.2,
      mixContrast: 1.15,
      hasBlur: true,
      textureMatrix,
      tDiffuse: fbo1.texture,
      tDepth: fbo1.depthTexture,
      tDiffuseBlur: fbo2.texture,
      ...DEPTH,
    });
    material.defines = { ...material.defines, USE_BLUR: '', USE_DEPTH: '' };
    return {
      fbo1,
      fbo2,
      blurpass,
      textureMatrix,
      material,
      virtualCamera: new THREE.PerspectiveCamera(),
    };
  }, [gl, maps, mirrored]);

  const plain = useMemo(
    () =>
      mirrored
        ? null
        : new THREE.MeshStandardMaterial({
            map: maps.map,
            bumpMap: maps.bumpMap,
            bumpScale: 1.5,
            roughnessMap: maps.roughnessMap,
            roughness: 0.55,
            metalness: 0.45,
            color: '#8f8780',
          }),
    [maps, mirrored]
  );

  useEffect(
    () => () => {
      mirror?.fbo1.dispose();
      mirror?.fbo2.dispose();
      mirror?.blurpass.renderTargetA.dispose();
      mirror?.blurpass.renderTargetB.dispose();
      mirror?.material.dispose();
      plain?.dispose();
    },
    [mirror, plain]
  );

  const tmp = useMemo(
    () => ({
      plane: new THREE.Plane(),
      normal: new THREE.Vector3(),
      floorPos: new THREE.Vector3(),
      cameraPos: new THREE.Vector3(),
      rotation: new THREE.Matrix4(),
      lookAt: new THREE.Vector3(),
      clip: new THREE.Vector4(),
      view: new THREE.Vector3(),
      target: new THREE.Vector3(),
      q: new THREE.Vector4(),
    }),
    []
  );

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mirror || !mesh) return;
    if (frame.current++ % interval !== 0) return;
    const { virtualCamera, textureMatrix } = mirror;
    const t = tmp;

    t.floorPos.setFromMatrixPosition(mesh.matrixWorld);
    t.cameraPos.setFromMatrixPosition(camera.matrixWorld);
    t.rotation.extractRotation(mesh.matrixWorld);
    t.normal.set(0, 0, 1).applyMatrix4(t.rotation);
    t.view.subVectors(t.floorPos, t.cameraPos);
    if (t.view.dot(t.normal) > 0) return;
    t.view.reflect(t.normal).negate().add(t.floorPos);
    t.rotation.extractRotation(camera.matrixWorld);
    t.lookAt.set(0, 0, -1).applyMatrix4(t.rotation).add(t.cameraPos);
    t.target
      .subVectors(t.floorPos, t.lookAt)
      .reflect(t.normal)
      .negate()
      .add(t.floorPos);
    virtualCamera.position.copy(t.view);
    virtualCamera.up.set(0, 1, 0).applyMatrix4(t.rotation).reflect(t.normal);
    virtualCamera.lookAt(t.target);
    if (camera instanceof THREE.PerspectiveCamera)
      virtualCamera.far = camera.far;
    virtualCamera.updateMatrixWorld();
    virtualCamera.projectionMatrix.copy(camera.projectionMatrix);

    textureMatrix.set(
      0.5,
      0,
      0,
      0.5,
      0,
      0.5,
      0,
      0.5,
      0,
      0,
      0.5,
      0.5,
      0,
      0,
      0,
      1
    );
    textureMatrix
      .multiply(virtualCamera.projectionMatrix)
      .multiply(virtualCamera.matrixWorldInverse)
      .multiply(mesh.matrixWorld);

    t.plane
      .setFromNormalAndCoplanarPoint(t.normal, t.floorPos)
      .applyMatrix4(virtualCamera.matrixWorldInverse);
    t.clip.set(
      t.plane.normal.x,
      t.plane.normal.y,
      t.plane.normal.z,
      t.plane.constant
    );
    const e = virtualCamera.projectionMatrix.elements;
    t.q.set(
      (Math.sign(t.clip.x) + e[8]) / e[0],
      (Math.sign(t.clip.y) + e[9]) / e[5],
      -1,
      (1 + e[10]) / e[14]
    );
    t.clip.multiplyScalar(2 / t.clip.dot(t.q));
    e[2] = t.clip.x;
    e[6] = t.clip.y;
    e[10] = t.clip.z + 1;
    e[14] = t.clip.w;

    const shadowAuto = gl.shadowMap.autoUpdate;
    const shadowDue = gl.shadowMap.needsUpdate;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = false;
    mesh.visible = false;
    gl.setRenderTarget(mirror.fbo1);
    gl.state.buffers.depth.setMask(true);
    if (!gl.autoClear) gl.clear();
    gl.render(scene, virtualCamera);
    mirror.blurpass.render(gl, mirror.fbo1, mirror.fbo2);
    mesh.visible = true;
    gl.setRenderTarget(null);
    gl.shadowMap.autoUpdate = shadowAuto;
    gl.shadowMap.needsUpdate = shadowDue;
  });

  const floorMaterial = mirror?.material ?? plain;
  return (
    <mesh
      ref={meshRef}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, (ROOM.minZ + ROOM.maxZ) / 2]}
      receiveShadow
      {...(floorMaterial ? { material: floorMaterial } : {})}
    >
      <planeGeometry args={[width, depth]} />
    </mesh>
  );
}
