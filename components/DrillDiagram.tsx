"use client";

import { useEffect, useState, type ReactNode } from "react";

const INK = "#f5f7fb";
const MUTED = "#8e9bb3";
const ACCENT = "#3ee0d0";
const DIM = "rgba(245, 247, 251, 0.46)";

type DiagramProps = { name: string };

const CAPTIONS: Record<string, string> = {
  "90/90 Hamstring Tilt Breathing": "Gently tuck the pelvis and keep the ribs quiet.",
  "Posterior-Tilt Glute Bridges": "Tuck first, then lift only to a straight line.",
  "Short-Range Heel Marches": "Lift one heel a couple of inches; low back stays quiet.",
  "Standing Soft-Knee Check": "Soften locked knees about 5% so the pelvis can settle.",
  "Gentle Supine Chin Nods": "Make a tiny yes nod; keep the head on the towel.",
  "Incline Scapula Push-Ups": "Glide the shoulder blades, elbows softly bent.",
  "Wall Slides with Front Press": "Press lightly, then slide up only through a relaxed range.",
  "Soft-Knee Romanian Deadlift": "Hinge the hips back with soft knees and a level pelvis.",
  "Supported Mid-Range Split Squat": "Stay mid-range and keep a light hand on support.",
  "Pallof Press (Anti-Rotation Core)": "Press straight out without letting the torso twist.",
  "Controlled Dumbbell or Band Row": "Pull the elbows toward the hips; neck stays long.",
  "Long-Lever Glute Bridge (or Hamstring Walkout)": "Heels further out; lift only to a straight line.",
  "Supported GOATA Child Rockers": "Rock the hips back slowly, staying behind the ribs.",
  "Standing Back-Chain Stance Hold": "Soft knees, weight on the outer foot, slight hinge.",
  "Seated Pelvic Tilt & Rib-Stack Exhales": "Gently tuck pelvis, keep ribs quiet.",
  "Seated Heel-Drag Glute Squeezes": "Drag heels lightly back without arching.",
  "Seated Serratus Tray-Table Reach": "Slide the shoulder blades forward; neck stays relaxed.",
  "Seated Soft-Knee Quad Set": "Tighten the thigh gently; keep the knee soft.",
  "Seated Heel-Raise Calf Press": "Lift the heels a little and hold; knees stay soft.",
  "Seated Outward Knee Press": "Press the knees lightly outward; do not lock them.",
  "Seated Outside-Edge Foot Presses": "Load the outer feet and 4th–5th toes.",
  "Seated Headrest Neck Nod": "Tiny supported nod; eyes stay level, head stays on the headrest.",
  "Wall-Press Lateral Hip Isometric": "Press outer knee steadily into wall.",
};

export function DrillDiagram({ name }: DiagramProps) {
  const known = Boolean(DIAGRAMS[name]);
  const render = DIAGRAMS[name] ?? NeutralStance;
  const caption = CAPTIONS[name] ?? "Soft knees, ribs stacked, stay mid-range.";
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(media.matches);
      if (media.matches) setPaused(true);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const live = !paused && !reduced;
  return (
    <figure
      className={`drill-diagram${live ? " is-live" : " is-static"}`}
      data-drill={known ? name : "custom"}
    >
      <div className="diagram-stage">{render()}</div>
      <div className="diagram-controls">
        <span className="tempo-ring" aria-hidden="true">
          <span />
        </span>
        <button
          type="button"
          className="diagram-toggle"
          aria-pressed={paused || reduced}
          onClick={() => setPaused((value) => !value)}
        >
          {paused || reduced ? "Static" : "Pause animation"}
        </button>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function Frame({
  label,
  wide,
  children,
}: {
  label: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox={wide ? "0 0 340 132" : "0 0 168 132"}
      role="img"
      aria-label={label}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <title>{label}</title>
      {children}
    </svg>
  );
}

function Bone({
  x1,
  y1,
  x2,
  y2,
  color = INK,
  width = 2.4,
  dash,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  width?: number;
  dash?: string;
}) {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
    />
  );
}

function Head({ cx, cy, color = INK }: { cx: number; cy: number; color?: string }) {
  return (
    <circle
      cx={cx}
      cy={cy}
      r={7}
      stroke={color}
      strokeWidth={2.2}
      fill="rgba(7, 9, 15, 0.28)"
    />
  );
}

function Floor({ x1 = 8, x2 = 160, y = 114 }: { x1?: number; x2?: number; y?: number }) {
  return <Bone x1={x1} y1={y} x2={x2} y2={y} color={MUTED} width={1.7} />;
}

function Wall({ x, y1 = 28, y2 = 114 }: { x: number; y1?: number; y2?: number }) {
  return <Bone x1={x} y1={y1} x2={x} y2={y2} color={MUTED} width={1.7} />;
}

function Label({ x, y, children }: { x: number; y: number; children: string }) {
  return (
    <text
      x={x}
      y={y}
      fill="#d7e0f0"
      fontSize="12.5"
      fontWeight="700"
      letterSpacing="1.1"
      stroke="none"
    >
      {children}
    </text>
  );
}

function Arrow({
  x1,
  y1,
  x2,
  y2,
  strong,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  strong?: boolean;
}) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const size = strong ? 8 : 5.5;
  const left = angle + Math.PI * 0.82;
  const right = angle - Math.PI * 0.82;
  const color = strong ? "#7af6ea" : ACCENT;
  return (
    <g stroke={color} fill={color}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={strong ? 3.2 : 2} />
      <polygon
        stroke="none"
        points={`${x2},${y2} ${x2 + size * Math.cos(left)},${y2 + size * Math.sin(left)} ${x2 + size * Math.cos(right)},${y2 + size * Math.sin(right)}`}
      />
    </g>
  );
}

function PanelShift({ x, children }: { x: number; children: ReactNode }) {
  return (
    <g className={x === 0 ? "pose-start" : "pose-active"} transform={`translate(${x} 0)`}>
      {children}
    </g>
  );
}

function HamstringBreathing() {
  return (
    <Frame
      wide
      label="90/90 hamstring tilt breathing. Start with the low back resting, then gently curl the tailbone."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <NinetyPose x={0} curled={false} />
      <NinetyPose x={172} curled />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function NinetyPose({ x, curled }: { x: number; curled: boolean }) {
  const hipY = curled ? 86 : 92;
  return (
    <PanelShift x={x}>
      <Floor x1={10} x2={122} />
      <Wall x={128} y1={34} />
      <Head cx={30} cy={84} />
      <Bone x1={38} y1={88} x2={52} y2={90} />
      <Bone x1={52} y1={90} x2={86} y2={hipY} />
      <Bone x1={86} y1={hipY} x2={86} y2={56} />
      <Bone x1={86} y1={56} x2={120} y2={56} />
      <Bone x1={120} y1={56} x2={128} y2={50} />
      <Bone x1={52} y1={90} x2={64} y2={102} />
      {curled ? (
        <>
          <path
            d="M70 96 C78 90, 86 88, 94 94"
            stroke={ACCENT}
            strokeWidth={2}
          />
          <Arrow x1={78} y1={104} x2={78} y2={92} />
        </>
      ) : (
        <Bone x1={68} y1={98} x2={90} y2={98} color={ACCENT} width={1.6} dash="3 3" />
      )}
    </PanelShift>
  );
}

function GluteBridge() {
  return (
    <Frame
      wide
      label="Posterior-tilt glute bridge. Tuck first, then lift only to a straight line."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <BridgePose x={0} lifted={false} longLever={false} />
      <BridgePose x={172} lifted longLever={false} />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function LongLeverBridge() {
  return (
    <Frame
      wide
      label="Long-lever glute bridge. Heels further out, lift only to a straight line."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <BridgePose x={0} lifted={false} longLever />
      <BridgePose x={172} lifted longLever />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function BridgePose({
  x,
  lifted,
  longLever,
}: {
  x: number;
  lifted: boolean;
  longLever: boolean;
}) {
  const hipY = lifted ? 70 : 94;
  const kneeX = longLever ? 118 : 108;
  const kneeY = lifted ? 70 : longLever ? 78 : 72;
  const ankleX = longLever ? 142 : 112;
  return (
    <PanelShift x={x}>
      <Floor />
      <Head cx={26} cy={88} />
      <Bone x1={34} y1={90} x2={46} y2={92} />
      <Bone x1={46} y1={92} x2={78} y2={hipY} />
      <Bone x1={78} y1={hipY} x2={kneeX} y2={kneeY} />
      <Bone x1={kneeX} y1={kneeY} x2={ankleX} y2={114} />
      <Bone x1={ankleX} y1={114} x2={ankleX + 10} y2={114} />
      <Bone x1={46} y1={92} x2={58} y2={104} />
      {lifted ? (
        <>
          <Bone x1={46} y1={92} x2={kneeX} y2={kneeY} color={ACCENT} width={1.8} dash="3 3" />
          <Arrow x1={78} y1={92} x2={78} y2={76} />
        </>
      ) : (
        <Arrow x1={70} y1={86} x2={78} y2={96} />
      )}
    </PanelShift>
  );
}

function HeelMarches() {
  return (
    <Frame
      wide
      label="Short-range heel marches. Keep the low back quiet and lift one foot only a couple of inches."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <MarchPose x={0} lifted={false} />
      <MarchPose x={172} lifted />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function MarchPose({ x, lifted }: { x: number; lifted: boolean }) {
  return (
    <PanelShift x={x}>
      <Floor />
      <Head cx={26} cy={88} />
      <Bone x1={34} y1={90} x2={46} y2={92} />
      <Bone x1={46} y1={92} x2={80} y2={94} />
      <Bone x1={80} y1={94} x2={102} y2={76} />
      <Bone x1={102} y1={76} x2={106} y2={114} />
      <Bone x1={106} y1={114} x2={116} y2={114} />
      <Bone x1={80} y1={94} x2={lifted ? 112 : 120} y2={lifted ? 62 : 76} />
      <Bone x1={lifted ? 112 : 120} y1={lifted ? 62 : 76} x2={lifted ? 118 : 126} y2={lifted ? 96 : 114} />
      {lifted ? <Bone x1={118} y1={96} x2={128} y2={96} /> : <Bone x1={126} y1={114} x2={136} y2={114} />}
      <Bone x1={46} y1={92} x2={58} y2={104} />
      <Bone x1={58} y1={98} x2={84} y2={98} color={ACCENT} width={1.7} dash="3 3" />
      {lifted ? <Arrow x1={138} y1={112} x2={138} y2={94} /> : null}
    </PanelShift>
  );
}

function SoftKneeCheck() {
  return (
    <Frame
      wide
      label="Standing soft-knee check. Soften the knees about 5 percent so the pelvis can settle."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <SoftKneePose x={0} soft={false} />
      <SoftKneePose x={172} soft />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function SoftKneePose({ x, soft }: { x: number; soft: boolean }) {
  const kneeX = soft ? 86 : 80;
  return (
    <PanelShift x={x}>
      <Floor x1={28} x2={140} />
      <Head cx={78} cy={28} />
      <Bone x1={78} y1={35} x2={78} y2={46} />
      <Bone x1={78} y1={46} x2={78} y2={70} />
      <Bone x1={78} y1={70} x2={kneeX} y2={92} />
      <Bone x1={kneeX} y1={92} x2={78} y2={114} />
      <Bone x1={78} y1={50} x2={64} y2={74} />
      <Bone x1={78} y1={50} x2={94} y2={72} />
      <Bone x1={78} y1={114} x2={92} y2={114} />
      <path d="M76 86 C82 90, 86 94, 84 100" stroke={ACCENT} strokeWidth={2} />
      {soft ? <Arrow x1={104} y1={92} x2={90} y2={92} /> : null}
      <Bone x1={70} y1={68} x2={88} y2={68} color={ACCENT} width={1.7} dash="3 3" />
    </PanelShift>
  );
}

function ChinNods() {
  return (
    <Frame
      wide
      label="Gentle supine chin nods. A tiny yes nod, head stays on the towel, no neck extension."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <ChinPose x={0} nodded={false} />
      <ChinPose x={172} nodded />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function ChinPose({ x, nodded }: { x: number; nodded: boolean }) {
  return (
    <PanelShift x={x}>
      <Floor />
      <rect
        x={20}
        y={98}
        width={30}
        height={8}
        rx={2}
        stroke={MUTED}
        strokeWidth={1.5}
      />
      {nodded ? <circle cx={34} cy={84} r={7} stroke={DIM} strokeWidth={1.6} strokeDasharray="3 3" /> : null}
      <Head cx={nodded ? 38 : 34} cy={nodded ? 88 : 84} />
      <Bone x1={nodded ? 44 : 42} y1={nodded ? 92 : 88} x2={58} y2={92} />
      <Bone x1={58} y1={92} x2={108} y2={94} />
      <Bone x1={108} y1={94} x2={124} y2={78} />
      <Bone x1={124} y1={78} x2={128} y2={114} />
      <Bone x1={58} y1={92} x2={70} y2={104} />
      {nodded ? (
        <>
          <Bone x1={38} y1={94} x2={46} y2={98} color={ACCENT} width={2.1} />
          <Arrow x1={52} y1={72} x2={44} y2={82} />
        </>
      ) : (
        <Bone x1={34} y1={78} x2={34} y2={72} color={DIM} width={1.6} />
      )}
    </PanelShift>
  );
}

function ScapulaPushUps() {
  return (
    <Frame
      wide
      label="Incline scapula push-ups. Elbows stay softly bent while the shoulder blades glide."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <PushPose x={0} squeezed={false} />
      <PushPose x={172} squeezed />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function PushPose({ x, squeezed }: { x: number; squeezed: boolean }) {
  const shoulderX = squeezed ? 74 : 70;
  const shoulderY = squeezed ? 62 : 68;
  const elbowX = squeezed ? 96 : 92;
  const elbowY = squeezed ? 74 : 80;
  return (
    <PanelShift x={x}>
      <Floor x1={8} x2={64} />
      <Bone x1={108} y1={78} x2={158} y2={78} color={MUTED} width={1.7} />
      <Bone x1={116} y1={78} x2={116} y2={114} color={MUTED} width={1.7} />
      <Bone x1={150} y1={78} x2={150} y2={114} color={MUTED} width={1.7} />
      <Head cx={squeezed ? 86 : 82} cy={squeezed ? 40 : 46} />
      <Bone x1={squeezed ? 82 : 78} y1={squeezed ? 46 : 52} x2={shoulderX} y2={shoulderY} />
      <Bone x1={shoulderX} y1={shoulderY} x2={46} y2={92} />
      <Bone x1={46} y1={92} x2={30} y2={114} />
      <Bone x1={30} y1={114} x2={42} y2={114} />
      <Bone x1={shoulderX} y1={shoulderY} x2={elbowX} y2={elbowY} />
      <Bone x1={elbowX} y1={elbowY} x2={114} y2={78} />
      <path
        d={squeezed ? "M64 58 C70 52, 78 52, 84 58" : "M60 64 C66 70, 74 72, 80 66"}
        stroke={ACCENT}
        strokeWidth={2}
      />
      {squeezed ? <Arrow x1={88} y1={52} x2={78} y2={58} /> : null}
    </PanelShift>
  );
}

function WallSlides() {
  return (
    <Frame
      wide
      label="Wall slides with a front press. Slide up only through a relaxed range, neck long."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <SlidePose x={0} raised={false} />
      <SlidePose x={172} raised />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function SlidePose({ x, raised }: { x: number; raised: boolean }) {
  const elbowY = raised ? 58 : 68;
  const handY = raised ? 40 : 52;
  return (
    <PanelShift x={x}>
      <Floor x1={24} x2={150} />
      <Wall x={136} y1={20} />
      <Head cx={76} cy={30} />
      <Bone x1={76} y1={37} x2={76} y2={48} />
      <Bone x1={76} y1={48} x2={78} y2={78} />
      <Bone x1={78} y1={78} x2={74} y2={96} />
      <Bone x1={74} y1={96} x2={78} y2={114} />
      <Bone x1={78} y1={114} x2={92} y2={114} />
      <Bone x1={76} y1={52} x2={102} y2={elbowY} />
      <Bone x1={102} y1={elbowY} x2={132} y2={handY + 8} />
      <Bone x1={132} y1={handY + 8} x2={132} y2={handY} />
      <Bone x1={76} y1={52} x2={98} y2={elbowY + 8} color={DIM} width={2} />
      <Bone x1={98} y1={elbowY + 8} x2={128} y2={handY + 14} color={DIM} width={2} />
      {raised ? <Arrow x1={148} y1={68} x2={148} y2={36} /> : null}
      <Bone x1={68} y1={46} x2={84} y2={46} color={ACCENT} width={1.6} dash="3 3" />
    </PanelShift>
  );
}

function RomanianDeadlift() {
  return (
    <Frame
      wide
      label="Soft-knee Romanian deadlift. Hips travel back, knees stay softly unlocked, spine neutral."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <RdlPose x={0} hinged={false} />
      <RdlPose x={172} hinged />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function RdlPose({ x, hinged }: { x: number; hinged: boolean }) {
  return (
    <PanelShift x={x}>
      <Floor x1={28} x2={148} />
      {hinged ? (
        <>
          <Head cx={108} cy={40} />
          <Bone x1={102} y1={46} x2={96} y2={54} />
          <Bone x1={96} y1={54} x2={70} y2={72} />
          <Bone x1={70} y1={72} x2={78} y2={94} />
          <Bone x1={78} y1={94} x2={74} y2={114} />
          <Bone x1={74} y1={114} x2={90} y2={114} />
          <Bone x1={96} y1={54} x2={92} y2={78} />
          <Bone x1={92} y1={78} x2={90} y2={96} />
          <rect x={84} y={96} width={12} height={8} rx={1.5} stroke={INK} strokeWidth={1.8} />
          <Arrow x1={58} y1={72} x2={70} y2={72} />
          <path d="M72 88 C78 92, 80 96, 78 102" stroke={ACCENT} strokeWidth={2} />
        </>
      ) : (
        <>
          <Head cx={84} cy={28} />
          <Bone x1={84} y1={35} x2={84} y2={46} />
          <Bone x1={84} y1={46} x2={84} y2={72} />
          <Bone x1={84} y1={72} x2={92} y2={92} />
          <Bone x1={92} y1={92} x2={84} y2={114} />
          <Bone x1={84} y1={114} x2={98} y2={114} />
          <Bone x1={84} y1={50} x2={78} y2={78} />
          <Bone x1={78} y1={78} x2={76} y2={96} />
          <rect x={70} y={96} width={12} height={8} rx={1.5} stroke={INK} strokeWidth={1.8} />
          <path d="M84 86 C92 90, 94 96, 90 104" stroke={ACCENT} strokeWidth={2} />
        </>
      )}
    </PanelShift>
  );
}

function SplitSquat() {
  return (
    <Frame
      wide
      label="Supported mid-range split squat. Hold a bench and stay out of the end range."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <SplitPose x={0} lowered={false} />
      <SplitPose x={172} lowered />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function SplitPose({ x, lowered }: { x: number; lowered: boolean }) {
  const hipY = lowered ? 78 : 68;
  const shoulderY = lowered ? 52 : 44;
  return (
    <PanelShift x={x}>
      <Floor x1={16} x2={156} />
      <Bone x1={18} y1={70} x2={46} y2={70} color={MUTED} width={1.7} />
      <Bone x1={22} y1={70} x2={22} y2={114} color={MUTED} width={1.7} />
      <Bone x1={42} y1={70} x2={42} y2={114} color={MUTED} width={1.7} />
      <Head cx={78} cy={shoulderY - 16} />
      <Bone x1={78} y1={shoulderY - 9} x2={78} y2={shoulderY} />
      <Bone x1={78} y1={shoulderY} x2={80} y2={hipY} />
      <Bone x1={78} y1={shoulderY + 4} x2={46} y2={66} />
      <Bone x1={80} y1={hipY} x2={108} y2={lowered ? 96 : 90} />
      <Bone x1={108} y1={lowered ? 96 : 90} x2={112} y2={114} />
      <Bone x1={80} y1={hipY} x2={58} y2={lowered ? 98 : 92} />
      <Bone x1={58} y1={lowered ? 98 : 92} x2={48} y2={114} />
      <Bone x1={112} y1={114} x2={124} y2={114} />
      {lowered ? (
        <Bone x1={96} y1={108} x2={120} y2={108} color={ACCENT} width={1.7} dash="3 3" />
      ) : (
        <path d="M104 86 C110 90, 112 94, 110 100" stroke={ACCENT} strokeWidth={2} />
      )}
    </PanelShift>
  );
}

function PallofPress() {
  return (
    <Frame
      wide
      label="Pallof press. Soft knees, ribs stacked, press the band out without twisting."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <PallofPose x={0} pressed={false} />
      <PallofPose x={172} pressed />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function PallofPose({ x, pressed }: { x: number; pressed: boolean }) {
  const handX = pressed ? 118 : 92;
  const handY = pressed ? 52 : 56;
  return (
    <PanelShift x={x}>
      <Floor x1={24} x2={150} />
      <Wall x={28} y1={36} />
      <Head cx={78} cy={28} />
      <Bone x1={78} y1={35} x2={78} y2={46} />
      <Bone x1={78} y1={46} x2={78} y2={72} />
      <Bone x1={78} y1={72} x2={74} y2={94} />
      <Bone x1={74} y1={94} x2={78} y2={114} />
      <Bone x1={78} y1={114} x2={92} y2={114} />
      <Bone x1={78} y1={50} x2={pressed ? 100 : 88} y2={handY} />
      <Bone x1={pressed ? 100 : 88} y1={handY} x2={handX} y2={handY} />
      <Bone x1={28} y1={52} x2={handX} y2={handY} color={ACCENT} width={1.6} dash="4 3" />
      <Bone x1={70} y1={58} x2={86} y2={58} color={ACCENT} width={1.7} />
      <Bone x1={70} y1={70} x2={86} y2={70} color={ACCENT} width={1.7} />
      {pressed ? <Arrow x1={100} y1={40} x2={118} y2={40} /> : null}
    </PanelShift>
  );
}

function BandRow() {
  return (
    <Frame
      wide
      label="Controlled row. Elbows travel toward the hips, neck long, shoulders relaxed."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <RowPose x={0} pulled={false} />
      <RowPose x={172} pulled />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function RowPose({ x, pulled }: { x: number; pulled: boolean }) {
  return (
    <PanelShift x={x}>
      <Floor x1={24} x2={150} />
      <Head cx={104} cy={38} />
      <Bone x1={98} y1={44} x2={92} y2={52} />
      <Bone x1={92} y1={52} x2={70} y2={70} />
      <Bone x1={70} y1={70} x2={76} y2={94} />
      <Bone x1={76} y1={94} x2={72} y2={114} />
      <Bone x1={72} y1={114} x2={88} y2={114} />
      {pulled ? (
        <>
          <Bone x1={92} y1={52} x2={74} y2={62} />
          <Bone x1={74} y1={62} x2={82} y2={74} />
          <rect x={76} y={72} width={10} height={7} rx={1.5} stroke={INK} strokeWidth={1.7} />
          <Arrow x1={100} y1={78} x2={84} y2={68} />
        </>
      ) : (
        <>
          <Bone x1={92} y1={52} x2={102} y2={74} />
          <Bone x1={102} y1={74} x2={108} y2={92} />
          <rect x={102} y={92} width={10} height={7} rx={1.5} stroke={INK} strokeWidth={1.7} />
        </>
      )}
      <Bone x1={96} y1={42} x2={112} y2={40} color={ACCENT} width={1.6} dash="3 3" />
    </PanelShift>
  );
}

function ChildRockers() {
  return (
    <Frame
      wide
      label="Supported GOATA child rockers. Hands stay on the floor, then hips rock slowly back while remaining behind the ribcage."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <RockerPose x={0} rocked={false} />
      <RockerPose x={172} rocked />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function RockerPose({ x, rocked }: { x: number; rocked: boolean }) {
  const kneeX = 72;
  const hipX = rocked ? 36 : 54;
  const hipY = rocked ? 98 : 88;
  const shoulderX = rocked ? 90 : 84;
  const shoulderY = rocked ? 70 : 60;
  const headX = rocked ? 102 : 96;
  const headY = rocked ? 56 : 46;
  const elbowX = rocked ? 116 : 112;
  const elbowY = rocked ? 88 : 84;
  const handX = rocked ? 140 : 136;
  return (
    <PanelShift x={x}>
      <Floor x1={12} x2={156} />
      <Bone x1={26} y1={106} x2={38} y2={114} />
      <Bone x1={38} y1={114} x2={kneeX} y2={114} />
      <Bone x1={32} y1={108} x2={44} y2={114} color={DIM} width={2} />
      <Bone x1={44} y1={114} x2={78} y2={114} color={DIM} width={2} />
      <Bone x1={kneeX} y1={114} x2={hipX} y2={hipY} />
      <Bone x1={hipX} y1={hipY} x2={shoulderX} y2={shoulderY} />
      <Bone x1={shoulderX} y1={shoulderY} x2={headX} y2={headY + 8} />
      <Head cx={headX} cy={headY} />
      <Bone x1={shoulderX} y1={shoulderY} x2={elbowX} y2={elbowY} />
      <Bone x1={elbowX} y1={elbowY} x2={handX} y2={114} />
      <Bone x1={handX} y1={114} x2={handX + 12} y2={114} />
      <Bone
        x1={shoulderX - 4}
        y1={shoulderY + 4}
        x2={elbowX - 10}
        y2={elbowY + 2}
        color={DIM}
        width={2}
      />
      {rocked ? (
        <>
          <Bone x1={54} y1={88} x2={36} y2={98} color={DIM} width={1.8} dash="3 3" />
          <Arrow x1={52} y1={84} x2={34} y2={98} />
          <Bone x1={82} y1={74} x2={42} y2={94} color={ACCENT} width={1.7} dash="3 3" />
        </>
      ) : (
        <Bone x1={62} y1={80} x2={86} y2={64} color={ACCENT} width={1.7} dash="3 3" />
      )}
    </PanelShift>
  );
}

function StanceHold() {
  return (
    <Frame
      wide
      label="Standing back-chain stance hold. Soft knees, weight on the outside edge of the foot, slight hip hinge, tall neck."
    >
      <Label x={12} y={16}>
        LEFT
      </Label>
      <Label x={184} y={16}>
        RIGHT
      </Label>
      <StancePose x={0} side="left" />
      <StancePose x={172} side="right" />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function StancePose({ x, side }: { x: number; side: "left" | "right" }) {
  const mirror = side === "right";
  const headX = mirror ? 96 : 72;
  const shoulderX = mirror ? 92 : 76;
  const hipX = mirror ? 78 : 90;
  const kneeX = mirror ? 86 : 82;
  const ankleX = mirror ? 80 : 88;
  const heelX = mirror ? 92 : 76;
  const toeX = mirror ? 62 : 106;
  const outerX1 = mirror ? 62 : 96;
  const outerX2 = mirror ? 74 : 108;
  return (
    <PanelShift x={x}>
      <Floor x1={24} x2={150} />
      <Head cx={headX} cy={26} />
      <Bone x1={headX} y1={33} x2={shoulderX} y2={44} />
      <Bone x1={shoulderX} y1={44} x2={hipX} y2={74} />
      <Bone x1={hipX} y1={74} x2={kneeX} y2={94} />
      <Bone x1={kneeX} y1={94} x2={ankleX} y2={114} />
      <Bone x1={heelX} y1={114} x2={toeX} y2={114} />
      <Bone x1={shoulderX} y1={48} x2={mirror ? 112 : 56} y2={74} />
      <Bone x1={shoulderX} y1={48} x2={mirror ? 70 : 98} y2={72} />
      <path
        d={
          mirror
            ? "M80 88 C88 92, 90 98, 84 104"
            : "M88 88 C80 92, 78 98, 84 104"
        }
        stroke={ACCENT}
        strokeWidth={2}
      />
      <Bone x1={outerX1} y1={117} x2={outerX2} y2={117} color={ACCENT} width={2.4} />
      <Arrow
        x1={mirror ? 52 : 118}
        y1={108}
        x2={mirror ? 64 : 104}
        y2={114}
      />
      <Bone
        x1={headX - 10}
        y1={42}
        x2={headX + 10}
        y2={42}
        color={ACCENT}
        width={1.6}
        dash="3 3"
      />
      <Bone
        x1={hipX - 8}
        y1={70}
        x2={hipX + 8}
        y2={70}
        color={ACCENT}
        width={1.7}
        dash="3 3"
      />
    </PanelShift>
  );
}

function NeutralStance() {
  return (
    <Frame label="Neutral stance. Soft knees, ribs stacked over the pelvis, neck long.">
      <Floor x1={28} x2={140} />
      <Head cx={84} cy={28} />
      <Bone x1={84} y1={35} x2={84} y2={46} />
      <Bone x1={84} y1={46} x2={84} y2={72} />
      <Bone x1={84} y1={72} x2={88} y2={94} />
      <Bone x1={88} y1={94} x2={84} y2={114} />
      <Bone x1={84} y1={114} x2={98} y2={114} />
      <Bone x1={84} y1={50} x2={68} y2={74} />
      <Bone x1={84} y1={50} x2={100} y2={74} />
      <Bone x1={76} y1={56} x2={92} y2={56} color={ACCENT} width={1.7} />
      <Bone x1={76} y1={70} x2={92} y2={70} color={ACCENT} width={1.7} />
      <path d="M82 88 C88 92, 90 96, 88 102" stroke={ACCENT} strokeWidth={2} />
    </Frame>
  );
}

function AirplaneSeat({ tray }: { tray?: boolean }) {
  return (
    <>
      <Floor x1={18} x2={154} y={118} />
      <Bone x1={34} y1={28} x2={34} y2={86} color={MUTED} width={2} />
      <Bone x1={34} y1={86} x2={92} y2={86} color={MUTED} width={2} />
      <Bone x1={92} y1={86} x2={92} y2={118} color={MUTED} width={1.6} />
      {tray ? <Bone x1={78} y1={70} x2={148} y2={70} color={MUTED} width={2} /> : null}
    </>
  );
}

function SeatedBase({
  heelDrag,
  ribsStacked,
}: {
  heelDrag?: boolean;
  ribsStacked?: boolean;
}) {
  const hipX = 52;
  const hipY = 82;
  const shoulderX = ribsStacked ? 54 : 58;
  const shoulderY = 52;
  const heelX = heelDrag ? 78 : 86;
  const toeX = heelDrag ? 96 : 104;
  return (
    <>
      <Head cx={56} cy={28} />
      <Bone x1={56} y1={35} x2={shoulderX} y2={44} />
      <Bone x1={shoulderX} y1={shoulderY - 8} x2={hipX} y2={hipY} />
      <Bone x1={hipX} y1={hipY} x2={78} y2={86} />
      <Bone x1={78} y1={86} x2={heelX} y2={114} />
      <Bone x1={heelX} y1={114} x2={toeX} y2={114} />
      <Bone x1={shoulderX} y1={56} x2={74} y2={74} />
      <Bone x1={74} y1={74} x2={88} y2={78} />
      <Bone x1={46} y1={48} x2={64} y2={48} color={ACCENT} width={1.6} dash="3 3" />
      {ribsStacked ? (
        <Bone x1={46} y1={64} x2={64} y2={64} color={ACCENT} width={1.7} dash="3 3" />
      ) : null}
    </>
  );
}

function SeatedPelvicTilt() {
  return (
    <Frame
      wide
      label="Seated pelvic tilt and rib-stack exhales in an airplane seat. Sit tall on the sit bones, then exhale to stack the ribs over the pelvis."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <PanelShift x={0}>
        <AirplaneSeat />
        <SeatedBase />
      </PanelShift>
      <PanelShift x={172}>
        <AirplaneSeat />
        <SeatedBase ribsStacked />
        <Arrow x1={112} y1={104} x2={90} y2={114} strong />
        <Arrow x1={78} y1={52} x2={78} y2={74} strong />
      </PanelShift>
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function SeatedHeelDrag() {
  return (
    <Frame
      wide
      label="Seated heel-drag glute squeezes in an airplane seat. Heels press lightly down and back while the glutes squeeze without arching the low back."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <PanelShift x={0}>
        <AirplaneSeat />
        <SeatedBase />
      </PanelShift>
      <PanelShift x={172}>
        <AirplaneSeat />
        <SeatedBase heelDrag ribsStacked />
        <Arrow x1={118} y1={102} x2={92} y2={114} strong />
        <path d="M48 78 C44 84, 46 90, 52 92" stroke={ACCENT} strokeWidth={2} />
      </PanelShift>
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function SeatedSerratusReach() {
  return (
    <Frame
      wide
      label="Seated serratus tray-table reach in an airplane seat. Forearms rest on the tray, then the shoulder blades slide forward with soft elbows and a relaxed neck."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <PanelShift x={0}>
        <AirplaneSeat tray />
        <SeatedBase />
        <Bone x1={58} y1={56} x2={86} y2={68} />
        <Bone x1={86} y1={68} x2={118} y2={70} />
      </PanelShift>
      <PanelShift x={172}>
        <AirplaneSeat tray />
        <SeatedBase ribsStacked />
        <Bone x1={60} y1={56} x2={92} y2={68} />
        <Bone x1={92} y1={68} x2={128} y2={70} />
        <Arrow x1={112} y1={56} x2={142} y2={56} strong />
        <Bone x1={48} y1={46} x2={66} y2={46} color={ACCENT} width={1.6} dash="3 3" />
      </PanelShift>
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function SeatedQuadSet() {
  return (
    <Frame
      wide
      label="Seated soft-knee quad set in an airplane seat. The knee stays softly bent while the front of the thigh gently tightens."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <PanelShift x={0}>
        <AirplaneSeat />
        <SeatedBase />
      </PanelShift>
      <PanelShift x={172}>
        <AirplaneSeat />
        <SeatedBase ribsStacked />
        <Bone x1={62} y1={84} x2={86} y2={90} color={ACCENT} width={2.2} />
        <Arrow x1={96} y1={78} x2={78} y2={88} strong />
      </PanelShift>
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function SeatedHeelRaise() {
  return (
    <Frame
      wide
      label="Seated heel-raise calf press in an airplane seat. Heels lift a little while the balls of the feet stay down and the knees stay soft."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <PanelShift x={0}>
        <AirplaneSeat />
        <SeatedBase />
      </PanelShift>
      <PanelShift x={172}>
        <AirplaneSeat />
        <SeatedBase ribsStacked />
        <Bone x1={86} y1={108} x2={104} y2={114} />
        <Arrow x1={90} y1={114} x2={90} y2={100} strong />
      </PanelShift>
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function SeatedKneePress() {
  return (
    <Frame
      wide
      label="Seated outward knee press in an airplane seat. Hands rest outside the soft knees and the knees press gently outward."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <PanelShift x={0}>
        <AirplaneSeat />
        <SeatedBase />
        <Bone x1={74} y1={74} x2={92} y2={86} />
      </PanelShift>
      <PanelShift x={172}>
        <AirplaneSeat />
        <SeatedBase ribsStacked />
        <Bone x1={74} y1={74} x2={96} y2={84} />
        <Arrow x1={78} y1={90} x2={98} y2={90} strong />
      </PanelShift>
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function SeatedOutsideEdgePress() {
  return (
    <Frame
      wide
      label="Seated outside-edge foot presses in an airplane seat. The 4th and 5th toes and the outside edge of both feet press gently into the floor."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <PanelShift x={0}>
        <AirplaneSeat />
        <SeatedBase />
      </PanelShift>
      <PanelShift x={172}>
        <AirplaneSeat />
        <SeatedBase ribsStacked />
        <Bone x1={96} y1={117} x2={112} y2={117} color={ACCENT} width={2.4} />
        <Arrow x1={118} y1={104} x2={106} y2={114} strong />
      </PanelShift>
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function WallPressHip() {
  return (
    <Frame
      wide
      label="Wall-press lateral hip isometric. Soft standing knee, bent inner knee presses gently into the wall, pelvis level and ribs stacked."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <WallPressPose x={0} pressed={false} />
      <WallPressPose x={172} pressed />
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function WallPressPose({ x, pressed }: { x: number; pressed: boolean }) {
  const kneeX = pressed ? 118 : 102;
  const kneeY = 78;
  const ankleX = pressed ? 112 : 98;
  return (
    <PanelShift x={x}>
      <Floor x1={22} x2={150} />
      <Wall x={140} y1={20} />
      <Head cx={64} cy={26} />
      <Bone x1={64} y1={33} x2={66} y2={44} />
      <Bone x1={66} y1={44} x2={68} y2={74} />
      <Bone x1={68} y1={74} x2={62} y2={94} />
      <Bone x1={62} y1={94} x2={66} y2={114} />
      <Bone x1={66} y1={114} x2={82} y2={114} />
      <Bone x1={68} y1={74} x2={kneeX} y2={kneeY} />
      <Bone x1={kneeX} y1={kneeY} x2={ankleX} y2={100} />
      <Bone x1={ankleX} y1={100} x2={ankleX + 12} y2={104} />
      <Bone x1={66} y1={50} x2={50} y2={72} />
      <Bone x1={66} y1={50} x2={82} y2={70} />
      <Bone x1={56} y1={46} x2={76} y2={46} color={ACCENT} width={1.6} dash="3 3" />
      <Bone x1={58} y1={68} x2={80} y2={68} color={ACCENT} width={1.7} dash="3 3" />
      <path d="M60 90 C56 95, 57 101, 64 104" stroke={ACCENT} strokeWidth={2} />
      {pressed ? <Arrow x1={124} y1={78} x2={136} y2={78} /> : null}
    </PanelShift>
  );
}

function SeatedHeadrestNod() {
  return (
    <Frame
      wide
      label="Seated headrest neck nod in an airplane seat. The back of the head rests lightly on the headrest, then makes a tiny yes nod without looking up."
    >
      <Label x={12} y={16}>
        START
      </Label>
      <Label x={184} y={16}>
        ACTIVE
      </Label>
      <PanelShift x={0}>
        <HeadrestSeat />
        <HeadrestPose nodded={false} />
      </PanelShift>
      <PanelShift x={172}>
        <HeadrestSeat />
        <HeadrestPose nodded />
        <Arrow x1={64} y1={20} x2={54} y2={36} strong />
      </PanelShift>
      <Bone x1={170} y1={24} x2={170} y2={120} color="rgba(255,255,255,0.08)" width={1} />
    </Frame>
  );
}

function HeadrestSeat() {
  return (
    <>
      <Floor x1={18} x2={154} y={118} />
      <Bone x1={32} y1={22} x2={32} y2={86} color={MUTED} width={2} />
      <rect x={26} y={18} width={12} height={16} rx={3} stroke={MUTED} strokeWidth={1.6} />
      <Bone x1={32} y1={86} x2={92} y2={86} color={MUTED} width={2} />
      <Bone x1={92} y1={86} x2={92} y2={118} color={MUTED} width={1.6} />
    </>
  );
}

function HeadrestPose({ nodded }: { nodded: boolean }) {
  const headX = nodded ? 44 : 41;
  const headY = nodded ? 32 : 27;
  return (
    <>
      {nodded ? <circle cx={41} cy={27} r={7} stroke={DIM} strokeWidth={1.6} strokeDasharray="3 3" /> : null}
      <Head cx={headX} cy={headY} />
      <Bone
        x1={headX + 4}
        y1={nodded ? headY + 1 : headY - 1}
        x2={headX + 8}
        y2={nodded ? headY + 1 : headY - 1}
        color={ACCENT}
        width={1.6}
      />
      <Bone x1={nodded ? 42 : 41} y1={headY + 7} x2={54} y2={44} />
      <Bone x1={54} y1={44} x2={52} y2={82} />
      <Bone x1={52} y1={82} x2={78} y2={86} />
      <Bone x1={78} y1={86} x2={86} y2={114} />
      <Bone x1={86} y1={114} x2={104} y2={114} />
      <Bone x1={54} y1={56} x2={74} y2={74} />
      <Bone x1={74} y1={74} x2={88} y2={78} />
    </>
  );
}

const DIAGRAMS: Record<string, () => ReactNode> = {
  "90/90 Hamstring Tilt Breathing": HamstringBreathing,
  "Posterior-Tilt Glute Bridges": GluteBridge,
  "Short-Range Heel Marches": HeelMarches,
  "Standing Soft-Knee Check": SoftKneeCheck,
  "Gentle Supine Chin Nods": ChinNods,
  "Incline Scapula Push-Ups": ScapulaPushUps,
  "Wall Slides with Front Press": WallSlides,
  "Soft-Knee Romanian Deadlift": RomanianDeadlift,
  "Supported Mid-Range Split Squat": SplitSquat,
  "Pallof Press (Anti-Rotation Core)": PallofPress,
  "Controlled Dumbbell or Band Row": BandRow,
  "Long-Lever Glute Bridge (or Hamstring Walkout)": LongLeverBridge,
  "Supported GOATA Child Rockers": ChildRockers,
  "Standing Back-Chain Stance Hold": StanceHold,
  "Seated Pelvic Tilt & Rib-Stack Exhales": SeatedPelvicTilt,
  "Seated Heel-Drag Glute Squeezes": SeatedHeelDrag,
  "Seated Serratus Tray-Table Reach": SeatedSerratusReach,
  "Seated Soft-Knee Quad Set": SeatedQuadSet,
  "Seated Heel-Raise Calf Press": SeatedHeelRaise,
  "Seated Outward Knee Press": SeatedKneePress,
  "Seated Outside-Edge Foot Presses": SeatedOutsideEdgePress,
  "Seated Headrest Neck Nod": SeatedHeadrestNod,
  "Wall-Press Lateral Hip Isometric": WallPressHip,
};
