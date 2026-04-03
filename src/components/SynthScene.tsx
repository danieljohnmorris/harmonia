import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import * as THREE from "three";
import {
  getChromaticInfo,
  buildChordVoicing,
  EXTENSIONS,
} from "../engine/harmony";
import type {
  ChordExtension,
  ChordVoicing,
  ChromaticNoteInfo,
} from "../engine/harmony";
import type { SynthLayer } from "../engine/audio";

// ─── Colors ───
const WALNUT = new THREE.Color("#5a3825");
const WALNUT_DARK = new THREE.Color("#3d2518");
const PANEL_BLUE = new THREE.Color("#6b8a8e");
const PANEL_DARK = new THREE.Color("#4a6468");
const LED_ON_COLOR = new THREE.Color("#40f080");
const LED_OFF_COLOR = new THREE.Color("#1a2e1e");

const QUALITY_HEX: Record<string, string> = {
  major: "#b8f0c8",
  minor: "#a0c4e8",
  diminished: "#e8a0a0",
  dominant: "#f0d888",
  augmented: "#d0a8f0",
};

const LAYER_NAMES: SynthLayer[] = ["chord", "bass", "arp", "synth"];

interface SynthSceneProps {
  scaleRoot: string;
  mode: string;
  activeChord: ChordVoicing | null;
  activeExtension: ChordExtension | null;
  onChordDown: (chord: ChordVoicing, extension: ChordExtension) => void;
  onChordUp: () => void;
  layerStates: Record<SynthLayer, boolean>;
  onToggleLayer: (layer: SynthLayer) => void;
  bpm: number;
  pulse: boolean;
  onTap: () => void;
  onNudge: (delta: number) => void;
  started: boolean;
  onStart: () => void;
  arpMode: string;
}

const ARP_MODE_COLORS: Record<string, string> = {
  off: "#1a2e1e",
  up: "#40f080",
  down: "#40a0f0",
  updown: "#f0d040",
  random: "#f06040",
};

// ─── Canvas texture helper ───
function createTextTexture(
  text: string,
  opts: {
    width?: number;
    height?: number;
    fontSize?: number;
    color?: string;
    bg?: string;
    fontWeight?: string;
    align?: CanvasTextAlign;
  } = {}
): THREE.CanvasTexture {
  const {
    width = 128,
    height = 48,
    fontSize = 20,
    color = "#e8e6e1",
    bg = "transparent",
    fontWeight = "bold",
    align = "center",
  } = opts;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  if (bg !== "transparent") {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  ctx.fillStyle = color;
  ctx.font = `${fontWeight} ${fontSize}px 'Space Mono', 'Courier New', monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  const x = align === "center" ? width / 2 : align === "right" ? width - 4 : 4;
  ctx.fillText(text, x, height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

// ─── Text plane (texture on a plane mesh) ───
function TextPlane({
  position,
  rotation,
  text,
  width,
  height,
  fontSize,
  color,
  bg,
  texW,
  texH,
  align,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  text: string;
  width: number;
  height: number;
  fontSize?: number;
  color?: string;
  bg?: string;
  texW?: number;
  texH?: number;
  align?: CanvasTextAlign;
}) {
  const texture = useMemo(
    () =>
      createTextTexture(text, {
        width: texW ?? 128,
        height: texH ?? 48,
        fontSize: fontSize ?? 20,
        color: color ?? "#e8e6e1",
        bg: bg ?? "transparent",
        align,
      }),
    [text, fontSize, color, bg, texW, texH, align]
  );

  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

// ─── Display screen with dynamic text ───
function DisplayScreen({
  position,
  scaleRoot,
  mode,
  activeChord,
  activeExtension,
  bpm,
}: {
  position: [number, number, number];
  scaleRoot: string;
  mode: string;
  activeChord: ChordVoicing | null;
  activeExtension: ChordExtension | null;
  bpm: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textureRef = useRef<THREE.CanvasTexture | null>(null);

  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    canvasRef.current = canvas;
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    textureRef.current = tex;
    return tex;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const tex = textureRef.current;
    if (!canvas || !tex) return;

    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#051208";
    ctx.fillRect(0, 0, 512, 128);

    // Key + mode (top left)
    ctx.font = "bold 28px 'Courier New', monospace";
    ctx.fillStyle = "#40f080";
    ctx.textAlign = "left";
    ctx.fillText(`${scaleRoot} ${mode}`, 16, 38);

    // BPM (top right)
    ctx.font = "bold 28px 'Courier New', monospace";
    ctx.textAlign = "right";
    ctx.fillText(`${bpm} BPM`, 496, 38);

    // Active chord info (bottom, large)
    if (activeChord) {
      ctx.font = "bold 36px 'Courier New', monospace";
      ctx.fillStyle = "#b8f0c8";
      ctx.textAlign = "center";
      ctx.fillText(
        `${activeChord.romanNumeral}  ${activeChord.name}  ${activeExtension ?? ""}`,
        256,
        95
      );
    } else {
      ctx.font = "24px 'Courier New', monospace";
      ctx.fillStyle = "#0f2a18";
      ctx.textAlign = "center";
      ctx.fillText("click a key to play", 256, 95);
    }

    tex.needsUpdate = true;
  }, [scaleRoot, mode, activeChord, activeExtension, bpm]);

  return (
    <group position={position}>
      {/* Bezel */}
      <mesh>
        <boxGeometry args={[0.5, 0.04, 0.12]} />
        <meshStandardMaterial color="#111" roughness={0.8} />
      </mesh>
      {/* Screen */}
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.46, 0.09]} />
        <meshBasicMaterial map={texture} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ─── Key button ───
function KeyBtn({
  pos,
  width,
  isBlack,
  isDiatonic,
  isActive,
  onDown,
  onUp,
}: {
  pos: [number, number, number];
  width: number;
  isBlack: boolean;
  isDiatonic: boolean;
  isActive: boolean;
  onDown: () => void;
  onUp: () => void;
}) {
  const [hov, setHov] = useState(false);
  const [pressed, setPressed] = useState(false);

  const LIT = "#b8f0c8";
  const baseColor = hov
    ? isBlack ? "#333338" : "#d0ccc4"
    : isBlack ? "#1a1a1e" : "#e8e4dc";

  const active = isActive || pressed;

  return (
    <mesh
      position={[pos[0], pos[1] + (active ? -0.01 : 0), pos[2]]}
      onPointerDown={(e) => {
        e.stopPropagation();
        setPressed(true);
        onDown();
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        setPressed(false);
        onUp();
      }}
      onPointerLeave={() => {
        setHov(false);
        setPressed(false);
        onUp();
      }}
      onPointerEnter={() => setHov(true)}
    >
      <boxGeometry args={[width, 0.02, 0.055]} />
      <meshStandardMaterial
        color={active ? LIT : baseColor}
        roughness={0.3}
        metalness={0}
        transparent={!isDiatonic && !active}
        opacity={active ? 1 : isDiatonic ? 1 : 0.6}
        emissive={active ? LIT : "#000000"}
        emissiveIntensity={active ? 2 : 0}
      />
    </mesh>
  );
}

// ─── Tap tempo button with press animation ───
function TapBtn({
  position,
  onTap,
}: {
  position: [number, number, number];
  onTap: () => void;
}) {
  const [pressed, setPressed] = useState(false);

  return (
    <mesh
      position={[position[0], position[1] + (pressed ? -0.008 : 0), position[2]]}
      onPointerDown={(e) => {
        e.stopPropagation();
        setPressed(true);
        onTap();
      }}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
    >
      <cylinderGeometry args={[0.03, 0.03, 0.02, 24]} />
      <meshStandardMaterial color={pressed ? "#aa2222" : "#cc3333"} roughness={0.3} />
    </mesh>
  );
}

// ─── Layer toggle button ───
function LayerBtn({
  position,
  labelPosition,
  isOn,
  labelTexture,
  onToggle,
  litColor,
}: {
  position: [number, number, number];
  labelPosition: [number, number, number];
  isOn: boolean;
  labelTexture: THREE.CanvasTexture;
  onToggle: () => void;
  litColor?: string;
}) {
  const [pressed, setPressed] = useState(false);

  const onColor = litColor ?? "#40f080";
  const onColorObj = new THREE.Color(onColor);

  return (
    <group>
      <mesh
        position={[position[0], position[1] + (pressed ? -0.006 : 0), position[2]]}
        onPointerDown={(e) => {
          e.stopPropagation();
          setPressed(true);
          onToggle();
        }}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
      >
        <cylinderGeometry args={[0.02, 0.02, 0.015, 20]} />
        <meshStandardMaterial
          color={isOn ? onColor : "#1a2e1e"}
          emissive={isOn ? onColorObj : LED_OFF_COLOR}
          emissiveIntensity={isOn ? 1.5 : 0.05}
          roughness={0.4}
        />
      </mesh>
      <mesh
        position={labelPosition}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[0.06, 0.02]} />
        <meshBasicMaterial map={labelTexture} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

// ─── Synth body ───
function SynthBody(props: Omit<SynthSceneProps, "started" | "onStart"> & { onFirstClick?: () => void }) {
  const chromatic = useMemo(
    () => getChromaticInfo(props.scaleRoot, props.mode),
    [props.scaleRoot, props.mode]
  );

  const handleDown = useCallback(
    (info: ChromaticNoteInfo, ext: ChordExtension) => {
      const quality = info.quality ?? "major";
      const degree = info.degree ?? 0;
      const romanNumeral = info.romanNumeral ?? info.note;
      const voicing = buildChordVoicing(info.note, quality, ext, degree, romanNumeral);
      props.onChordDown(voicing, ext);
    },
    [props.onChordDown]
  );

  // Pre-generate note label textures
  const noteLabelTextures = useMemo(() => {
    return chromatic.map((info) => {
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, 64, 64);

      // Note name
      ctx.font = "bold 22px 'Courier New', monospace";
      ctx.fillStyle = info.isDiatonic ? "#e8e6e1" : "#3a3840";
      ctx.textAlign = "center";
      ctx.fillText(info.note, 32, 22);

      // Roman numeral
      if (info.romanNumeral) {
        ctx.font = "bold 16px 'Courier New', monospace";
        ctx.fillStyle = QUALITY_HEX[info.quality ?? "major"];
        ctx.fillText(info.romanNumeral, 32, 48);
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.minFilter = THREE.LinearFilter;
      return tex;
    });
  }, [chromatic]);

  // Extension label textures
  const extLabelTextures = useMemo(() => {
    return EXTENSIONS.map((ext) => {
      return createTextTexture(ext, {
        width: 96,
        height: 32,
        fontSize: 16,
        color: "#c8c8c8",
        align: "right",
      });
    });
  }, []);

  // Layer label textures
  const layerLabelTextures = useMemo(() => {
    return LAYER_NAMES.map((layer) => {
      return createTextTexture(layer.toUpperCase(), {
        width: 80,
        height: 24,
        fontSize: 14,
        color: "#c8c8c8",
      });
    });
  }, []);

  return (
    <group>
      {/* ── Walnut base ── */}
      <mesh position={[0, 0, 0]} onPointerDown={() => props.onFirstClick?.()}>
        <boxGeometry args={[1.5, 0.1, 0.95]} />
        <meshStandardMaterial color={WALNUT} roughness={0.7} />
      </mesh>

      {/* ── Angled top panel ── */}
      <group position={[0, 0.05, 0.0]} rotation={[0.2, 0, 0]}>
        {/* Blue panel - fits inside the walnut base */}
        <mesh position={[0, 0.045, 0]} onPointerDown={() => props.onFirstClick?.()}>
          <boxGeometry args={[1.38, 0.05, 0.8]} />
          <meshStandardMaterial color={PANEL_BLUE} roughness={0.4} metalness={0.15} />
        </mesh>

        {/* Top plate */}
        <mesh position={[0, 0.071, 0]} onPointerDown={() => props.onFirstClick?.()}>
          <boxGeometry args={[1.36, 0.003, 0.78]} />
          <meshStandardMaterial color={PANEL_DARK} roughness={0.35} metalness={0.3} />
        </mesh>

        {/* ── Extension row labels (left side, on surface) ── */}
        {EXTENSIONS.map((ext, rowIdx) => {
          const z = -0.3 + rowIdx * 0.065;
          return (
            <mesh
              key={ext}
              position={[0.62, 0.074, z]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[0.08, 0.03]} />
              <meshBasicMaterial
                map={extLabelTextures[rowIdx]}
                transparent
                depthWrite={false}
              />
            </mesh>
          );
        })}

        {/* ── Note labels (on surface above keys) ── */}
        {chromatic.map((info, colIdx) => {
          const x = -0.5 + colIdx * 0.09;
          return (
            <mesh
              key={info.note}
              position={[x, 0.074, -0.37]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[0.06, 0.06]} />
              <meshBasicMaterial
                map={noteLabelTextures[colIdx]}
                transparent
                depthWrite={false}
              />
            </mesh>
          );
        })}

        {/* ── Chord grid keys ── */}
        {chromatic.map((info, colIdx) => {
          const isBlack = info.isBlackKey;
          const keyW = isBlack ? 0.065 : 0.085;
          const x = -0.5 + colIdx * 0.09;

          return EXTENSIONS.map((ext, rowIdx) => {
            const z = -0.3 + rowIdx * 0.065;
            const isActive =
              props.activeChord?.root === info.note &&
              props.activeExtension === ext;

            return (
              <KeyBtn
                key={`${info.note}-${ext}`}
                pos={[x, 0.08, z]}
                width={keyW}
                isBlack={isBlack}
                isDiatonic={info.isDiatonic}
                isActive={isActive}

                onDown={() => handleDown(info, ext)}
                onUp={props.onChordUp}
              />
            );
          });
        })}

        {/* ── Display screen ── */}
        <DisplayScreen
          position={[0, 0.075, 0.28]}
          scaleRoot={props.scaleRoot}
          mode={props.mode}
          activeChord={props.activeChord}
          activeExtension={props.activeExtension}
          bpm={props.bpm}
        />

        {/* ── Layer toggle buttons ── */}
        {LAYER_NAMES.map((layer, i) => (
          <LayerBtn
            key={layer}
            position={[-0.38 - i * 0.07, 0.08, 0.28]}
            labelPosition={[-0.38 - i * 0.07, 0.074, 0.235]}
            isOn={props.layerStates[layer]}
            labelTexture={layerLabelTextures[i]}
            onToggle={() => props.onToggleLayer(layer)}
            litColor={layer === "arp" ? ARP_MODE_COLORS[props.arpMode] : undefined}
          />
        ))}

        {/* ── Tap tempo button ── */}
        <TapBtn
          position={[0.42, 0.09, 0.28]}
          onTap={props.onTap}
        />

        {/* Pulse LED */}
        <mesh position={[0.35, 0.09, 0.28]}>
          <sphereGeometry args={[0.008, 12, 12]} />
          <meshStandardMaterial
            color={props.pulse ? LED_ON_COLOR : LED_OFF_COLOR}
            emissive={props.pulse ? LED_ON_COLOR : LED_OFF_COLOR}
            emissiveIntensity={props.pulse ? 3 : 0.1}
          />
        </mesh>

        {/* TAP label */}
        <TextPlane
          position={[0.42, 0.074, 0.235]}
          rotation={[-Math.PI / 2, 0, 0]}
          text="TAP"
          width={0.05}
          height={0.02}
          fontSize={14}
          color="#b8c4c4"
          texW={64}
          texH={24}
        />
      </group>

      {/* ── Back support wedges (props under angled panel) ── */}
      <mesh position={[-0.5, 0.02, -0.3]}>
        <boxGeometry args={[0.04, 0.12, 0.04]} />
        <meshStandardMaterial color={WALNUT_DARK} roughness={0.7} />
      </mesh>
      <mesh position={[0.5, 0.02, -0.3]}>
        <boxGeometry args={[0.04, 0.12, 0.04]} />
        <meshStandardMaterial color={WALNUT_DARK} roughness={0.7} />
      </mesh>

      {/* ── Legs (connected to bottom of base) ── */}
      {(
        [
          [-0.62, -0.2, -0.38, 0.04],
          [0.62, -0.2, -0.38, -0.04],
          [-0.62, -0.2, 0.38, 0.04],
          [0.62, -0.2, 0.38, -0.04],
        ] as [number, number, number, number][]
      ).map(([x, y, z, rot], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, 0, rot]}>
          <cylinderGeometry args={[0.018, 0.01, 0.3, 8]} />
          <meshStandardMaterial color={WALNUT_DARK} roughness={0.6} />
        </mesh>
      ))}

      {/* ── HARMONIA brand ── */}
      <TextPlane
        position={[0, 0.051, -0.44]}
        rotation={[-Math.PI / 2, 0, 0]}
        text="HARMONIA"
        width={0.2}
        height={0.03}
        fontSize={18}
        color="#3a2818"
        texW={192}
        texH={32}
      />
    </group>
  );
}

// ─── Camera animator ───
const FAR_POS = new THREE.Vector3(1.0, 1.2, 2.2);
const PLAY_POS = new THREE.Vector3(0, 1.6, 0.7);
const LOOK_TARGET = new THREE.Vector3(0, 0.05, 0);

function CameraAnimator({
  targetPos,
  onArrived,
}: {
  targetPos: THREE.Vector3;
  onArrived: () => void;
}) {
  const { camera } = useThree();
  const arrived = useRef(false);
  const lastTarget = useRef(targetPos);

  // Reset arrived when target changes
  if (!lastTarget.current.equals(targetPos)) {
    arrived.current = false;
    lastTarget.current = targetPos;
  }

  useFrame(() => {
    if (arrived.current) return;

    camera.position.lerp(targetPos, 0.07);
    camera.lookAt(LOOK_TARGET);

    if (camera.position.distanceTo(targetPos) < 0.02) {
      camera.position.copy(targetPos);
      arrived.current = true;
      onArrived();
    }
  });

  return null;
}

export function SynthScene(props: SynthSceneProps) {
  const [cameraTarget, setCameraTarget] = useState<THREE.Vector3 | null>(null);
  const [orbitEnabled, setOrbitEnabled] = useState(false);

  const handleSynthClick = () => {
    if (!cameraTarget) {
      setCameraTarget(PLAY_POS);
      setOrbitEnabled(false);
      setCurrentView("play");
      props.onStart();
    }
  };

  const [currentView, setCurrentView] = useState<"far" | "play" | null>(null);

  const currentViewRef = useRef(currentView);
  currentViewRef.current = currentView;

  const handleArrived = useCallback(() => {
    if (currentViewRef.current === "far") {
      setOrbitEnabled(true);
    }
  }, []);

  const goToPlay = () => {
    setCameraTarget(PLAY_POS);
    setOrbitEnabled(false);
    setCurrentView("play");
  };

  const goToFar = () => {
    setCameraTarget(FAR_POS);
    setOrbitEnabled(false);
    setCurrentView("far");
  };

  return (
    <div style={{ width: "100%", height: "100vh" }}>
      <Canvas
        camera={{ position: [1.0, 1.2, 2.2], fov: 35 }}
        gl={{ antialias: true }}
        onPointerMissed={() => props.onChordUp()}
      >
        <color attach="background" args={["#1a1a1e"]} />
        <ambientLight intensity={0.8} />
        <directionalLight position={[3, 5, 2]} intensity={1.5} />
        <directionalLight position={[-2, 3, -1]} intensity={0.5} color="#b8d0f0" />
        <pointLight position={[0, 2, -1]} intensity={0.6} color="#f0e8d0" />
        <pointLight position={[-2, 2, 1]} intensity={0.3} color="#e8d8c0" />
        <pointLight position={[2, 2, 1]} intensity={0.3} color="#e8d8c0" />

        {cameraTarget && (
          <CameraAnimator targetPos={cameraTarget} onArrived={handleArrived} />
        )}
        <SynthBody {...props} onFirstClick={handleSynthClick} />

        {/* ── Room ── */}
        {/* Floor */}
        <mesh position={[0, -0.4, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8, 8]} />
          <meshStandardMaterial color="#3d3530" roughness={0.85} />
        </mesh>
        {/* Back wall */}
        <mesh position={[0, 1.6, 3]} receiveShadow>
          <planeGeometry args={[8, 4]} />
          <meshStandardMaterial color="#383338" roughness={0.9} />
        </mesh>
        {/* Left wall */}
        <mesh position={[-4, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[8, 4]} />
          <meshStandardMaterial color="#353035" roughness={0.9} />
        </mesh>
        {/* Right wall */}
        <mesh position={[4, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[8, 4]} />
          <meshStandardMaterial color="#353035" roughness={0.9} />
        </mesh>

        {orbitEnabled && (
          <OrbitControls
            enablePan={false}
            minDistance={0.8}
            maxDistance={3}
            minPolarAngle={0.2}
            maxPolarAngle={1.5}
            target={[0, 0.05, 0]}
          />
        )}
      </Canvas>

      <div className="hud">
        <div className="hud__views">
          <button className="hud__view-btn" onClick={goToPlay}>PLAY</button>
          <button className="hud__view-btn" onClick={goToFar}>FAR</button>
        </div>
        <div className="hud__hint">change view</div>
      </div>
    </div>
  );
}
