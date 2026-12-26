import type { Cadence, ExerciseUnit, LoadUnit, RoutinePhase } from "./types";

export type DefaultExercise = {
  name: string;
  cue: string;
  sets: number;
  reps: number;
  repMax?: number;
  holdSeconds: number;
  unit: ExerciseUnit;
  perSide: boolean;
  tracksLoad?: boolean;
  loadUnit?: LoadUnit;
};

export type DefaultRoutine = {
  slug: string;
  name: string;
  description: string;
  cadence: Cadence;
  weeklyTarget: number;
  durationMin: number;
  phase: RoutinePhase;
  exercises: DefaultExercise[];
};

export const PHASE2_SLUG = "structural-strength";
export const GOATA_SLUG = "daily-goata";
export const AIRPLANE_SLUG = "apt-airplane";
export const WALL_PRESS_NAME = "Wall-Press Lateral Hip Isometric";
export const PT_CLEARANCE_NOTE =
  "Ask your hypermobility PT to clear gentle deep neck flexor / lower-trap work before adding direct neck drills (given prone-extension numbness).";
export const GOATA_SAFETY =
  "Hypermobility-safe GOATA groundwork — mid-range only. Skip deep passive bow hip stretches and fast single-knee cornering/kickouts; stop immediately if you feel hip popping, pinching, or tingling.";

export const DEFAULT_ROUTINES: DefaultRoutine[] = [
  {
    slug: "daily-apt",
    name: "Daily APT & Pelvis Stability",
    description:
      "About 10 minutes. Mid-range pelvis control, hamstrings and glutes, no locking joints.",
    cadence: "daily",
    weeklyTarget: 7,
    durationMin: 10,
    phase: 1,
    exercises: [
      {
        name: "90/90 Hamstring Tilt Breathing",
        cue: "Lie on your back with feet on a wall or couch at 90°. Gently pull your heels down to turn on your hamstrings so your tailbone curls about 1 inch off the floor. Slow mouth exhale, quiet nose inhale.",
        sets: 2,
        reps: 5,
        holdSeconds: 0,
        unit: "breaths",
        perSide: false,
      },
      {
        name: "Posterior-Tilt Glute Bridges",
        cue: "Tuck your tailbone slightly before lifting. Stop at a straight line so glutes and hamstrings drive it without arching your low back. Pause 2 seconds at the top.",
        sets: 2,
        reps: 10,
        holdSeconds: 2,
        unit: "reps",
        perSide: false,
      },
      {
        name: "Short-Range Heel Marches",
        cue: "On your back with knees bent, gently flatten your low back into the floor and lift one foot just a couple inches at a time. Keep the range small so your hip never pops or clicks.",
        sets: 2,
        reps: 8,
        holdSeconds: 0,
        unit: "reps",
        perSide: true,
      },
      {
        name: "Standing Soft-Knee Check",
        cue: "Notice if you are locking your knees backward when standing. Soften them about 5% so your pelvis settles to neutral. Skip passive hip-flexor stretching.",
        sets: 1,
        reps: 1,
        holdSeconds: 0,
        unit: "habit",
        perSide: false,
      },
    ],
  },
  {
    slug: "scapula-neck",
    name: "Scapula & Neck Stability",
    description:
      "2–3 times a week. Hypermobility-safe shoulder blade and deep neck work. Never lock out the elbows.",
    cadence: "weekly",
    weeklyTarget: 3,
    durationMin: 12,
    phase: 1,
    exercises: [
      {
        name: "Gentle Supine Chin Nods",
        cue: "On your back with a small folded towel under your head, make a tiny yes nod without lifting your head off the towel to wake the deep front neck flexors. Hold 3 seconds.",
        sets: 2,
        reps: 8,
        holdSeconds: 3,
        unit: "reps",
        perSide: false,
      },
      {
        name: "Incline Scapula Push-Ups",
        cue: "Hands on a counter or sturdy table with a tiny micro-bend in your elbows. Never lock out. Glide the shoulder blades slightly together, then push smoothly away.",
        sets: 2,
        reps: 10,
        holdSeconds: 0,
        unit: "reps",
        perSide: false,
      },
      {
        name: "Wall Slides with Front Press",
        cue: "Forearms on a wall, gentle forward press to wrap the shoulder blades around the ribs. Exhale as you slide up only within a relaxed, numbness-free range.",
        sets: 2,
        reps: 8,
        holdSeconds: 0,
        unit: "reps",
        perSide: false,
      },
    ],
  },
  {
    slug: PHASE2_SLUG,
    name: "Structural Strength",
    description:
      "2–3 times a week. Progressive loading in neutral alignment once Phase 1 feels solid. Soft joints, no end-range lockouts.",
    cadence: "weekly",
    weeklyTarget: 3,
    durationMin: 28,
    phase: 2,
    exercises: [
      {
        name: "Soft-Knee Romanian Deadlift",
        cue: "Unlock knees ~5% (never lock back), hinge hips straight back keeping pelvis level and low back neutral.",
        sets: 3,
        reps: 8,
        repMax: 10,
        holdSeconds: 0,
        unit: "reps",
        perSide: false,
        tracksLoad: true,
      },
      {
        name: "Supported Mid-Range Split Squat",
        cue: "Lightly hold a bench or doorframe for stability, stay in a smooth mid-range so your hip never pops or clicks.",
        sets: 3,
        reps: 8,
        holdSeconds: 0,
        unit: "reps",
        perSide: true,
        tracksLoad: true,
      },
      {
        name: "Pallof Press (Anti-Rotation Core)",
        cue: "Soft knees, tailbone gently tucked, press band straight out without letting your torso twist or low back arch.",
        sets: 3,
        reps: 10,
        holdSeconds: 2,
        unit: "reps",
        perSide: true,
        tracksLoad: true,
      },
      {
        name: "Controlled Dumbbell or Band Row",
        cue: "Pull elbows toward hips with a 1-sec pause; keep upper traps relaxed and neck long (zero shrugging or forward head).",
        sets: 3,
        reps: 10,
        repMax: 12,
        holdSeconds: 1,
        unit: "reps",
        perSide: false,
        tracksLoad: true,
      },
      {
        name: "Long-Lever Glute Bridge (or Hamstring Walkout)",
        cue: "Start in a posterior-tilt bridge with heels further out than normal; lift only to a straight line so hamstrings and glutes do the work.",
        sets: 3,
        reps: 8,
        holdSeconds: 0,
        unit: "reps",
        perSide: false,
        tracksLoad: true,
      },
      {
        name: WALL_PRESS_NAME,
        cue: "Stand sideways next to a wall with a soft micro-bent standing knee; press the outside of your bent inner knee/thigh gently into the wall while keeping your pelvis level and ribs stacked — builds glute-medius & hip-socket stability for running and tennis. Stop if you feel any hip clicking, popping, or pinching.",
        sets: 2,
        reps: 1,
        repMax: 30,
        holdSeconds: 20,
        unit: "hold",
        perSide: true,
      },
    ],
  },
  {
    slug: AIRPLANE_SLUG,
    name: "APT Airplane",
    description:
      "About 8 minutes. Seat-friendly APT drills for travel: pelvic tilts, heel-drag glute squeezes, and a tray-table serratus reach. Mid-range only.",
    cadence: "daily",
    weeklyTarget: 7,
    durationMin: 8,
    phase: 1,
    exercises: [
      {
        name: "Seated Pelvic Tilt & Rib-Stack Exhales",
        cue: "Sit tall on sit bones, feet flat, lightly pull heels back into the floor for a gentle hamstring hum, exhale long and slow to stack ribs over pelvis.",
        sets: 2,
        reps: 6,
        repMax: 8,
        holdSeconds: 0,
        unit: "breaths",
        perSide: false,
      },
      {
        name: "Seated Heel-Drag Glute Squeezes",
        cue: "Press heels lightly down and back into the floor while gently squeezing glutes without arching the lower back.",
        sets: 2,
        reps: 10,
        holdSeconds: 5,
        unit: "reps",
        perSide: false,
      },
      {
        name: "Seated Serratus Tray-Table Reach",
        cue: "Rest forearms lightly on the tray table or thighs, smoothly slide shoulder blades forward (protraction) with soft elbows and a relaxed neck (no shrugging).",
        sets: 2,
        reps: 8,
        repMax: 10,
        holdSeconds: 0,
        unit: "reps",
        perSide: false,
      },
    ],
  },
  {
    slug: GOATA_SLUG,
    name: "Daily GOATA Recode",
    description:
      "2–3 minutes. Hypermobility-safe GOATA groundwork: supported child rockers and a back-chain stance hold. Mid-range only.",
    cadence: "daily",
    weeklyTarget: 7,
    durationMin: 3,
    phase: 3,
    exercises: [
      {
        name: "Supported GOATA Child Rockers",
        cue: "Hands out in front on the floor for support, knees aligned, heels slightly out; rock hips slowly back keeping hips behind the ribcage to load the back chain. Stay mid-range; stop if any hip clicks/pops or pinches.",
        sets: 2,
        reps: 15,
        repMax: 20,
        holdSeconds: 0,
        unit: "reps",
        perSide: false,
      },
      {
        name: "Standing Back-Chain Stance Hold",
        cue: "Soft micro-bent knees (never locked back), weight on the outside edge of the foot (4th–5th toes), slight controlled hip hinge, tall neutral spine and neck.",
        sets: 2,
        reps: 1,
        holdSeconds: 30,
        unit: "hold",
        perSide: true,
      },
    ],
  },
];
