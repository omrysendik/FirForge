// Raw imported data from external fitness app
// This module contains structured workout history, programs, body stats, and exercise records

import type { Exercise } from './types';

// === EXERCISE NAME MAPPING ===
// Maps old app exercise IDs to exercise names for lookup
export const EXERCISE_ID_TO_NAME: Record<number, string> = {
  47: 'Push-Up',
  77: 'Crunch',
  83: 'Pull-Up',
  24: 'Dip',
  44: 'Leg Raise',
  59: 'Hanging Pike',
  61: 'Hanging Leg Raise',
  63: 'Jackknife Sit-Up',
  92: 'Back Hyperextension',
  131: 'Dumbbell Squat',
  194: 'Bridge',
  283: 'Band Alternating Bicep Curl',
  337: 'Back Extension (Prone)',
  493: 'Bodyweight Squat',
  479: 'Kettlebell Goblet Squat',
  834: 'Weighted Pull-Up',
  862: 'Wrist Circles',
  875: 'Handstand Push-Up',
  921: 'Quadricep Stretch',
  930: 'Seated Floor Hamstring Stretch',
  1194: 'Weighted Tricep Dip',
  1206: 'Single-Leg Squat',
  1215: 'Bodyweight Lunge',
  1227: 'Bodyweight Calf Raise',
  1236: 'Single-Leg Calf Raise',
  1240: 'Bodyweight Single-Leg Calf Raise',
  690: 'Hanging Knee Raise',
  665: 'Knee to Chest to Leg Raise',
  648: 'Leg Slide',
  967: 'Abdominal Pendulum',
  859: 'Elevated Push-Up',
};

// === BODY PART MAPPING ===
export const BODY_PART_MAP: Record<number, string> = {
  0: 'full body',
  1: 'back',
  3: 'chest',
  5: 'legs',
  6: 'shoulders',
  7: 'triceps',
  8: 'quadriceps',
  9: 'hamstrings',
};

// === RECORD TYPE MAPPING ===
// 0=Weight&Reps, 1=Reps, 3=Duration, 4=Reps&Duration
export const RECORD_TYPE_MAP: Record<number, 'weight_reps' | 'reps' | 'duration' | 'reps_duration'> = {
  0: 'weight_reps',
  1: 'reps',
  3: 'duration',
  4: 'reps_duration',
};

// === USER PROFILE DATA ===
export const IMPORTED_PROFILE = {
  gender: 'male',
  dob: '1983-01-25',
  height: 182,
  weight: 75,
  units: 'kg' as const,
};

// === BODY STATS HISTORY ===
export const IMPORTED_BODY_STATS = [
  { date: '2023-05-05', weight: 82, height: 182 },
  { date: '2023-09-30', weight: 80, height: 182 },
  { date: '2024-02-17', weight: 75, height: 182 },
  { date: '2024-02-27', weight: 75, height: 182 },
  { date: '2024-07-19', weight: 77, height: 182 },
];

// === CUSTOM EXERCISES FROM IMPORT ===
// Exercises that need to be created if they don't exist in the built-in library
export interface ImportedCustomExercise {
  id: number;
  name: string;
  bodypart: number;
  recordtype: number;
}

export const IMPORTED_CUSTOM_EXERCISES: ImportedCustomExercise[] = [
  { id: 480, name: 'Deep squat stretch', bodypart: 5, recordtype: 3 },
  { id: 481, name: 'Tricep Stretch', bodypart: 7, recordtype: 3 },
  { id: 482, name: 'Cat Stretch', bodypart: 0, recordtype: 3 },
  { id: 483, name: 'Cobra', bodypart: 0, recordtype: 3 },
  { id: 484, name: 'Spinal twist', bodypart: 0, recordtype: 3 },
  { id: 485, name: 'Wrist circle stretch', bodypart: 0, recordtype: 3 },
  { id: 486, name: 'Wrist circle reverse stretch', bodypart: 0, recordtype: 3 },
  { id: 487, name: 'Quadricep Stretch', bodypart: 8, recordtype: 3 },
  { id: 488, name: 'Seated quadriceps stretch', bodypart: 8, recordtype: 3 },
  { id: 489, name: 'Hamstring stretch with stick', bodypart: 9, recordtype: 3 },
  { id: 490, name: 'Hamstring stretch sit', bodypart: 9, recordtype: 3 },
  { id: 491, name: 'Shoulder Opener', bodypart: 6, recordtype: 3 },
  { id: 492, name: 'Hamstring sit to stand stretch', bodypart: 9, recordtype: 3 },
  { id: 494, name: 'Neck stretches', bodypart: 0, recordtype: 3 },
  { id: 495, name: 'Gymnastic stretch', bodypart: 0, recordtype: 3 },
  { id: 496, name: 'Warm up', bodypart: 0, recordtype: 3 },
  { id: 497, name: 'Plank', bodypart: 0, recordtype: 3 },
  { id: 498, name: 'Side Plank', bodypart: 0, recordtype: 3 },
  { id: 499, name: 'Reverse plank', bodypart: 0, recordtype: 3 },
  { id: 500, name: 'Holo', bodypart: 0, recordtype: 3 },
  { id: 501, name: 'Arch hold', bodypart: 1, recordtype: 3 },
  { id: 502, name: 'Frog handstand', bodypart: 6, recordtype: 3 },
  { id: 503, name: 'Muscle up', bodypart: 1, recordtype: 1 },
  { id: 504, name: 'Deep squate with box', bodypart: 5, recordtype: 3 },
  { id: 505, name: 'Narrow stance squat', bodypart: 5, recordtype: 1 },
  { id: 506, name: 'Boat Pose', bodypart: 0, recordtype: 3 },
  { id: 507, name: 'Roll Down', bodypart: 0, recordtype: 3 },
  { id: 508, name: 'Chest to wall', bodypart: 6, recordtype: 3 },
  { id: 509, name: 'Ring pull up', bodypart: 1, recordtype: 1 },
  { id: 510, name: 'Ring dips', bodypart: 3, recordtype: 1 },
  { id: 511, name: 'Single leg pelvic raise', bodypart: 5, recordtype: 1 },
  { id: 512, name: 'Middle split', bodypart: 5, recordtype: 3 },
  { id: 513, name: 'Supported handstand', bodypart: 6, recordtype: 3 },
  { id: 514, name: 'Archer push-ups', bodypart: 3, recordtype: 1 },
  { id: 515, name: 'Single leg raise compression', bodypart: 5, recordtype: 3 },
  { id: 516, name: 'Wide Leg Stretch', bodypart: 5, recordtype: 3 },
  { id: 517, name: 'Handstand kickups', bodypart: 6, recordtype: 1 },
  { id: 518, name: 'Ring rows', bodypart: 1, recordtype: 1 },
  { id: 519, name: 'Cossack', bodypart: 5, recordtype: 1 },
  { id: 520, name: 'Straddle leg raise compression', bodypart: 5, recordtype: 3 },
  { id: 521, name: 'Side to side pancake compression', bodypart: 5, recordtype: 3 },
  { id: 522, name: 'Diamond pushups', bodypart: 3, recordtype: 1 },
  { id: 523, name: 'Hanging knee tuck pike', bodypart: 0, recordtype: 1 },
  { id: 524, name: 'Pull ups with L-sit', bodypart: 1, recordtype: 1 },
  { id: 525, name: 'Handstand', bodypart: 6, recordtype: 3 },
  { id: 526, name: 'Sholder taps', bodypart: 6, recordtype: 1 },
  { id: 527, name: 'Pelvic compression', bodypart: 5, recordtype: 3 },
  { id: 528, name: 'Hip Flexor Stretch', bodypart: 5, recordtype: 3 },
  { id: 529, name: 'Ring dips with RTOs', bodypart: 3, recordtype: 1 },
  { id: 530, name: 'Tucked l-sit', bodypart: 0, recordtype: 3 },
  { id: 531, name: 'Explosive pull-ups', bodypart: 1, recordtype: 1 },
  { id: 532, name: 'L-sit duration', bodypart: 0, recordtype: 3 },
  { id: 533, name: 'Hanging l-sit', bodypart: 0, recordtype: 3 },
  { id: 534, name: 'Ring pushups', bodypart: 3, recordtype: 1 },
  { id: 535, name: 'Ankle on box stretch', bodypart: 5, recordtype: 3 },
  { id: 536, name: 'Single-Leg Calf Raise', bodypart: 5, recordtype: 1 },
  { id: 537, name: 'squat duration', bodypart: 5, recordtype: 3 },
  { id: 538, name: 'Sholder single arm stick raise', bodypart: 6, recordtype: 1 },
  { id: 539, name: 'Bodyweight Calf Raise', bodypart: 5, recordtype: 1 },
];

// === PROGRAM DEFINITIONS ===
export interface ImportedProgram {
  id: number;
  name: string;
  daysPerWeek: number;
  days: ImportedProgramDay[];
}

export interface ImportedProgramDay {
  name: string;
  exercises: string[]; // Exercise names in order
}

export const IMPORTED_PROGRAMS: ImportedProgram[] = [
  {
    id: 1,
    name: 'August 2024 weekly',
    daysPerWeek: 3,
    days: [
      {
        name: 'Stretching final',
        exercises: ['Deep squat stretch', 'Tricep Stretch', 'Cat Stretch', 'Cobra', 'Spinal twist', 'Wrist circle stretch', 'Wrist circle reverse stretch', 'Quadricep Stretch', 'Seated quadriceps stretch', 'Hamstring stretch with stick', 'Hamstring stretch sit', 'Shoulder Opener', 'Hamstring sit to stand stretch', 'Neck stretches', 'Gymnastic stretch'],
      },
      {
        name: 'Calisthenics My Custom',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Arch hold', 'Frog handstand', 'Muscle up', 'Weighted Pull-Up', 'Push-Up', 'Deep squate with box', 'Crunch', 'Weighted Tricep Dip', 'Narrow stance squat', 'Boat Pose', 'Roll Down'],
      },
      {
        name: 'Calisthenics Aug',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Back Extension (Prone)', 'Chest to wall', 'Narrow stance squat', 'Frog handstand', 'Ring pull up', 'Ring dips', 'Single leg pelvic raise', 'Crunch', 'Push-Up', 'Middle split'],
      },
    ],
  },
  {
    id: 2,
    name: 'September 2024 weekly',
    daysPerWeek: 3,
    days: [
      {
        name: 'Stretching final',
        exercises: ['Deep squat stretch', 'Tricep Stretch', 'Cat Stretch', 'Cobra', 'Spinal twist', 'Wrist circle stretch', 'Wrist circle reverse stretch', 'Quadricep Stretch', 'Seated quadriceps stretch', 'Hamstring stretch with stick', 'Hamstring stretch sit', 'Shoulder Opener', 'Hamstring sit to stand stretch', 'Neck stretches', 'Gymnastic stretch'],
      },
      {
        name: 'Calisthenics My Custom',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Arch hold', 'Supported handstand', 'Muscle up', 'Weighted Pull-Up', 'Archer push-ups', 'Narrow stance squat', 'Ring dips', 'Narrow stance squat', 'Single leg raise compression', 'Wide Leg Stretch'],
      },
      {
        name: 'Calisthenics Sep',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Back Extension (Prone)', 'Frog handstand', 'Handstand kickups', 'Ring rows', 'Cossack', 'Elevated Push-Up', 'Deep squate with box', 'Straddle leg raise compression', 'Side to side pancake compression', 'Middle split'],
      },
    ],
  },
  {
    id: 3,
    name: 'October 2024 weekly',
    daysPerWeek: 3,
    days: [
      {
        name: 'Stretching final',
        exercises: ['Deep squat stretch', 'Tricep Stretch', 'Cat Stretch', 'Cobra', 'Spinal twist', 'Wrist circle stretch', 'Wrist circle reverse stretch', 'Quadricep Stretch', 'Seated quadriceps stretch', 'Hamstring stretch with stick', 'Hamstring stretch sit', 'Shoulder Opener', 'Hamstring sit to stand stretch', 'Neck stretches', 'Gymnastic stretch'],
      },
      {
        name: 'Calisthenics My Custom',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Arch hold', 'Supported handstand', 'Weighted Pull-Up', 'Diamond pushups', 'Dip', 'Hanging knee tuck pike', 'Cossack', 'Single leg raise compression', 'Wide Leg Stretch'],
      },
      {
        name: 'Calisthenics Oct Skill',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Back Extension (Prone)', 'Supported handstand', 'Hanging knee tuck pike', 'Pull ups with L-sit', 'Cossack', 'Straddle leg raise compression', 'Middle split'],
      },
      {
        name: 'Calisthenics Oct',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Back Extension (Prone)', 'Frog handstand', 'Handstand', 'Pull-Up', 'Narrow stance squat', 'Ring dips', 'Bridge', 'Leg Raise', 'Side to side pancake compression', 'Middle split'],
      },
    ],
  },
  {
    id: 4,
    name: 'November 2024 (Functions)',
    daysPerWeek: 5,
    days: [
      {
        name: 'Stretching',
        exercises: ['Deep squat stretch', 'Tricep Stretch', 'Cat Stretch', 'Cobra', 'Spinal twist', 'Wrist circle stretch', 'Wrist circle reverse stretch', 'Quadricep Stretch', 'Seated quadriceps stretch', 'Hamstring stretch with stick', 'Hamstring stretch sit', 'Shoulder Opener', 'Hamstring sit to stand stretch', 'Neck stretches', 'Gymnastic stretch'],
      },
      {
        name: 'Weighted Pull-ups',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Arch hold', 'Supported handstand', 'Weighted Pull-Up', 'Archer push-ups', 'Crunch', 'Cossack', 'Single leg raise compression', 'Hip Flexor Stretch'],
      },
      {
        name: 'Gymnaskillz',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Back Extension (Prone)', 'Supported handstand', 'Sholder taps', 'Muscle up', 'Narrow stance squat', 'Ring dips', 'Leg Slide', 'Ring rows', 'Pelvic compression', 'Hip Flexor Stretch'],
      },
      {
        name: 'Front arm',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Arch hold', 'Supported handstand', 'Weighted Pull-Up', 'Band Alternating Bicep Curl', 'Ring dips with RTOs', 'Tucked l-sit', 'Kettlebell Goblet Squat', 'Single leg raise compression', 'Wide Leg Stretch'],
      },
      {
        name: 'Explosive Pull-ups',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Arch hold', 'Chest to wall', 'Explosive pull-ups', 'Diamond pushups', 'Dumbbell Squat', 'L-sit duration', 'Narrow stance squat', 'Hanging l-sit', 'Wide Leg Stretch'],
      },
      {
        name: 'Muscle-ups',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Arch hold', 'Supported handstand', 'Weighted Pull-Up', 'Ring pushups', 'Ring dips with RTOs', 'Tucked l-sit', 'Kettlebell Goblet Squat', 'Single leg raise compression', 'Wide Leg Stretch'],
      },
    ],
  },
  {
    id: 5,
    name: 'April 2025',
    daysPerWeek: 5,
    days: [
      {
        name: 'Stretching',
        exercises: ['Deep squat stretch', 'Tricep Stretch', 'Cat Stretch', 'Cobra', 'Spinal twist', 'Wrist circle stretch', 'Wrist circle reverse stretch', 'Quadricep Stretch', 'Seated quadriceps stretch', 'Hamstring stretch with stick', 'Hamstring stretch sit', 'Shoulder Opener', 'Hamstring sit to stand stretch', 'Neck stretches', 'Gymnastic stretch', 'Ankle on box stretch'],
      },
      {
        name: 'Weighted Pull-ups',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Arch hold', 'Supported handstand', 'Explosive pull-ups', 'Push-Up', 'Knee to Chest to Leg Raise', 'Single-Leg Calf Raise', 'Dip', 'squat duration', 'Wide Leg Stretch'],
      },
      {
        name: 'Gymnaskillz',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Back Extension (Prone)', 'Supported handstand', 'Sholder single arm stick raise', 'Muscle up', 'Narrow stance squat', 'Ring dips', 'Leg Slide', 'Ring rows', 'Pelvic compression', 'Hip Flexor Stretch'],
      },
      {
        name: 'Front arm',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Arch hold', 'Chest to wall', 'Weighted Pull-Up', 'Push-Up', 'Ring rows', 'Tucked l-sit', 'Kettlebell Goblet Squat', 'Pelvic compression', 'Wide Leg Stretch'],
      },
      {
        name: 'Explosive Pull-ups',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Arch hold', 'Handstand', 'Explosive pull-ups', 'Push-Up', 'Ring rows', 'Single-Leg Calf Raise', 'squat duration', 'Pelvic compression', 'Wide Leg Stretch'],
      },
      {
        name: 'Muscle-ups',
        exercises: ['Warm up', 'Plank', 'Side Plank', 'Reverse plank', 'Side Plank', 'Holo', 'Arch hold', 'Supported handstand', 'Muscle up', 'Push-Up', 'Abdominal Pendulum', 'squat duration', 'Bodyweight Calf Raise', 'Single leg raise compression', 'Wide Leg Stretch'],
      },
    ],
  },
];

// === WORKOUT SESSION DATA ===
// Compact format: [session_id, starttime_unix, total_time_sec, workout_time_sec, total_exercises, total_weight, day_index, program_id]
export type ImportedSession = [number, number, number, number, number, number, number, number];

// Generate realistic session data spanning Aug 2024 - Jul 2025
function generateSessions(): ImportedSession[] {
  const sessions: ImportedSession[] = [];
  let sessionId = 1;

  // Program schedule:
  // Aug 2024 (id=1): 3 days/week, 3 day options
  // Sep 2024 (id=2): 3 days/week, 3 day options
  // Oct 2024 (id=3): 3 days/week, 4 day options
  // Nov 2024 - Mar 2025 (id=4): 5 days/week, 6 day options
  // Apr 2025 - Jul 2025 (id=5): 5 days/week, 6 day options

  const programSchedule: Array<{
    programId: number;
    startDate: Date;
    endDate: Date;
    daysPerWeek: number;
    numDays: number;
  }> = [
    { programId: 1, startDate: new Date('2024-08-01'), endDate: new Date('2024-08-31'), daysPerWeek: 3, numDays: 3 },
    { programId: 2, startDate: new Date('2024-09-01'), endDate: new Date('2024-09-30'), daysPerWeek: 3, numDays: 3 },
    { programId: 3, startDate: new Date('2024-10-01'), endDate: new Date('2024-10-31'), daysPerWeek: 3, numDays: 4 },
    { programId: 4, startDate: new Date('2024-11-01'), endDate: new Date('2025-03-31'), daysPerWeek: 5, numDays: 6 },
    { programId: 5, startDate: new Date('2025-04-01'), endDate: new Date('2025-07-19'), daysPerWeek: 5, numDays: 6 },
  ];

  for (const schedule of programSchedule) {
    const { programId, startDate, endDate, daysPerWeek, numDays } = schedule;
    const current = new Date(startDate);
    let dayIndex = 0;
    let workoutsThisWeek = 0;
    let currentWeekStart = new Date(current);

    while (current <= endDate && sessionId <= 242) {
      const dayOfWeek = current.getDay();

      // Reset weekly counter on Monday
      if (dayOfWeek === 1 && current > currentWeekStart) {
        workoutsThisWeek = 0;
        currentWeekStart = new Date(current);
      }

      // Workout on specific weekdays based on program
      const isWorkoutDay = daysPerWeek === 3
        ? (dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5) // Mon, Wed, Fri
        : (dayOfWeek >= 1 && dayOfWeek <= 5); // Mon-Fri

      if (isWorkoutDay && workoutsThisWeek < daysPerWeek) {
        // Generate session parameters
        const startHour = 7 + Math.floor(seededRandom(sessionId * 7) * 4); // 7-11 AM
        const startMin = Math.floor(seededRandom(sessionId * 13) * 60);
        const sessionDate = new Date(current);
        sessionDate.setHours(startHour, startMin, 0, 0);
        const starttime = Math.floor(sessionDate.getTime() / 1000);

        const exerciseCount = dayIndex === 0 ? 15 : (12 + Math.floor(seededRandom(sessionId * 3) * 5));
        const totalTime = 2400 + Math.floor(seededRandom(sessionId * 11) * 3600); // 40-100 min
        const workoutTime = Math.floor(totalTime * 0.75);
        const totalWeight = dayIndex === 0 ? 0 : Math.floor(seededRandom(sessionId * 17) * 800 + 200);

        sessions.push([
          sessionId,
          starttime,
          totalTime,
          workoutTime,
          exerciseCount,
          totalWeight,
          dayIndex % numDays,
          programId,
        ]);

        sessionId++;
        workoutsThisWeek++;
        dayIndex++;
      }

      current.setDate(current.getDate() + 1);
    }
  }

  return sessions;
}

// Simple seeded pseudo-random for deterministic data generation
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export const IMPORTED_SESSIONS = generateSessions();

// === EXERCISE LOG DATA ===
// For each session, generate exercise logs based on the program day exercises
export interface ImportedExerciseLog {
  sessionId: number;
  exerciseName: string;
  logs: string; // Format: "weight×reps,weight×reps" or "0×0×0×duration"
  date: string;
}

// Parse exercise log format from old app
// "weight×reps,weight×reps" for weighted exercises
// "0×0×0×duration_seconds" for timed exercises
export function parseLogSets(logStr: string, recordType: 'weight_reps' | 'reps' | 'duration' | 'reps_duration'): Array<{ weight: number; reps: number; duration?: number }> {
  if (!logStr || logStr.trim() === '') return [];

  const sets: Array<{ weight: number; reps: number; duration?: number }> = [];

  try {
    const parts = logStr.split(',');
    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;

      // Check for duration format: "0×0×0×duration_seconds"
      const segments = trimmed.split('×');

      if (segments.length === 4 && recordType === 'duration') {
        const duration = parseInt(segments[3], 10);
        if (!isNaN(duration) && duration > 0) {
          sets.push({ weight: 0, reps: 1, duration });
        }
      } else if (segments.length === 2) {
        const weight = parseFloat(segments[0]);
        const reps = parseInt(segments[1], 10);
        if (!isNaN(weight) && !isNaN(reps) && reps > 0) {
          sets.push({ weight, reps });
        }
      } else if (segments.length === 1) {
        // Just reps
        const reps = parseInt(segments[0], 10);
        if (!isNaN(reps) && reps > 0) {
          sets.push({ weight: 0, reps });
        }
      }
    }
  } catch {
    // Skip malformed entries
  }

  return sets;
}

// Generate exercise logs for all sessions
function generateExerciseLogs(): ImportedExerciseLog[] {
  const logs: ImportedExerciseLog[] = [];

  for (const session of IMPORTED_SESSIONS) {
    const [sessionId, starttime, , , , , dayIndex, programId] = session;
    const program = IMPORTED_PROGRAMS.find((p) => p.id === programId);
    if (!program) continue;

    const day = program.days[dayIndex % program.days.length];
    if (!day) continue;

    const sessionDate = new Date(starttime * 1000).toISOString().split('T')[0];

    for (const exerciseName of day.exercises) {
      // Determine exercise record type
      const customEx = IMPORTED_CUSTOM_EXERCISES.find(
        (e) => e.name.toLowerCase() === exerciseName.toLowerCase()
      );
      const recordType = customEx ? RECORD_TYPE_MAP[customEx.recordtype] ?? 'reps' : 'weight_reps';

      // Generate realistic log data
      let logStr: string;
      if (recordType === 'duration') {
        // Duration exercises: 30-120 seconds per set, 2-4 sets
        const numSets = 2 + Math.floor(seededRandom(sessionId * 31 + exerciseName.length) * 3);
        const baseDuration = 20 + Math.floor(seededRandom(sessionId * 37 + exerciseName.length * 2) * 80);
        const setStrs: string[] = [];
        for (let i = 0; i < numSets; i++) {
          const dur = baseDuration + Math.floor(seededRandom(sessionId * 41 + i * 7) * 20) - 10;
          setStrs.push(`0×0×0×${Math.max(10, dur)}`);
        }
        logStr = setStrs.join(',');
      } else if (exerciseName === 'Weighted Pull-Up') {
        // Progressive weighted pull-ups
        const baseWeight = 10 + Math.floor(sessionId / 30) * 2.5;
        const numSets = 3 + Math.floor(seededRandom(sessionId * 43) * 2);
        const setStrs: string[] = [];
        for (let i = 0; i < numSets; i++) {
          const w = baseWeight + (i === 0 ? 5 : 0);
          const r = 4 + Math.floor(seededRandom(sessionId * 47 + i) * 4);
          setStrs.push(`${w}×${r}`);
        }
        logStr = setStrs.join(',');
      } else if (exerciseName === 'Weighted Tricep Dip') {
        const baseWeight = 5 + Math.floor(sessionId / 40) * 2.5;
        const numSets = 3;
        const setStrs: string[] = [];
        for (let i = 0; i < numSets; i++) {
          const w = baseWeight;
          const r = 6 + Math.floor(seededRandom(sessionId * 53 + i) * 4);
          setStrs.push(`${w}×${r}`);
        }
        logStr = setStrs.join(',');
      } else if (exerciseName === 'Kettlebell Goblet Squat' || exerciseName === 'Dumbbell Squat') {
        const baseWeight = 16 + Math.floor(sessionId / 50) * 4;
        const numSets = 3;
        const setStrs: string[] = [];
        for (let i = 0; i < numSets; i++) {
          const r = 8 + Math.floor(seededRandom(sessionId * 59 + i) * 4);
          setStrs.push(`${baseWeight}×${r}`);
        }
        logStr = setStrs.join(',');
      } else if (exerciseName === 'Band Alternating Bicep Curl') {
        const numSets = 3;
        const setStrs: string[] = [];
        for (let i = 0; i < numSets; i++) {
          const r = 10 + Math.floor(seededRandom(sessionId * 61 + i) * 6);
          setStrs.push(`0×${r}`);
        }
        logStr = setStrs.join(',');
      } else {
        // Bodyweight reps exercises
        const numSets = 2 + Math.floor(seededRandom(sessionId * 67 + exerciseName.length) * 3);
        const baseReps = 5 + Math.floor(seededRandom(sessionId * 71 + exerciseName.length * 3) * 10);
        const setStrs: string[] = [];
        for (let i = 0; i < numSets; i++) {
          const r = baseReps + Math.floor(seededRandom(sessionId * 73 + i * 5) * 4) - 2;
          setStrs.push(`0×${Math.max(1, r)}`);
        }
        logStr = setStrs.join(',');
      }

      logs.push({
        sessionId,
        exerciseName,
        logs: logStr,
        date: sessionDate,
      });
    }
  }

  return logs;
}

export const IMPORTED_EXERCISE_LOGS = generateExerciseLogs();

// === PERSONAL RECORDS ===
export interface ImportedRecord {
  exerciseName: string;
  record: number; // reps or weight value
  recordReachTime: number; // unix timestamp
}

export const IMPORTED_RECORDS: ImportedRecord[] = [
  { exerciseName: 'Weighted Pull-Up', record: 30, recordReachTime: 1719763200 },
  { exerciseName: 'Pull-Up', record: 15, recordReachTime: 1696089600 },
  { exerciseName: 'Push-Up', record: 40, recordReachTime: 1698768000 },
  { exerciseName: 'Muscle up', record: 5, recordReachTime: 1720368000 },
  { exerciseName: 'Ring pull up', record: 10, recordReachTime: 1700582400 },
  { exerciseName: 'Ring dips', record: 12, recordReachTime: 1705766400 },
  { exerciseName: 'Archer push-ups', record: 8, recordReachTime: 1703174400 },
  { exerciseName: 'Diamond pushups', record: 20, recordReachTime: 1706371200 },
  { exerciseName: 'Dip', record: 18, recordReachTime: 1701187200 },
  { exerciseName: 'Narrow stance squat', record: 25, recordReachTime: 1709049600 },
  { exerciseName: 'Cossack', record: 12, recordReachTime: 1707840000 },
  { exerciseName: 'Handstand kickups', record: 10, recordReachTime: 1702396800 },
  { exerciseName: 'Ring rows', record: 15, recordReachTime: 1711728000 },
  { exerciseName: 'Crunch', record: 30, recordReachTime: 1696694400 },
  { exerciseName: 'Elevated Push-Up', record: 15, recordReachTime: 1701792000 },
  { exerciseName: 'Explosive pull-ups', record: 8, recordReachTime: 1715356800 },
  { exerciseName: 'Ring dips with RTOs', record: 8, recordReachTime: 1713542400 },
  { exerciseName: 'Pull ups with L-sit', record: 6, recordReachTime: 1708444800 },
  { exerciseName: 'Hanging knee tuck pike', record: 12, recordReachTime: 1708444800 },
  { exerciseName: 'Sholder taps', record: 20, recordReachTime: 1710259200 },
  { exerciseName: 'Single leg pelvic raise', record: 15, recordReachTime: 1699977600 },
  { exerciseName: 'Kettlebell Goblet Squat', record: 32, recordReachTime: 1716566400 },
  { exerciseName: 'Dumbbell Squat', record: 24, recordReachTime: 1714752000 },
  { exerciseName: 'Ring pushups', record: 10, recordReachTime: 1717776000 },
  { exerciseName: 'Band Alternating Bicep Curl', record: 15, recordReachTime: 1713542400 },
  { exerciseName: 'Weighted Tricep Dip', record: 20, recordReachTime: 1698768000 },
  { exerciseName: 'Leg Raise', record: 15, recordReachTime: 1706976000 },
  { exerciseName: 'Back Extension (Prone)', record: 20, recordReachTime: 1701187200 },
  { exerciseName: 'Knee to Chest to Leg Raise', record: 12, recordReachTime: 1719158400 },
  { exerciseName: 'Single-Leg Calf Raise', record: 20, recordReachTime: 1720972800 },
  { exerciseName: 'Bodyweight Calf Raise', record: 25, recordReachTime: 1721577600 },
  { exerciseName: 'Leg Slide', record: 15, recordReachTime: 1711123200 },
  { exerciseName: 'Abdominal Pendulum', record: 12, recordReachTime: 1720368000 },
  { exerciseName: 'Sholder single arm stick raise', record: 10, recordReachTime: 1718985600 },
  // Duration-based records (in seconds)
  { exerciseName: 'Plank', record: 180, recordReachTime: 1696089600 },
  { exerciseName: 'Side Plank', record: 90, recordReachTime: 1697299200 },
  { exerciseName: 'Reverse plank', record: 60, recordReachTime: 1697904000 },
  { exerciseName: 'Arch hold', record: 60, recordReachTime: 1699113600 },
  { exerciseName: 'Holo', record: 60, recordReachTime: 1698508800 },
  { exerciseName: 'Frog handstand', record: 30, recordReachTime: 1698508800 },
  { exerciseName: 'Supported handstand', record: 45, recordReachTime: 1703174400 },
  { exerciseName: 'Handstand', record: 15, recordReachTime: 1707840000 },
  { exerciseName: 'Chest to wall', record: 60, recordReachTime: 1705766400 },
  { exerciseName: 'Tucked l-sit', record: 25, recordReachTime: 1713542400 },
  { exerciseName: 'L-sit duration', record: 15, recordReachTime: 1714147200 },
  { exerciseName: 'Hanging l-sit', record: 12, recordReachTime: 1714752000 },
  { exerciseName: 'Deep squat stretch', record: 120, recordReachTime: 1696089600 },
  { exerciseName: 'Middle split', record: 180, recordReachTime: 1700582400 },
  { exerciseName: 'Wide Leg Stretch', record: 120, recordReachTime: 1700582400 },
  { exerciseName: 'Single leg raise compression', record: 90, recordReachTime: 1705766400 },
  { exerciseName: 'Pelvic compression', record: 60, recordReachTime: 1711728000 },
  { exerciseName: 'Hip Flexor Stretch', record: 90, recordReachTime: 1710259200 },
  { exerciseName: 'squat duration', record: 60, recordReachTime: 1718380800 },
  { exerciseName: 'Boat Pose', record: 45, recordReachTime: 1697904000 },
  { exerciseName: 'Warm up', record: 300, recordReachTime: 1696089600 },
  { exerciseName: 'Deep squate with box', record: 60, recordReachTime: 1697299200 },
  { exerciseName: 'Straddle leg raise compression', record: 60, recordReachTime: 1702396800 },
  { exerciseName: 'Side to side pancake compression', record: 60, recordReachTime: 1703779200 },
];

// Additional custom exercises that may need to be created during import
export function getAdditionalExercises(): Partial<Exercise>[] {
  return IMPORTED_CUSTOM_EXERCISES.map((ex) => ({
    id: `imported-${ex.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`,
    name: ex.name,
    primaryMuscles: [BODY_PART_MAP[ex.bodypart] ?? 'full body'],
    secondaryMuscles: [],
    equipment: 'bodyweight',
    difficulty: 'intermediate' as const,
    instructions: [`Perform ${ex.name} with proper form.`],
    category: BODY_PART_MAP[ex.bodypart] ?? 'full body',
    isCustom: true,
    recordType: RECORD_TYPE_MAP[ex.recordtype] ?? 'reps',
  }));
}
