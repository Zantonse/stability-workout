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
export const AIRPLANE_GOATA_DRILLS = [
  "Seated Outside-Edge Foot Presses",
  "Standing Back-Chain Stance Hold",
] as const;
export const AIRPLANE_NECK_DRILL = "Seated Headrest Neck Nod";
export const AIRPLANE_ADDED_DRILLS = [
  "Seated Soft-Knee Quad Set",
  "Seated Heel-Raise Calf Press",
  "Seated Outward Knee Press",
  ...AIRPLANE_GOATA_DRILLS,
  AIRPLANE_NECK_DRILL,
] as const;
export const PT_CLEARANCE_NOTE =
  "Ask your hypermobility PT to clear gentle deep neck flexor / lower-trap work before adding direct neck drills (given prone-extension numbness).";
export const GOATA_SAFETY =
  "Hypermobility-safe GOATA groundwork — mid-range only. Skip deep passive bow hip stretches and fast single-knee cornering/kickouts; stop immediately if you feel hip popping, pinching, or tingling.";

export const DRILL_BENEFITS: Record<string, string> = {
  "90/90 Hamstring Tilt Breathing":
    "The hamstrings gently tuck the pelvis so it is less tipped forward, and the slow exhale helps the ribs settle over the pelvis. This is a small positioning drill, not a hard stretch.",
  "Posterior-Tilt Glute Bridges":
    "The glutes and hamstrings lift the hips while the pelvis stays slightly tucked. That teaches those muscles to hold the pelvis, so the lower back does not have to arch to do the work.",
  "Short-Range Heel Marches":
    "Small heel lifts ask the trunk and hips to keep the pelvis quiet while the legs move. The short range builds control without pushing the hip to the end of its motion.",
  "Standing Soft-Knee Check":
    "Knees locked backward tend to tip the pelvis forward. Softening them a little lets the pelvis settle closer to neutral while you stand.",
  "Gentle Supine Chin Nods":
    "A tiny nod wakes the deep front neck muscles that help the head sit over the shoulders. The range stays small, with no neck extension.",
  "Incline Scapula Push-Ups":
    "Moving the shoulder blades around the ribs builds scapular control, so the shoulders can stay steady. The elbows keep a soft bend and never lock out.",
  "Wall Slides with Front Press":
    "The gentle forward press helps the shoulder blades wrap and glide on the ribs. That supports scapular control in a relaxed, mid-range reach.",
  "Soft-Knee Romanian Deadlift":
    "A soft-knee hip hinge loads the hamstrings and glutes while the pelvis stays level. Those back-side muscles help keep the pelvis from tipping forward, without locking the knees.",
  "Supported Mid-Range Split Squat":
    "A supported split squat builds leg strength and knee control in a smooth mid-range. The hold keeps the hip from dropping into a deep, end-range position.",
  "Pallof Press (Anti-Rotation Core)":
    "Pressing the band straight out trains the trunk to resist twisting. The ribs and pelvis stay stacked, so the lower back does not have to arch or rotate to hold you steady.",
  "Controlled Dumbbell or Band Row":
    "The row asks the shoulder blades to move back with the neck long and the upper traps quiet. That builds scapular control without shrugging.",
  "Long-Lever Glute Bridge (or Hamstring Walkout)":
    "With the heels farther out, the hamstrings and glutes do more of the lift. Those muscles help hold the pelvis from tipping forward, as long as the lower back stays from arching.",
  "Wall-Press Lateral Hip Isometric":
    "A gentle press into the wall wakes the side-hip muscles that keep the pelvis level and the knee steady. That support matters for walking, running, and tennis, with the standing knee kept soft.",
  "Seated Pelvic Tilt & Rib-Stack Exhales":
    "This is a positioning and breathing drill. A long exhale and a gentle pelvic tuck stack the ribs over the pelvis, so the pelvis is less tipped forward. It is not mainly a glute exercise.",
  "Seated Heel-Drag Glute Squeezes":
    "This is a muscle drill. Lightly dragging the heels back turns on the hamstrings and glutes, which help hold the pelvis from tipping forward. The cue to avoid arching keeps the lower back from doing the work.",
  "Seated Serratus Tray-Table Reach":
    "Sliding the shoulder blades forward wakes the serratus, a muscle that helps the shoulder blades sit and move cleanly on the ribs. The neck stays relaxed, with no shrug.",
  "Seated Soft-Knee Quad Set":
    "A gentle thigh squeeze with the knee softly bent builds quiet knee support. The knee stays out of a locked-straight position.",
  "Seated Heel-Raise Calf Press":
    "A small heel lift holds the calves on, which helps the lower leg stay steady. The knees stay soft, and the lift stays small.",
  "Seated Outward Knee Press":
    "A light outward press wakes the side-hip muscles that keep the knees from collapsing inward. Both knees stay soft, and the pelvis stays quiet.",
  "Seated Outside-Edge Foot Presses":
    "Loading the outside edge of the feet and the 4th and 5th toes gives the legs a steadier base. That helps the knees and hips stay from rolling inward.",
  "Standing Back-Chain Stance Hold":
    "Standing with soft knees and weight on the outside of the feet loads the back of the legs and hips, the back chain. The spine stays tall and neutral, and the knees never lock back.",
  "Supported GOATA Child Rockers":
    "The slow supported rock loads the back of the hips and legs, the back chain, in a mid-range. It builds that support without a deep passive stretch.",
  "Seated Headrest Neck Nod":
    "This is a gentle deep neck flexor drill. A tiny supported nod wakes the deep muscles at the front of the neck, which can ease tightness at the base of the neck without tipping the head back or loading the neck.",
};

export function drillBenefit(name: string | undefined) {
  if (!name) return "";
  return DRILL_BENEFITS[name] ?? "";
}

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
      "About 15 minutes. Seat-friendly APT drills for travel, plus quiet knee and leg isometrics and two GOATA airplane drills. Mid-range only.",
    cadence: "daily",
    weeklyTarget: 7,
    durationMin: 15,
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
      {
        name: "Seated Soft-Knee Quad Set",
        cue: "Sit tall with the knee softly bent, never locked straight. Gently tighten the front of the thigh and hold, then soften. Stop if the knee pinches or the joint wants to snap straight.",
        sets: 2,
        reps: 1,
        holdSeconds: 20,
        unit: "hold",
        perSide: true,
      },
      {
        name: "Seated Heel-Raise Calf Press",
        cue: "Keep the balls of the feet on the floor and lift the heels only a little. Hold that quiet calf press without pointing hard or locking the knees.",
        sets: 2,
        reps: 1,
        holdSeconds: 20,
        unit: "hold",
        perSide: false,
      },
      {
        name: "Seated Outward Knee Press",
        cue: "Place the hands or a rolled jacket outside the knees. Press the knees gently outward into that light resistance, keeping both knees soft and the pelvis quiet.",
        sets: 2,
        reps: 1,
        holdSeconds: 20,
        unit: "hold",
        perSide: false,
      },
      {
        name: "Seated Outside-Edge Foot Presses",
        cue: "Sit tall and gently load the 4th and 5th toes and the outside edge of both feet into the floor. Keep the knees soft and the pressure quiet.",
        sets: 2,
        reps: 1,
        holdSeconds: 30,
        unit: "hold",
        perSide: false,
      },
      {
        name: "Standing Back-Chain Stance Hold",
        cue: "When you can stand near the galley: soft micro-bent knees, never locked back, weight on the outside edge of the foot, tall neutral spine and neck. Hold 30 seconds per side.",
        sets: 2,
        reps: 1,
        holdSeconds: 30,
        unit: "hold",
        perSide: true,
      },
      {
        name: AIRPLANE_NECK_DRILL,
        cue: "Sit tall with the back of your head resting lightly on the headrest and your eyes level. Make a small \"yes\" nod, as if gently lengthening the back of your neck, and hold about 5 seconds while breathing. Do not press your head back into the seat, look up, or tuck your chin hard. Stop if you feel tingling, numbness, or nerve pain. Keep it tiny and supported.",
        sets: 2,
        reps: 8,
        holdSeconds: 5,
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
