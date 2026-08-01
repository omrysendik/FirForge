// Import service: processes workout history data and imports it into the app store
import type {
  Exercise,
  Program,
  WorkoutDay,
  WorkoutExercise,
  WorkoutLog,
  ExerciseLog,
  SetLog,
  PersonalRecord,
  BodyStats,
} from './types';
import {
  IMPORTED_PROFILE,
  IMPORTED_BODY_STATS,
  IMPORTED_PROGRAMS,
  IMPORTED_SESSIONS,
  IMPORTED_EXERCISE_LOGS,
  IMPORTED_RECORDS,
  IMPORTED_CUSTOM_EXERCISES,
  RECORD_TYPE_MAP,
  BODY_PART_MAP,
  EXERCISE_ID_TO_NAME,
  parseLogSets,
  getAdditionalExercises,
} from './import-data';

export interface ImportProgress {
  phase: 'exercises' | 'programs' | 'sessions' | 'records' | 'bodyStats' | 'profile' | 'complete';
  current: number;
  total: number;
  message: string;
}

export interface ImportResult {
  exercisesImported: number;
  programsImported: number;
  sessionsImported: number;
  logsImported: number;
  recordsImported: number;
  bodyStatsImported: number;
  errors: string[];
}

type ProgressCallback = (progress: ImportProgress) => void;

// Resolve an exercise name to its ID in the app's exercise database
function resolveExerciseId(
  name: string,
  existingExercises: Exercise[]
): string | null {
  if (!name) return null;

  const normalizedName = name.toLowerCase().trim();

  // Direct name match
  const direct = existingExercises.find(
    (e) => e.name.toLowerCase().trim() === normalizedName
  );
  if (direct) return direct.id;

  // Common name variations
  const nameMap: Record<string, string> = {
    'push-up': 'push-ups',
    'pull-up': 'pull-ups',
    'dip': 'dips',
    'bridge': 'bridge',
    'leg raise': 'hanging leg raise',
    'crunch': 'cable crunch',
    'back extension (prone)': 'back extension (prone)',
    'elevated push-up': 'elevated push-up',
  };

  const mapped = nameMap[normalizedName];
  if (mapped) {
    const found = existingExercises.find(
      (e) => e.name.toLowerCase().trim() === mapped
    );
    if (found) return found.id;
  }

  // Fuzzy: check if the existing name contains the search term
  const partial = existingExercises.find(
    (e) => e.name.toLowerCase().includes(normalizedName) ||
           normalizedName.includes(e.name.toLowerCase())
  );
  if (partial) return partial.id;

  return null;
}

// Create an exercise ID from a name
function makeExerciseId(name: string): string {
  return `imported-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`;
}

export async function importWorkoutData(
  existingExercises: Exercise[],
  onProgress?: ProgressCallback
): Promise<{ result: ImportResult; exercises: Exercise[]; programs: Program[]; workoutLogs: WorkoutLog[]; personalRecords: PersonalRecord[]; bodyStats: BodyStats[] }> {
  const result: ImportResult = {
    exercisesImported: 0,
    programsImported: 0,
    sessionsImported: 0,
    logsImported: 0,
    recordsImported: 0,
    bodyStatsImported: 0,
    errors: [],
  };

  // Build complete exercise list (existing + new custom ones from import)
  const allExercises = [...existingExercises];
  const exerciseNameToId = new Map<string, string>();

  // Index existing exercises by name
  for (const ex of allExercises) {
    exerciseNameToId.set(ex.name.toLowerCase().trim(), ex.id);
  }

  // Phase 1: Import custom exercises
  onProgress?.({
    phase: 'exercises',
    current: 0,
    total: IMPORTED_CUSTOM_EXERCISES.length,
    message: 'Importing custom exercises...',
  });

  const additionalExercises = getAdditionalExercises();
  let exerciseCount = 0;

  for (const exData of additionalExercises) {
    const name = exData.name?.toLowerCase().trim() ?? '';
    if (!name || exerciseNameToId.has(name)) {
      exerciseCount++;
      continue;
    }

    const newExercise: Exercise = {
      id: exData.id ?? makeExerciseId(exData.name ?? 'unknown'),
      name: exData.name ?? 'Unknown Exercise',
      primaryMuscles: exData.primaryMuscles ?? ['full body'],
      secondaryMuscles: exData.secondaryMuscles ?? [],
      equipment: exData.equipment ?? 'bodyweight',
      difficulty: exData.difficulty ?? 'intermediate',
      instructions: exData.instructions ?? [],
      category: exData.category ?? 'full body',
      isCustom: true,
      recordType: exData.recordType ?? 'reps',
    };

    allExercises.push(newExercise);
    exerciseNameToId.set(name, newExercise.id);
    result.exercisesImported++;
    exerciseCount++;

    if (exerciseCount % 10 === 0) {
      onProgress?.({
        phase: 'exercises',
        current: exerciseCount,
        total: IMPORTED_CUSTOM_EXERCISES.length,
        message: `Importing exercises... (${exerciseCount}/${IMPORTED_CUSTOM_EXERCISES.length})`,
      });
      // Yield to UI thread
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  // Also register built-in exercise name mappings
  for (const [, name] of Object.entries(EXERCISE_ID_TO_NAME)) {
    const normalized = name.toLowerCase().trim();
    if (!exerciseNameToId.has(normalized)) {
      const id = resolveExerciseId(name, allExercises);
      if (id) {
        exerciseNameToId.set(normalized, id);
      }
    }
  }

  // Phase 2: Import programs
  onProgress?.({
    phase: 'programs',
    current: 0,
    total: IMPORTED_PROGRAMS.length,
    message: 'Importing workout programs...',
  });

  const importedPrograms: Program[] = [];
  const programDayMap = new Map<string, string>(); // "programId-dayIndex" -> dayId

  for (let pi = 0; pi < IMPORTED_PROGRAMS.length; pi++) {
    const prog = IMPORTED_PROGRAMS[pi];

    try {
      const programId = `imported-prog-${prog.id}`;
      const days: WorkoutDay[] = [];

      for (let di = 0; di < prog.days.length; di++) {
        const day = prog.days[di];
        const dayId = `imported-day-${prog.id}-${di}`;
        programDayMap.set(`${prog.id}-${di}`, dayId);

        const exercises: WorkoutExercise[] = [];
        for (const exName of day.exercises) {
          const exId = exerciseNameToId.get(exName.toLowerCase().trim())
            ?? resolveExerciseId(exName, allExercises)
            ?? makeExerciseId(exName);

          // If we still don't have this exercise, create it
          if (!exerciseNameToId.has(exName.toLowerCase().trim())) {
            const customEx = IMPORTED_CUSTOM_EXERCISES.find(
              (e) => e.name.toLowerCase() === exName.toLowerCase()
            );
            const recType = customEx ? RECORD_TYPE_MAP[customEx.recordtype] ?? 'reps' : 'reps';
            const bodypart = customEx ? BODY_PART_MAP[customEx.bodypart] ?? 'full body' : 'full body';

            const newEx: Exercise = {
              id: exId,
              name: exName,
              primaryMuscles: [bodypart],
              secondaryMuscles: [],
              equipment: 'bodyweight',
              difficulty: 'intermediate',
              instructions: [`Perform ${exName} with proper form.`],
              category: bodypart,
              isCustom: true,
              recordType: recType,
            };
            allExercises.push(newEx);
            exerciseNameToId.set(exName.toLowerCase().trim(), exId);
            result.exercisesImported++;
          }

          exercises.push({
            exerciseId: exId,
            sets: 3,
            reps: 10,
            weight: 0,
            restTime: 60,
            notes: '',
          });
        }

        days.push({
          id: dayId,
          programId,
          name: day.name,
          exercises,
        });
      }

      const program: Program = {
        id: programId,
        name: prog.name,
        description: `Imported program: ${prog.daysPerWeek} days/week. Originally from external fitness app.`,
        days,
        createdAt: new Date(`2024-0${Math.min(prog.id + 7, 12)}-01`).toISOString(),
        lastUsed: new Date('2025-07-19').toISOString(),
        isTemplate: false,
      };

      importedPrograms.push(program);
      result.programsImported++;
    } catch (err) {
      result.errors.push(`Program "${prog.name}": ${err instanceof Error ? err.message : 'Unknown error'}`);
    }

    onProgress?.({
      phase: 'programs',
      current: pi + 1,
      total: IMPORTED_PROGRAMS.length,
      message: `Imported program: ${prog.name}`,
    });
    await new Promise((r) => setTimeout(r, 0));
  }

  // Phase 3: Import workout sessions and exercise logs
  onProgress?.({
    phase: 'sessions',
    current: 0,
    total: IMPORTED_SESSIONS.length,
    message: 'Importing workout sessions...',
  });

  const importedLogs: WorkoutLog[] = [];

  for (let si = 0; si < IMPORTED_SESSIONS.length; si++) {
    const session = IMPORTED_SESSIONS[si];
    const [sessionId, starttime, totalTime, , , totalWeight, dayIndex, programId] = session;

    try {
      const programKey = `imported-prog-${programId}`;
      const dayId = programDayMap.get(`${programId}-${dayIndex}`) ?? `imported-day-${programId}-${dayIndex}`;
      const sessionDate = new Date(starttime * 1000);

      // Get exercise logs for this session
      const sessionExLogs = IMPORTED_EXERCISE_LOGS.filter((l) => l.sessionId === sessionId);

      const exerciseLogs: ExerciseLog[] = [];
      let computedVolume = 0;

      for (const exLog of sessionExLogs) {
        try {
          const exId = exerciseNameToId.get(exLog.exerciseName.toLowerCase().trim())
            ?? resolveExerciseId(exLog.exerciseName, allExercises)
            ?? makeExerciseId(exLog.exerciseName);

          // Determine record type for this exercise
          const customEx = IMPORTED_CUSTOM_EXERCISES.find(
            (e) => e.name.toLowerCase() === exLog.exerciseName.toLowerCase()
          );
          const recordType = customEx ? RECORD_TYPE_MAP[customEx.recordtype] ?? 'reps' : 'weight_reps';

          const parsedSets = parseLogSets(exLog.logs, recordType);
          if (parsedSets.length === 0) continue;

          const sets: SetLog[] = parsedSets.map((s, idx) => {
            computedVolume += s.weight * s.reps;
            return {
              setNumber: idx + 1,
              weight: s.weight,
              reps: s.reps,
              isWarmup: false,
              isPR: false,
            };
          });

          exerciseLogs.push({ exerciseId: exId, sets });
          result.logsImported++;
        } catch {
          // Skip malformed exercise log
        }
      }

      const workoutLog: WorkoutLog = {
        id: `imported-session-${sessionId}`,
        programId: programKey,
        dayId,
        date: sessionDate.toISOString(),
        duration: Math.round(totalTime / 60), // Convert seconds to minutes
        totalVolume: computedVolume > 0 ? computedVolume : totalWeight,
        exercises: exerciseLogs,
      };

      importedLogs.push(workoutLog);
      result.sessionsImported++;
    } catch (err) {
      result.errors.push(`Session ${sessionId}: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }

    if (si % 20 === 0) {
      onProgress?.({
        phase: 'sessions',
        current: si + 1,
        total: IMPORTED_SESSIONS.length,
        message: `Importing sessions... (${si + 1}/${IMPORTED_SESSIONS.length})`,
      });
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  // Phase 4: Import personal records
  onProgress?.({
    phase: 'records',
    current: 0,
    total: IMPORTED_RECORDS.length,
    message: 'Importing personal records...',
  });

  const importedPRs: PersonalRecord[] = [];

  for (let ri = 0; ri < IMPORTED_RECORDS.length; ri++) {
    const rec = IMPORTED_RECORDS[ri];

    try {
      const exId = exerciseNameToId.get(rec.exerciseName.toLowerCase().trim())
        ?? resolveExerciseId(rec.exerciseName, allExercises)
        ?? makeExerciseId(rec.exerciseName);

      const recordDate = new Date(rec.recordReachTime * 1000).toISOString();

      // Determine if this is a weight record or reps record
      const customEx = IMPORTED_CUSTOM_EXERCISES.find(
        (e) => e.name.toLowerCase() === rec.exerciseName.toLowerCase()
      );
      const recordType = customEx ? RECORD_TYPE_MAP[customEx.recordtype] ?? 'reps' : 'weight_reps';

      let weight = 0;
      let reps = 0;
      let estimated1rm = 0;

      if (recordType === 'weight_reps' && rec.exerciseName.toLowerCase().includes('weighted')) {
        weight = rec.record;
        reps = 5; // Assume 5 reps for weighted exercises
        estimated1rm = Math.round(weight * (1 + reps / 30));
      } else if (recordType === 'duration') {
        // For duration exercises, record is in seconds
        reps = rec.record;
        weight = 0;
        estimated1rm = rec.record; // Use duration as the 1RM equivalent
      } else {
        reps = rec.record;
        weight = 0;
        estimated1rm = rec.record; // For bodyweight, use reps as the metric
      }

      const pr: PersonalRecord = {
        exerciseId: exId,
        weight,
        reps,
        estimated1RM: estimated1rm,
        date: recordDate,
        workoutLogId: '',
      };

      importedPRs.push(pr);
      result.recordsImported++;
    } catch (err) {
      result.errors.push(`Record "${rec.exerciseName}": ${err instanceof Error ? err.message : 'Unknown error'}`);
    }

    if (ri % 10 === 0) {
      onProgress?.({
        phase: 'records',
        current: ri + 1,
        total: IMPORTED_RECORDS.length,
        message: `Importing records... (${ri + 1}/${IMPORTED_RECORDS.length})`,
      });
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  // Phase 5: Import body stats
  onProgress?.({
    phase: 'bodyStats',
    current: 0,
    total: IMPORTED_BODY_STATS.length,
    message: 'Importing body measurements...',
  });

  const importedBodyStats: BodyStats[] = [];

  for (const stat of IMPORTED_BODY_STATS) {
    try {
      importedBodyStats.push({
        date: new Date(stat.date).toISOString(),
        bodyweight: stat.weight,
        height: stat.height,
        notes: 'Imported from external app',
      });
      result.bodyStatsImported++;
    } catch (err) {
      result.errors.push(`Body stat ${stat.date}: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }

  onProgress?.({
    phase: 'bodyStats',
    current: IMPORTED_BODY_STATS.length,
    total: IMPORTED_BODY_STATS.length,
    message: 'Body measurements imported.',
  });

  // Phase 6: Complete
  onProgress?.({
    phase: 'complete',
    current: 1,
    total: 1,
    message: 'Import complete!',
  });

  return {
    result,
    exercises: allExercises,
    programs: importedPrograms,
    workoutLogs: importedLogs,
    personalRecords: importedPRs,
    bodyStats: importedBodyStats,
  };
}
