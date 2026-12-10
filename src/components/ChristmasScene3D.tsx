import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls, Sparkles, useGLTF } from "@react-three/drei";
import { Maximize2, Volume2, VolumeX, X } from "lucide-react";
import { Box3, Vector3, type Group, type MeshStandardMaterial } from "three";
import {
  isJingleSoundEnabled,
  startJingleMusic,
  stopJingleMusic,
} from "../lib/jingleSound";

const GLB_PATH = "/models/stylized_christmas_pack.glb";

const FAIRY_LIGHTS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const r = 1.48;
  const colors = ["#fbbf24", "#ef4444", "#34d399", "#38bdf8"];
  return {
    pos: [Math.cos(angle) * r, 0.02, Math.sin(angle) * r] as [
      number,
      number,
      number,
    ],
    color: colors[i % colors.length]!,
    phase: i * 0.55,
  };
});

function TwinklingBulb({
  pos,
  color,
  size,
  phase,
}: {
  pos: [number, number, number];
  color: string;
  size: number;
  phase: number;
}) {
  const matRef = useRef<MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (matRef.current) {
      const pulse = 0.45 + 0.55 * Math.sin(clock.elapsedTime * 2.8 + phase);
      matRef.current.emissiveIntensity = 0.25 + pulse * 0.95;
    }
  });

  return (
    <mesh position={pos}>
      <sphereGeometry args={[size, 12, 12]} />
      <meshStandardMaterial
        ref={matRef}
        color={color}
        roughness={0.2}
        metalness={0.75}
        emissive={color}
        emissiveIntensity={0.5}
      />
    </mesh>
  );
}

function GlbProp({
  name,
  targetHeight,
  position = [0, 0, 0],
  rotationY = 0,
  bobSpeed = 0,
  bobPhase = 0,
}: {
  name: string;
  targetHeight: number;
  position?: [number, number, number];
  rotationY?: number;
  bobSpeed?: number;
  bobPhase?: number;
}) {
  const { scene } = useGLTF(GLB_PATH);
  const groupRef = useRef<Group>(null);

  const normalized = useMemo(() => {
    const source = scene.getObjectByName(name);
    if (!source) return null;
    const clone = source.clone(true);
    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);

    const box = new Box3().setFromObject(clone);
    const size = new Vector3();
    const center = new Vector3();
    box.getSize(size);
    box.getCenter(center);

    const scale = targetHeight / Math.max(size.y, 0.001);
    clone.scale.setScalar(scale);
    clone.position.set(
      -center.x * scale,
      -box.min.y * scale,
      -center.z * scale
    );
    return clone;
  }, [scene, name, targetHeight]);

  useFrame(({ clock }) => {
    if (groupRef.current && bobSpeed > 0) {
      groupRef.current.position.y =
        position[1] +
        Math.abs(Math.sin(clock.elapsedTime * bobSpeed + bobPhase)) * 0.045;
      groupRef.current.rotation.z =
        Math.sin(clock.elapsedTime * bobSpeed * 0.8 + bobPhase) * 0.04;
    }
  });

  if (!normalized) return null;

  return (
    <group ref={groupRef} position={position} rotation={[0, rotationY, 0]}>
      <primitive object={normalized} />
    </group>
  );
}

function OrbitingTrain() {
  const trainRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (trainRef.current) {
      const t = clock.elapsedTime * 0.55;
      const r = 1.24;
      trainRef.current.position.set(Math.cos(t) * r, 0, Math.sin(t) * r);
      trainRef.current.rotation.y = -t;
    }
  });

  return (
    <group ref={trainRef}>
      <GlbProp name="WBA_Vehicle_Train" targetHeight={0.22} rotationY={Math.PI / 2} />
    </group>
  );
}

function WonderlandScene({ boosted }: { boosted: boolean }) {
  const groupRef = useRef<Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (boosted ? 2.4 : 0.25);
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.82, 0]}>
      {/* Snowy Ground Disc */}
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <cylinderGeometry args={[1.55, 1.62, 0.12, 40]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
      </mesh>

      {/* Ring of Twinkling Fairy Lights */}
      {FAIRY_LIGHTS.map((l, idx) => (
        <TwinklingBulb
          key={`fairy-${idx}`}
          pos={l.pos}
          color={l.color}
          size={0.035}
          phase={l.phase}
        />
      ))}

      {/* Hero Christmas Tree */}
      <GlbProp
        name="WBA_Environment_ChristmasTree"
        targetHeight={1.95}
        position={[0, 0, -0.08]}
      />

      {/* Lively Characters around the tree */}
      <GlbProp
        name="WBA_Character_Santa"
        targetHeight={0.85}
        position={[-0.48, 0, 0.58]}
        rotationY={0.35}
        bobSpeed={2.2}
        bobPhase={0}
      />
      <GlbProp
        name="WBA_Character_Elf"
        targetHeight={0.6}
        position={[0.45, 0, 0.62]}
        rotationY={-0.35}
        bobSpeed={2.8}
        bobPhase={1.1}
      />
      <GlbProp
        name="WBA_Character_Reindeer"
        targetHeight={0.85}
        position={[0.78, 0, 0.15]}
        rotationY={-0.9}
        bobSpeed={2.0}
        bobPhase={2.2}
      />
      <GlbProp
        name="WBA_Character_Snowman"
        targetHeight={0.78}
        position={[-0.82, 0, 0.12]}
        rotationY={0.85}
        bobSpeed={1.9}
        bobPhase={0.7}
      />
      <GlbProp
        name="WBA_Character_Gingerbread"
        targetHeight={0.55}
        position={[0.0, 0, 0.78]}
        rotationY={0}
        bobSpeed={3.1}
        bobPhase={1.7}
      />

      {/* Sleigh, Gift Sack, Presents & Candy Cane */}
      <GlbProp
        name="WBA_Vehicle_SantaSleigh"
        targetHeight={0.72}
        position={[0.55, 0, -0.68]}
        rotationY={-2.3}
      />
      <GlbProp
        name="WBA_Prop_GiftSack"
        targetHeight={0.52}
        position={[-0.62, 0, -0.58]}
        rotationY={0.5}
      />
      <GlbProp
        name="WBA_Prop_GiftBox_04"
        targetHeight={0.28}
        position={[-0.24, 0, 0.42]}
        rotationY={0.4}
      />
      <GlbProp
        name="WBA_Prop_GiftBox_02"
        targetHeight={0.26}
        position={[0.24, 0, 0.42]}
        rotationY={-0.3}
      />
      <GlbProp
        name="WBA_Prop_GiftBag_01"
        targetHeight={0.28}
        position={[-0.45, 0, -0.25]}
        rotationY={0.9}
      />
      <GlbProp
        name="WBA_Prop_CandyCane"
        targetHeight={0.45}
        position={[0.48, 0, -0.22]}
        rotationY={-0.6}
      />

      {/* Toy Train Chugging Around */}
      <OrbitingTrain />
    </group>
  );
}

function HeroGiftScene({ boosted }: { boosted: boolean }) {
  const groupRef = useRef<Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (boosted ? 3.2 : 0.65);
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.45, 0]}>
      <GlbProp name="WBA_Prop_GiftBox_04" targetHeight={1.05} />
    </group>
  );
}

function HeroSnowmanScene({ boosted }: { boosted: boolean }) {
  const groupRef = useRef<Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (boosted ? 2.8 : 0.45);
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.65, 0]}>
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.68, 0.72, 0.1, 28]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
      </mesh>
      <GlbProp
        name="WBA_Character_Snowman"
        targetHeight={1.15}
        bobSpeed={2.1}
      />
      <GlbProp
        name="WBA_Prop_GiftBox_02"
        targetHeight={0.32}
        position={[0.42, 0, 0.18]}
        rotationY={-0.4}
      />
    </group>
  );
}

interface ChristmasScene3DProps {
  heightClass?: string;
  variant?: "wonderland" | "gift" | "snowman";
}

const VARIANT_TITLES: Record<"wonderland" | "gift" | "snowman", string> = {
  wonderland: "🎄 Christmas Wonderland",
  gift: "🎁 Secret Mystery Gift",
  snowman: "☃️ Festive Snowman",
};

function SceneCanvas({
  variant,
  boosted,
  expanded,
}: {
  variant: "wonderland" | "gift" | "snowman";
  boosted: boolean;
  expanded: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{
        position: variant === "gift" ? [0, 0.65, 2.3] : [0, 0.85, 3.65],
        fov: 40,
      }}
      gl={{ alpha: true, antialias: true }}
    >
      <ambientLight intensity={0.95} />
      <directionalLight position={[3, 6, 4]} intensity={1.45} color="#fffbeb" />
      <pointLight position={[-2.5, 2.5, -2]} intensity={0.85} color="#f59e0b" />
      <pointLight position={[0, 1.5, 2]} intensity={0.65} color="#ef4444" />

      <Suspense fallback={null}>
        <Float speed={1.6} rotationIntensity={0.05} floatIntensity={0.14}>
          {variant === "gift" ? (
            <HeroGiftScene boosted={boosted} />
          ) : variant === "snowman" ? (
            <HeroSnowmanScene boosted={boosted} />
          ) : (
            <WonderlandScene boosted={boosted} />
          )}
        </Float>
      </Suspense>

      <Sparkles
        count={expanded ? 60 : 28}
        scale={expanded ? [4.4, 3.6, 4.4] : [3, 2.5, 3]}
        size={expanded ? 3 : 2.4}
        speed={0.45}
        color="#fde68a"
      />

      <OrbitControls
        enableZoom={expanded}
        enablePan={false}
        minDistance={1.6}
        maxDistance={6.5}
        minPolarAngle={Math.PI / 4.2}
        maxPolarAngle={Math.PI / 1.85}
      />
    </Canvas>
  );
}

export function ChristmasScene3D({
  heightClass = "h-48",
  variant = "wonderland",
}: ChristmasScene3DProps) {
  const [boosted, setBoosted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [musicOn, setMusicOn] = useState(false);

  useEffect(() => {
    return () => {
      stopJingleMusic();
    };
  }, []);

  function toggleMusic() {
    if (musicOn) {
      stopJingleMusic();
      setMusicOn(false);
    } else {
      startJingleMusic();
      setMusicOn(true);
    }
  }

  function handleExpand() {
    setExpanded(true);
    if (isJingleSoundEnabled() && !musicOn) {
      startJingleMusic();
      setMusicOn(true);
    }
  }

  function handleCloseExpanded() {
    setExpanded(false);
    if (musicOn) {
      stopJingleMusic();
      setMusicOn(false);
    }
  }

  function triggerSpin() {
    setBoosted(true);
    window.setTimeout(() => setBoosted(false), 900);
  }

  return (
    <>
      <div
        onClick={triggerSpin}
        className={`group relative w-full cursor-grab overflow-hidden active:cursor-grabbing ${heightClass}`}
        title="Drag to rotate · Tap to spin!"
      >
        <SceneCanvas variant={variant} boosted={boosted} expanded={false} />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleMusic();
          }}
          aria-label={musicOn ? "Mute Jingle Bells music" : "Play Jingle Bells music"}
          title={musicOn ? "Mute Jingle Bells" : "Play Jingle Bells"}
          className={`absolute left-2 top-2 z-10 rounded-full p-1.5 backdrop-blur-xs transition ${
            musicOn
              ? "bg-amber-500/80 text-slate-950"
              : "bg-slate-900/60 text-white/80 opacity-85 hover:bg-slate-900/85 hover:text-white group-hover:opacity-100"
          }`}
        >
          {musicOn ? (
            <Volume2 className="h-3.5 w-3.5" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleExpand();
          }}
          aria-label="Expand 3D scene full screen"
          title="Full screen 3D view"
          className="absolute right-2 top-2 z-10 rounded-full bg-slate-900/60 p-1.5 text-white/80 opacity-85 backdrop-blur-xs transition hover:bg-slate-900/85 hover:text-white group-hover:opacity-100"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {expanded &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-md"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  {VARIANT_TITLES[variant]}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Drag to orbit · Pinch or scroll to zoom · Tap to twirl
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMusic}
                  aria-label={musicOn ? "Mute Jingle Bells" : "Play Jingle Bells"}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    musicOn
                      ? "bg-amber-400 text-slate-950"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  {musicOn ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5" /> Music On
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" /> Music Off
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCloseExpanded}
                  aria-label="Close full screen 3D view"
                  className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div
              onClick={triggerSpin}
              className="min-h-0 flex-1 cursor-grab active:cursor-grabbing"
            >
              <SceneCanvas variant={variant} boosted={boosted} expanded />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

useGLTF.preload(GLB_PATH);
