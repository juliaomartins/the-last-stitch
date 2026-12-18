import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { crackle } from '../audio';
import { isTouchDevice } from '../platform';
import { useGame } from '../state/gameStore';
import { letterAt, type Board } from '../state/nightBoard';
import { plateContent } from '../state/nightBoardText';
import { useNightLog, type NightWord } from '../state/nightLog';
import { useDelayedPresence } from '../ui/menu/useDelayedPresence';
import { Arc } from './Arc';
import { boardLayout, seatedScale, type BoardLayout } from './boardLayout';
import { boardView, handTarget } from './handTarget';
import { boardFontsReady, letterMaterial, paintPlate } from './nightBoardArt';

/**
 * The Night Log's letter board: a brass frame that rises out of the control console when the
 * lever is pulled (or when tonight's words are opened from the main menu). The camera frames it
 * and the player's right hand picks the letters: it reaches, grips the block, carries it into the
 * word and lets go. Typed letters are carried the same way.
 */

const reducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** Where the board stands, in the console's own space: above it, facing the room. */
const BOARD_POSITION: [number, number, number] = [0, 1.58, 0.05];
/** The console's top, in the console's space. */
const CONSOLE_TOP = 1.0;
/** How far below its place the board starts, hidden inside the console. */
const RISE = 0.9;
const LEAVE_MS = 700;

const TILE_Z = 0.008;
const SEATED_Z = 0.012;
const HOVER_LIFT = 0.012;

/** A carried letter: the hand reaches it, grips, carries it, lets go. Seconds. */
const REACH = reducedMotion ? 0.06 : 0.16;
const MOVE = reducedMotion ? 0.14 : 0.3;
const RELEASE = 0.12;
/** The fingers close to a pinch on a carried letter, not a fist, so the letter stays in sight. */
const PINCH = 0.6;

const frameBrass = new THREE.MeshStandardMaterial({
  color: '#b08a4a',
  roughness: 0.35,
  metalness: 0.85,
  // A little of its own warmth, so the brass reads in the dark laboratory.
  emissive: '#5a3d14',
  emissiveIntensity: 0.55,
});
const panelWood = new THREE.MeshStandardMaterial({
  color: '#24180f',
  roughness: 0.85,
});
const tileSide = new THREE.MeshStandardMaterial({
  color: '#9c7b42',
  roughness: 0.4,
  metalness: 0.6,
});
const hitMaterial = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
});
/** A type block's depth, as a share of its face. */
const TILE_DEPTH = 0.22;
const tileGeometry = new THREE.BoxGeometry(1, 1, TILE_DEPTH);
const unitPlane = new THREE.PlaneGeometry(1, 1);

type GameState = ReturnType<typeof useGame.getState>;

/** Up at the lever (and under the pause menu there), or opened from the main menu. */
function boardShown(s: GameState): boolean {
  if (s.phase === 'title') return s.menu === 'nightLog';
  return (
    s.phase === 'playing' &&
    s.leverPulled &&
    (s.panel === 'nightLog' || s.panel === 'pause')
  );
}

/** Effects shared by the board's parts: a wrong word shakes and sparks, a right one glows. */
type Fx = { shake: number; flash: number; spark: number; glow: number };

function useFontsReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    void boardFontsReady().then(() => {
      if (live) setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);
  return ready;
}

const damp = THREE.MathUtils.damp;

export function NightBoard3D() {
  const shown = useGame(boardShown);
  const { mounted } = useDelayedPresence(shown, LEAVE_MS);
  return mounted ? <BoardRig leaving={!shown} /> : null;
}

function BoardRig({ leaving }: { leaving: boolean }) {
  const size = useThree((s) => s.size);
  const status = useNightLog((s) => s.status);
  const words = useNightLog((s) => s.words);
  const step = useNightLog((s) => s.step);
  const requestSkip = useNightLog((s) => s.requestSkip);
  const context = useGame((s) => (s.phase === 'title' ? 'menu' : 'lever'));
  const fonts = useFontsReady();

  const index = Math.min(step, 1);
  const word = status === 'ready' ? words[index] : undefined;
  const letters = word?.board.fixed.length ?? 5;
  const tray = word?.trayCount ?? 5;
  const layout = useMemo(
    () => boardLayout({ letters, tray, width: size.width, height: size.height }),
    [letters, tray, size.width, size.height]
  );

  const anchor = useRef<THREE.Group>(null);
  const lift = useRef<THREE.Group>(null);
  const shake = useRef<THREE.Group>(null);
  const presence = useRef(reducedMotion ? 1 : 0);
  const fx = useRef<Fx>({ shake: 0, flash: 0, spark: 0, glow: 0 });
  const normal = useMemo(() => new THREE.Vector3(), []);
  const front = useMemo(() => new THREE.Vector3(), []);

  useEffect(
    () => () => {
      handTarget.active = false;
      handTarget.aiming = false;
      boardView.active = false;
      document.body.style.cursor = '';
    },
    []
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const a = anchor.current;
    const l = lift.current;
    if (!a || !l) return;
    presence.current = reducedMotion
      ? leaving
        ? 0
        : 1
      : damp(presence.current, leaving ? 0 : 1, leaving ? 6 : 4, dt);
    const eased = 1 - (1 - presence.current) ** 3;
    l.position.y = -(1 - eased) * RISE;
    l.visible = presence.current > 0.01;

    // The camera frames the board where it will stand, not where it is rising.
    a.updateWorldMatrix(true, false);
    boardView.target.setFromMatrixPosition(a.matrixWorld);
    normal.set(0, 0, 1).transformDirection(a.matrixWorld);
    boardView.eye.copy(boardView.target).addScaledVector(normal, layout.distance);
    boardView.active = !leaving;
    handTarget.active = !leaving;
    // The front of the letters, which the hands never reach behind.
    front
      .copy(boardView.target)
      .addScaledVector(normal, TILE_Z + (layout.tiles.size * TILE_DEPTH) / 2);
    handTarget.front.setFromNormalAndCoplanarPoint(normal, front);

    const f = fx.current;
    f.shake = Math.max(0, f.shake - dt);
    f.flash = Math.max(0, f.flash - dt * 1.6);
    f.spark = Math.max(0, f.spark - dt);
    f.glow = Math.max(0, f.glow - dt * 0.8);
    if (shake.current)
      shake.current.position.x =
        f.shake > 0 && !reducedMotion
          ? Math.sin(f.shake * 80) * 0.005 * (f.shake / 0.45)
          : 0;
  });

  const postLength = Math.max(0.05, BOARD_POSITION[1] - CONSOLE_TOP - layout.height / 2);

  return (
    <group ref={anchor} position={BOARD_POSITION} name="night-board">
      <group ref={lift}>
        <mesh
          position={[0, -layout.height / 2 - postLength / 2, -0.02]}
          material={frameBrass}
        >
          <cylinderGeometry args={[0.012, 0.016, postLength, 10]} />
        </mesh>
        <group ref={shake}>
          <mesh
            position={[0, 0, -0.012]}
            scale={[layout.width + 0.024, layout.height + 0.024, 0.014]}
            material={frameBrass}
            onClick={(e) => {
              e.stopPropagation();
              requestSkip();
            }}
          >
            <boxGeometry />
          </mesh>
          <mesh
            position={[0, 0, -0.004]}
            scale={[layout.width, layout.height, 1]}
            geometry={unitPlane}
            material={panelWood}
          />
          <Plate layout={layout} context={context} fonts={fonts} />
          <Lamps layout={layout} words={words} />
          {word && fonts && (
            <Word key={index} index={index} word={word} layout={layout} fx={fx} />
          )}
        </group>
      </group>
    </group>
  );
}

function Plate({
  layout,
  context,
  fonts,
}: {
  layout: BoardLayout;
  context: 'lever' | 'menu';
  fonts: boolean;
}) {
  const status = useNightLog((s) => s.status);
  const night = useNightLog((s) => s.night);
  const words = useNightLog((s) => s.words);
  const step = useNightLog((s) => s.step);
  const busy = useNightLog((s) => s.busy);
  const message = useNightLog((s) => s.message);
  const streak = useNightLog((s) => s.streak);
  const perfect = useNightLog((s) => s.perfect);
  const loggedIn = useNightLog((s) => s.loggedIn);
  const nextAt = useNightLog((s) => s.nextAt);
  const requestSkip = useNightLog((s) => s.requestSkip);

  const cssWidth = layout.plate.width * layout.pxPerMeter;
  const cssHeight = layout.plate.height * layout.pxPerMeter;
  const scale = Math.min(2, 1400 / Math.max(1, cssWidth));
  const canvasWidth = Math.max(64, Math.round(cssWidth * scale));
  const canvasHeight = Math.max(32, Math.round(cssHeight * scale));

  const art = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      emissiveMap: texture,
      emissive: '#ffffff',
      emissiveIntensity: 0.6,
      roughness: 0.9,
    });
    return { canvas, texture, material };
  }, [canvasWidth, canvasHeight]);
  useEffect(
    () => () => {
      art.texture.dispose();
      art.material.dispose();
    },
    [art]
  );

  const content = useMemo(
    () =>
      plateContent({
        context,
        status,
        night,
        words,
        step,
        busy,
        message,
        streak,
        perfect,
        loggedIn,
        untilNext: nextAt - Date.now(),
        touch: isTouchDevice,
      }),
    [context, status, night, words, step, busy, message, streak, perfect, loggedIn, nextAt]
  );

  useEffect(() => {
    paintPlate(art.canvas, content, cssWidth);
    art.texture.needsUpdate = true;
  }, [art, content, cssWidth, fonts]);

  return (
    <mesh
      position={[0, layout.plate.y, 0.002]}
      scale={[layout.plate.width, layout.plate.height, 1]}
      geometry={unitPlane}
      material={art.material}
      onClick={(e) => {
        e.stopPropagation();
        requestSkip();
      }}
    />
  );
}

/**
 * Two lamps on the frame, one per word: green when it was known first try, red when not. They sit
 * top left, in word order: the top right is under the pause button and, on phones, the vital signs.
 */
function Lamps({ layout, words }: { layout: BoardLayout; words: NightWord[] }) {
  const materials = useMemo(
    () => [0, 1].map(() => new THREE.MeshBasicMaterial({ toneMapped: false })),
    []
  );
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  const firsts = words.map((w) => w.first ?? 'none').join(',');
  useEffect(() => {
    const outcome = firsts.split(',');
    materials.forEach((m, i) => {
      const first = outcome[i];
      m.color.set(first === 'right' ? '#5dff95' : first === 'wrong' ? '#ff5a45' : '#6b5a3a');
      if (first === 'right' || first === 'wrong') m.color.multiplyScalar(2.2);
    });
  }, [firsts, materials]);
  return (
    <>
      {materials.map((m, i) => (
        <mesh
          key={i}
          position={[-layout.width / 2 + 0.02 + i * 0.02, layout.height / 2 + 0.006, 0.002]}
          rotation={[Math.PI / 2, 0, 0]}
          material={m}
        >
          <cylinderGeometry args={[0.0055, 0.0055, 0.006, 14]} />
        </mesh>
      ))}
    </>
  );
}

type TileState = {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  scale: number;
};

/** The tile under the mouse, and where the pointer is over the letters. */
type Hover = { id: number | null; over: boolean; point: THREE.Vector3 };

type Carry = {
  tileId: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  fromScale: number;
  toScale: number;
  t: number;
  clicked: boolean;
};

function tileTarget(
  board: Board,
  tileId: number,
  layout: BoardLayout,
  seated: number
): { x: number; y: number; z: number; scale: number } {
  const slot = board.slots.indexOf(tileId);
  if (slot >= 0)
    return {
      x: layout.slots.xs[slot] ?? 0,
      y: layout.slots.y,
      z: SEATED_Z,
      scale: seated,
    };
  const spot = layout.tiles.spots[tileId] ?? { x: 0, y: 0 };
  return { x: spot.x, y: spot.y, z: TILE_Z, scale: 1 };
}

function Word({
  index,
  word,
  layout,
  fx,
}: {
  index: number;
  word: NightWord;
  layout: BoardLayout;
  fx: { current: Fx };
}) {
  const pick = useNightLog((s) => s.pick);
  const remove = useNightLog((s) => s.remove);
  const lastMove = useNightLog((s) => s.lastMove);
  const group = useRef<THREE.Group>(null);
  const tiles = useRef(new Map<number, TileState>());
  const carry = useRef<Carry | null>(null);
  const hover = useRef<Hover>({ id: null, over: false, point: new THREE.Vector3() });
  const seenMove = useRef(lastMove?.seq ?? 0);
  const seenMisses = useRef(word.misses);
  const seenDone = useRef(word.done);
  const scratch = useMemo(() => new THREE.Vector3(), []);
  const seated = seatedScale(layout);
  const { board } = word;

  const flashRed = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ff4a32').multiplyScalar(1.6),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  );
  const glowGreen = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#4dff8c').multiplyScalar(1.6),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  );
  useEffect(
    () => () => {
      flashRed.dispose();
      glowGreen.dispose();
      handTarget.aiming = false;
      handTarget.holding = false;
      handTarget.grip = 0.08;
    },
    [flashRed, glowGreen]
  );

  // A wrong word shakes the board and sparks across it; a right one glows.
  useEffect(() => {
    if (word.misses > seenMisses.current) {
      fx.current.shake = 0.45;
      fx.current.flash = 1;
      fx.current.spark = 0.5;
    }
    seenMisses.current = word.misses;
  }, [word.misses, fx]);
  useEffect(() => {
    if (word.done && !seenDone.current) fx.current.glow = 1;
    seenDone.current = word.done;
  }, [word.done, fx]);

  // Each letter the player moves is carried by the hand.
  useEffect(() => {
    if (!lastMove || lastMove.seq === seenMove.current) return;
    seenMove.current = lastMove.seq;
    const previous = carry.current;
    if (previous) {
      const t = tiles.current.get(previous.tileId);
      if (t) {
        t.pos.copy(previous.to);
        t.scale = previous.toScale;
      }
    }
    const tile = tiles.current.get(lastMove.tileId);
    const current = useNightLog.getState().words[index]?.board;
    if (!tile || !current) {
      carry.current = null;
      return;
    }
    const target = tileTarget(current, lastMove.tileId, layout, seated);
    carry.current = {
      tileId: lastMove.tileId,
      from: tile.pos.clone(),
      to: new THREE.Vector3(target.x, target.y, target.z),
      fromScale: tile.scale,
      toScale: target.scale,
      t: 0,
      clicked: false,
    };
  }, [lastMove, index, layout, seated]);

  const register = (tileId: number, mesh: THREE.Mesh | null) => {
    if (!mesh) {
      tiles.current.delete(tileId);
      return;
    }
    const current = useNightLog.getState().words[index]?.board ?? board;
    const target = tileTarget(current, tileId, layout, seated);
    // New letters drop onto the board.
    const pos = new THREE.Vector3(
      target.x,
      target.y + (reducedMotion ? 0 : 0.05),
      target.z + (reducedMotion ? 0 : 0.04)
    );
    const scale = reducedMotion ? target.scale : 0.5;
    mesh.position.copy(pos);
    mesh.scale.setScalar(layout.tiles.size * scale);
    tiles.current.set(tileId, { mesh, pos, scale });
  };

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const g = group.current;
    const current = useNightLog.getState().words[index]?.board;
    if (!g || !current) return;
    const c = carry.current;
    let grip = 0.08;
    let holding = false;
    let aimAt: THREE.Vector3 | null = null;
    let lift = 0;
    const restFace = TILE_Z + (layout.tiles.size * TILE_DEPTH) / 2;

    if (c) {
      c.t += dt;
      const tile = tiles.current.get(c.tileId);
      if (!tile) {
        carry.current = null;
      } else {
        if (c.t <= REACH) {
          grip = 0.08 + (c.t / REACH) * (PINCH - 0.08);
        } else if (c.t <= REACH + MOVE) {
          const u = (c.t - REACH) / MOVE;
          const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
          tile.pos.lerpVectors(c.from, c.to, e);
          if (!reducedMotion) tile.pos.z += Math.sin(Math.PI * u) * 0.035;
          tile.scale = c.fromScale + (c.toScale - c.fromScale) * e;
          grip = PINCH;
          holding = true;
        } else {
          tile.pos.copy(c.to);
          tile.scale = c.toScale;
          if (!c.clicked) {
            c.clicked = true;
            crackle(0.12, 0.15);
          }
          grip = Math.max(0.08, PINCH * (1 - (c.t - REACH - MOVE) / RELEASE));
          if (c.t > REACH + MOVE + RELEASE) carry.current = null;
        }
        // The hand holds the carried letter by the lower edge of its face, on the player's side,
        // so the letter itself stays in view.
        aimAt = scratch.copy(tile.pos);
        aimAt.y -= layout.tiles.size * tile.scale * 0.32;
        aimAt.z += (layout.tiles.size * tile.scale * TILE_DEPTH) / 2;
        lift = Math.max(0, aimAt.z - restFace);
        g.localToWorld(aimAt);
      }
    }

    const h = hover.current;
    for (const [id, t] of tiles.current) {
      if (!(c && c.tileId === id && carry.current)) {
        const target = tileTarget(current, id, layout, seated);
        const lifted = h.id === id && !isTouchDevice && current.slots.indexOf(id) < 0;
        const rate = reducedMotion ? 60 : 14;
        t.pos.x = damp(t.pos.x, target.x, rate, dt);
        t.pos.y = damp(t.pos.y, target.y + (lifted ? 0.004 : 0), rate, dt);
        t.pos.z = damp(t.pos.z, target.z + (lifted ? HOVER_LIFT : 0), rate, dt);
        t.scale = damp(t.scale, target.scale, rate, dt);
      }
      t.mesh.position.copy(t.pos);
      t.mesh.scale.set(
        layout.tiles.size * t.scale,
        layout.tiles.size * t.scale,
        layout.tiles.size * t.scale
      );
    }

    // The hand follows the pointer over the letters (mouse only), and otherwise waits low.
    if (aimAt) {
      handTarget.aiming = true;
      handTarget.point.copy(aimAt);
    } else if (h.over && !isTouchDevice) {
      // Under the pointer, on the face of the letter there (it lifts toward the player), or else
      // level with the letters' faces.
      const under = h.id !== null ? tiles.current.get(h.id) : undefined;
      const face = under
        ? under.pos.z + (layout.tiles.size * under.scale * TILE_DEPTH) / 2
        : restFace;
      lift = Math.max(0, face - restFace);
      g.worldToLocal(scratch.copy(h.point)).setZ(face);
      handTarget.aiming = true;
      handTarget.point.copy(g.localToWorld(scratch));
      grip = 0.18;
    } else {
      handTarget.aiming = false;
    }
    handTarget.grip = grip;
    handTarget.holding = holding;
    handTarget.lift = handTarget.aiming ? lift : 0;

    flashRed.opacity = fx.current.flash * 0.55;
    glowGreen.opacity = fx.current.glow * 0.45;
  });

  const rowWidth = layout.slots.xs.length * layout.slots.pitch + 0.012;
  const arc = useMemo(() => {
    const from: THREE.Vector3Tuple = [-rowWidth / 2, layout.slots.y, 0.02];
    const to: THREE.Vector3Tuple = [rowWidth / 2, layout.slots.y, 0.02];
    return { from, to };
  }, [rowWidth, layout.slots.y]);

  const setCursor = (pointer: boolean) => {
    document.body.style.cursor = pointer ? 'pointer' : '';
  };
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    hover.current.over = true;
    hover.current.point.copy(e.point);
  };

  // The area the hand works over: the word and the tray, not the plate's text.
  const workTop = layout.slots.y + layout.slots.hitHeight / 2;
  const workBottom = -layout.height / 2;

  return (
    <group ref={group}>
      <mesh
        position={[0, (workTop + workBottom) / 2, 0.001]}
        scale={[layout.width, workTop - workBottom, 1]}
        geometry={unitPlane}
        material={hitMaterial}
        onPointerMove={onMove}
        onPointerOut={() => {
          hover.current.over = false;
        }}
        onClick={() => useNightLog.getState().requestSkip()}
      />
      <mesh
        position={[0, layout.slots.y, 0.0015]}
        scale={[rowWidth, layout.slots.height + 0.014, 1]}
        geometry={unitPlane}
        material={flashRed}
      />
      <mesh
        position={[0, layout.slots.y, 0.0016]}
        scale={[rowWidth, layout.slots.height + 0.014, 1]}
        geometry={unitPlane}
        material={glowGreen}
      />
      {board.fixed.map((fixed, i) => {
        const x = layout.slots.xs[i] ?? 0;
        const letter = letterAt(board, i);
        const style = word.done ? 'solved' : fixed !== null ? 'fixed' : 'empty';
        const placed = board.slots[i] ?? null;
        return (
          <group key={i} position={[x, layout.slots.y, 0]} name={`night-slot-${i}`}>
            <mesh
              position={[0, 0, 0.003]}
              scale={[layout.slots.width, layout.slots.height, 1]}
              geometry={unitPlane}
              material={letterMaterial(style === 'empty' ? null : letter, style)}
            />
            {placed !== null && !word.done && (
              <mesh
                position={[0, 0, 0.004]}
                scale={[layout.slots.pitch, layout.slots.hitHeight, 1]}
                geometry={unitPlane}
                material={hitMaterial}
                onPointerMove={onMove}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setCursor(true);
                }}
                onPointerOut={() => setCursor(false)}
                onClick={(e) => {
                  e.stopPropagation();
                  remove(i);
                }}
              />
            )}
          </group>
        );
      })}
      {!word.done &&
        board.tray.map((tile) => (
          <TileMesh
            key={tile.id}
            tileId={tile.id}
            letter={tile.letter}
            register={register}
            onMove={onMove}
            onHover={(over) => {
              hover.current.id = over ? tile.id : null;
              setCursor(over);
            }}
            onPick={() => {
              const now = useNightLog.getState().words[index]?.board;
              const slot = now ? now.slots.indexOf(tile.id) : -1;
              if (slot >= 0) remove(slot);
              else pick(tile.id);
            }}
          />
        ))}
      {!reducedMotion && (
        <Arc
          from={arc.from}
          to={arc.to}
          segments={18}
          jitter={0.018}
          color="#ff9a7a"
          intensity={5}
          rate={26}
          activity={() => (fx.current.spark > 0 ? 0.9 : 0)}
        />
      )}
    </group>
  );
}

function TileMesh({
  tileId,
  letter,
  register,
  onMove,
  onHover,
  onPick,
}: {
  tileId: number;
  letter: string;
  register: (tileId: number, mesh: THREE.Mesh | null) => void;
  onMove: (e: ThreeEvent<PointerEvent>) => void;
  onHover: (over: boolean) => void;
  onPick: () => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const materials = useMemo(
    () => [tileSide, tileSide, tileSide, tileSide, letterMaterial(letter, 'tile'), tileSide],
    [letter]
  );
  // Registered before the first frame, so it starts where it drops in from.
  const registerRef = useRef(register);
  registerRef.current = register;
  useLayoutEffect(() => {
    const mesh = ref.current;
    registerRef.current(tileId, mesh);
    return () => registerRef.current(tileId, null);
  }, [tileId]);
  return (
    <mesh
      ref={ref}
      name={`night-tile-${tileId}`}
      userData={{ letter }}
      geometry={tileGeometry}
      material={materials}
      onPointerMove={onMove}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(true);
      }}
      onPointerOut={() => onHover(false)}
      onClick={(e) => {
        e.stopPropagation();
        onPick();
      }}
    />
  );
}
