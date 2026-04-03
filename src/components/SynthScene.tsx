import { Canvas } from "@react-three/fiber";
import {
  OrbitControls,
  Environment,
  ContactShadows,
  Text,
  RoundedBox,
} from "@react-three/drei";
import { useMemo, useRef, useState } from "react";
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
const WALNUT = "#5a3825";
const WALNUT_DARK = "#3d2518";
const PANEL_BLUE = "#6b8a8e";
const PANEL_DARK = "#4a6468";
const KEY_WHITE = "#e8e4dc";
const KEY_BLACK = "#1a1a1e";
const LED_ON = "#40f080";
const LED_OFF = "#1a2e1e";

const QUALITY_COLORS: Record<string, string> = {
  major: "#b8f0c8",
  minor: "#a0c4e8",
  diminished: "#e8a0a0",
  dominant: "#f0d888",
  augmented: "#d0a8f0",
};

// ─── Types ───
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
}

// ─── Individual Key Button ───
function KeyButton({
  position,
  size,
  isBlack,
  isDiatonic,
  isActive,
  quality,
  onDown,
  onUp,
}: {
  position: [number, number, number];
  size: [number, number, number];
  isBlack: boolean;
  isDiatonic: boolean;
  isActive: boolean;
  quality: string | null;
  onDown: () => void;
  onUp: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const meshRef = useRef<THREE.Mesh>(null);

  const baseColor = isBlack ? KEY_BLACK : KEY_WHITE;
  const activeColor = quality ? QUALITY_COLORS[quality] ?? "#b8f0c8" : "#b8f0c8";

  const color = isActive
    ? activeColor
    : hovered && isDiatonic
    ? isBlack
      ? "#333"
      : "#d8d4cc"
    : baseColor;

  const yOffset = isActive ? -0.02 : 0;
  const opacity = isDiatonic ? 1 : 0.3;

  return (
    <mesh
      ref={meshRef}
      position={[position[0], position[1] + yOffset, position[2]]}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (isDiatonic) onDown();
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        onUp();
      }}
      onPointerLeave={() => {
        setHovered(false);
        onUp();
      }}
      onPointerEnter={() => setHovered(true)}
    >
      <RoundedBox args={size} radius={0.01} smoothness={4}>
        <meshStandardMaterial
          color={color}
          roughness={isBlack ? 0.6 : 0.3}
          metalness={isBlack ? 0.1 : 0.05}
          transparent={!isDiatonic}
          opacity={opacity}
        />
      </RoundedBox>
    </mesh>
  );
}

// ─── Extension Row Label ───
function ExtLabel({
  position,
  text,
  isActive,
}: {
  position: [number, number, number];
  text: string;
  isActive: boolean;
}) {
  return (
    <Text
      position={position}
      fontSize={0.035}
      color={isActive ? LED_ON : "#5a6868"}
      anchorX="right"
      anchorY="middle"
      font="https://fonts.gstatic.com/s/spacemono/v13/i7dPIFZifjKcF5UAWdDRYEF8RQ.woff2"
    >
      {text}
    </Text>
  );
}

// ─── Note Label on top of key column ───
function NoteLabel({
  position,
  note,
  romanNumeral,
  quality,
  isDiatonic,
}: {
  position: [number, number, number];
  note: string;
  romanNumeral: string | null;
  quality: string | null;
  isDiatonic: boolean;
}) {
  return (
    <group position={position}>
      <Text
        position={[0, 0, 0.015]}
        fontSize={0.04}
        color={isDiatonic ? "#e8e6e1" : "#5a5860"}
        anchorX="center"
        anchorY="middle"
        font="https://fonts.gstatic.com/s/spacemono/v13/i7dPIFZifjKcF5UAWdDRYEF8RQ.woff2"
        fontWeight={700}
      >
        {note}
      </Text>
      {romanNumeral && (
        <Text
          position={[0, -0.035, 0.015]}
          fontSize={0.03}
          color={QUALITY_COLORS[quality ?? "major"]}
          anchorX="center"
          anchorY="middle"
          font="https://fonts.gstatic.com/s/spacemono/v13/i7dPIFZifjKcF5UAWdDRYEF8RQ.woff2"
          fontWeight={700}
        >
          {romanNumeral}
        </Text>
      )}
    </group>
  );
}

// ─── Toggle Switch ───
function ToggleSwitch({
  position,
  label,
  isOn,
  onToggle,
}: {
  position: [number, number, number];
  label: string;
  isOn: boolean;
  onToggle: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <group position={position}>
      {/* Switch base */}
      <mesh>
        <RoundedBox args={[0.08, 0.04, 0.03]} radius={0.005} smoothness={4}>
          <meshStandardMaterial color={PANEL_DARK} roughness={0.5} metalness={0.3} />
        </RoundedBox>
      </mesh>
      {/* Toggle handle */}
      <mesh
        position={[isOn ? 0.015 : -0.015, 0.02, 0]}
        onPointerDown={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <cylinderGeometry args={[0.012, 0.012, 0.025, 16]} />
        <meshStandardMaterial
          color={hovered ? "#ddd" : "#ccc"}
          roughness={0.3}
          metalness={0.4}
        />
      </mesh>
      {/* LED */}
      <mesh position={[0.06, 0, 0.015]}>
        <sphereGeometry args={[0.006, 16, 16]} />
        <meshStandardMaterial
          color={isOn ? LED_ON : LED_OFF}
          emissive={isOn ? LED_ON : LED_OFF}
          emissiveIntensity={isOn ? 2 : 0.1}
        />
      </mesh>
      {/* Label */}
      <Text
        position={[-0.06, 0, 0.016]}
        fontSize={0.022}
        color="#b8c4c4"
        anchorX="right"
        anchorY="middle"
        font="https://fonts.gstatic.com/s/spacemono/v13/i7dPIFZifjKcF5UAWdDRYEF8RQ.woff2"
        fontWeight={700}
      >
        {label}
      </Text>
    </group>
  );
}

// ─── Tap Tempo Button ───
function TapButton({
  position,
  bpm,
  pulse,
  onTap,
}: {
  position: [number, number, number];
  bpm: number;
  pulse: boolean;
  onTap: () => void;
}) {
  const [pressed, setPressed] = useState(false);

  return (
    <group position={position}>
      {/* Button */}
      <mesh
        position={[0, pressed ? -0.005 : 0, 0]}
        onPointerDown={(e) => {
          e.stopPropagation();
          setPressed(true);
          onTap();
        }}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
      >
        <cylinderGeometry args={[0.04, 0.04, 0.02, 32]} />
        <meshStandardMaterial color="#cc4444" roughness={0.3} metalness={0.2} />
      </mesh>
      {/* Pulse LED */}
      <mesh position={[0.06, 0.01, 0]}>
        <sphereGeometry args={[0.008, 16, 16]} />
        <meshStandardMaterial
          color={pulse ? LED_ON : LED_OFF}
          emissive={pulse ? LED_ON : LED_OFF}
          emissiveIntensity={pulse ? 3 : 0.1}
        />
      </mesh>
      {/* BPM display */}
      <Text
        position={[0.1, 0.01, 0]}
        fontSize={0.035}
        color={LED_ON}
        anchorX="left"
        anchorY="middle"
        font="https://fonts.gstatic.com/s/spacemono/v13/i7dPIFZifjKcF5UAWdDRYEF8RQ.woff2"
        fontWeight={700}
      >
        {`${bpm}`}
      </Text>
      <Text
        position={[0.1, -0.015, 0]}
        fontSize={0.018}
        color="#5a6868"
        anchorX="left"
        anchorY="middle"
        font="https://fonts.gstatic.com/s/spacemono/v13/i7dPIFZifjKcF5UAWdDRYEF8RQ.woff2"
      >
        BPM
      </Text>
      {/* Label */}
      <Text
        position={[-0.06, 0, 0]}
        fontSize={0.022}
        color="#b8c4c4"
        anchorX="right"
        anchorY="middle"
        font="https://fonts.gstatic.com/s/spacemono/v13/i7dPIFZifjKcF5UAWdDRYEF8RQ.woff2"
        fontWeight={700}
      >
        TAP
      </Text>
    </group>
  );
}

// ─── Key Column (one chromatic note, 5 extension rows) ───
function KeyColumn({
  noteInfo,
  columnIndex,
  activeChord,
  activeExtension,
  onChordDown,
  onChordUp,
  startX,
}: {
  noteInfo: ChromaticNoteInfo;
  columnIndex: number;
  activeChord: ChordVoicing | null;
  activeExtension: ChordExtension | null;
  onChordDown: (chord: ChordVoicing, ext: ChordExtension) => void;
  onChordUp: () => void;
  startX: number;
}) {
  const isBlack = noteInfo.isBlackKey;
  const keyWidth = isBlack ? 0.06 : 0.08;
  const keyDepth = 0.06;
  const keyHeight = 0.025;
  const rowGap = 0.07;

  // Calculate x position - chromatic layout like a piano
  const x = startX + columnIndex * 0.09;

  return (
    <group>
      {/* Note label */}
      <NoteLabel
        position={[x, 0.16, 0.35]}
        note={noteInfo.note}
        romanNumeral={noteInfo.romanNumeral}
        quality={noteInfo.quality}
        isDiatonic={noteInfo.isDiatonic}
      />

      {/* Extension buttons */}
      {EXTENSIONS.map((ext, rowIdx) => {
        const isActive =
          activeChord?.root === noteInfo.note && activeExtension === ext;

        const z = 0.32 - rowIdx * rowGap;

        return (
          <KeyButton
            key={ext}
            position={[x, 0.13, z]}
            size={[keyWidth, keyHeight, keyDepth]}
            isBlack={isBlack}
            isDiatonic={noteInfo.isDiatonic}
            isActive={isActive}
            quality={noteInfo.quality}
            onDown={() => {
              if (
                noteInfo.isDiatonic &&
                noteInfo.quality &&
                noteInfo.degree &&
                noteInfo.romanNumeral
              ) {
                const voicing = buildChordVoicing(
                  noteInfo.note,
                  noteInfo.quality,
                  ext,
                  noteInfo.degree,
                  noteInfo.romanNumeral
                );
                onChordDown(voicing, ext);
              }
            }}
            onUp={onChordUp}
          />
        );
      })}
    </group>
  );
}

// ─── Display Panel ───
function DisplayPanel({
  position,
  scaleRoot,
  mode,
  activeChord,
  activeExtension,
}: {
  position: [number, number, number];
  scaleRoot: string;
  mode: string;
  activeChord: ChordVoicing | null;
  activeExtension: ChordExtension | null;
}) {
  return (
    <group position={position}>
      {/* Screen bezel */}
      <mesh>
        <RoundedBox args={[0.35, 0.1, 0.01]} radius={0.005} smoothness={4}>
          <meshStandardMaterial color="#111" roughness={0.8} />
        </RoundedBox>
      </mesh>
      {/* Screen surface */}
      <mesh position={[0, 0, 0.006]}>
        <planeGeometry args={[0.32, 0.075]} />
        <meshStandardMaterial
          color="#0a1a10"
          emissive="#0a1a10"
          emissiveIntensity={0.5}
        />
      </mesh>
      {/* Key display */}
      <Text
        position={[-0.12, 0.015, 0.008]}
        fontSize={0.028}
        color={LED_ON}
        anchorX="left"
        anchorY="middle"
        font="https://fonts.gstatic.com/s/spacemono/v13/i7dPIFZifjKcF5UAWdDRYEF8RQ.woff2"
        fontWeight={700}
      >
        {`${scaleRoot} ${mode}`}
      </Text>
      {/* Active chord */}
      <Text
        position={[-0.12, -0.015, 0.008]}
        fontSize={0.022}
        color={activeChord ? "#b8f0c8" : "#1a3a20"}
        anchorX="left"
        anchorY="middle"
        font="https://fonts.gstatic.com/s/spacemono/v13/i7dPIFZifjKcF5UAWdDRYEF8RQ.woff2"
      >
        {activeChord
          ? `${activeChord.romanNumeral}  ${activeChord.name}  ${activeExtension ?? ""}`
          : "---"}
      </Text>
    </group>
  );
}

// ─── Main Synth Body ───
function SynthBody({
  scaleRoot,
  mode,
  activeChord,
  activeExtension,
  onChordDown,
  onChordUp,
  layerStates,
  onToggleLayer,
  bpm,
  pulse,
  onTap,
}: Omit<SynthSceneProps, "started" | "onStart" | "onNudge">) {
  const chromaticInfo = useMemo(
    () => getChromaticInfo(scaleRoot, mode),
    [scaleRoot, mode]
  );

  const gridStartX = -0.5;

  return (
    <group>
      {/* ── Base / Lower tier ── */}
      <mesh position={[0, 0, 0]}>
        <RoundedBox args={[1.4, 0.12, 0.9]} radius={0.02} smoothness={4}>
          <meshStandardMaterial color={WALNUT} roughness={0.7} metalness={0.05} />
        </RoundedBox>
      </mesh>

      {/* ── Top panel (angled control surface) ── */}
      <group position={[0, 0.06, -0.05]} rotation={[-0.25, 0, 0]}>
        {/* Panel body */}
        <mesh position={[0, 0.05, 0]}>
          <RoundedBox args={[1.3, 0.06, 0.7]} radius={0.015} smoothness={4}>
            <meshStandardMaterial
              color={PANEL_BLUE}
              roughness={0.4}
              metalness={0.15}
            />
          </RoundedBox>
        </mesh>

        {/* Metal top plate */}
        <mesh position={[0, 0.081, 0]}>
          <RoundedBox args={[1.28, 0.005, 0.68]} radius={0.01} smoothness={4}>
            <meshStandardMaterial
              color={PANEL_DARK}
              roughness={0.35}
              metalness={0.3}
            />
          </RoundedBox>
        </mesh>

        {/* ── Chord grid keys ── */}
        <group position={[0.05, 0.08, 0]}>
          {/* Extension labels */}
          {EXTENSIONS.map((ext, i) => (
            <ExtLabel
              key={ext}
              position={[gridStartX - 0.06, 0.05, 0.32 - i * 0.07]}
              text={ext}
              isActive={activeExtension === ext}
            />
          ))}

          {/* Key columns */}
          {chromaticInfo.map((info, i) => (
            <KeyColumn
              key={info.note}
              noteInfo={info}
              columnIndex={i}
              activeChord={activeChord}
              activeExtension={activeExtension}
              onChordDown={onChordDown}
              onChordUp={onChordUp}
              startX={gridStartX}
            />
          ))}
        </group>

        {/* ── Display panel ── */}
        <DisplayPanel
          position={[0, 0.085, -0.25]}
          scaleRoot={scaleRoot}
          mode={mode}
          activeChord={activeChord}
          activeExtension={activeExtension}
        />

        {/* ── Controls row (right side of display) ── */}
        <group position={[0.35, 0.085, -0.25]}>
          {/* Layer toggles */}
          {(["chord", "bass", "arp", "synth"] as SynthLayer[]).map(
            (layer, i) => (
              <ToggleSwitch
                key={layer}
                position={[0, 0, 0.04 - i * 0.025]}
                label={layer.toUpperCase()}
                isOn={layerStates[layer]}
                onToggle={() => onToggleLayer(layer)}
              />
            )
          )}
        </group>

        {/* ── Tap tempo ── */}
        <TapButton
          position={[-0.35, 0.085, -0.25]}
          bpm={bpm}
          pulse={pulse}
          onTap={onTap}
        />
      </group>

      {/* ── Legs (mid-century tapered) ── */}
      {[
        [-0.58, -0.28, -0.33],
        [0.58, -0.28, -0.33],
        [-0.58, -0.28, 0.33],
        [0.58, -0.28, 0.33],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, 0, i < 2 ? 0.08 : -0.08]}>
          <cylinderGeometry args={[0.015, 0.01, 0.35, 12]} />
          <meshStandardMaterial
            color={WALNUT_DARK}
            roughness={0.6}
            metalness={0.05}
          />
        </mesh>
      ))}

      {/* ── Brand label ── */}
      <Text
        position={[0, 0.061, 0.42]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.04}
        color="#3a2818"
        anchorX="center"
        anchorY="middle"
        font="https://fonts.gstatic.com/s/spacemono/v13/i7dPIFZifjKcF5UAWdDRYEF8RQ.woff2"
        fontWeight={700}
      >
        HARMONIA
      </Text>
    </group>
  );
}

// ─── Main Scene ───
export function SynthScene(props: SynthSceneProps) {
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <Canvas
        camera={{ position: [0, 0.8, 1.2], fov: 40 }}
        shadows
        gl={{ antialias: true }}
        onPointerMissed={() => props.onChordUp()}
      >
        <color attach="background" args={["#1a1a1e"]} />

        {/* Lighting */}
        <ambientLight intensity={0.4} />
        <directionalLight
          position={[3, 5, 2]}
          intensity={1}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight position={[-2, 3, -1]} intensity={0.3} color="#b8d0f0" />
        <pointLight position={[0, 1, 0]} intensity={0.3} color="#f0e8d0" />

        {/* The synth */}
        <SynthBody {...props} />

        {/* Ground shadow */}
        <ContactShadows
          position={[0, -0.46, 0]}
          opacity={0.5}
          scale={3}
          blur={2}
          far={1}
        />

        {/* Camera controls */}
        <OrbitControls
          enablePan={false}
          minDistance={1}
          maxDistance={3}
          minPolarAngle={0.3}
          maxPolarAngle={1.4}
          target={[0, 0.05, 0]}
        />

        <Environment preset="studio" />
      </Canvas>

      {/* Start overlay */}
      {!props.started && (
        <div className="start-overlay" onClick={props.onStart}>
          <div className="start-overlay__inner">
            <div className="start-overlay__title">harmonia</div>
            <div className="start-overlay__sub">chord generator</div>
            <button className="start-overlay__btn">CLICK TO START</button>
          </div>
        </div>
      )}

      {/* HUD */}
      <div className="hud">
        <div className="hud__status">
          {props.scaleRoot} {props.mode}
          {props.activeChord &&
            ` · ${props.activeChord.romanNumeral} ${props.activeChord.name}${
              props.activeExtension ? ` (${props.activeExtension})` : ""
            }`}
        </div>
        <div className="hud__hint">drag to orbit · spacebar for tap tempo</div>
      </div>
    </div>
  );
}
