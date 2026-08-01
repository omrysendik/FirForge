import React, { useMemo, useCallback, useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import MuscleHeatmap from '@/components/muscle-heatmap';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDate(): string {
  const now = new Date();
  return now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function formatVolume(volume: number): string {
  return volume.toLocaleString('en-US');
}

function normalizeMuscle(muscle: string): string {
  const map: Record<string, string> = {
    chest: 'chest',
    'upper chest': 'chest',
    triceps: 'chest',
    'front delts': 'shoulders',
    shoulders: 'shoulders',
    'rear delts': 'shoulders',
    biceps: 'biceps',
    forearms: 'forearms',
    abs: 'abs',
    core: 'abs',
    quads: 'quads',
    quadriceps: 'quads',
    hamstrings: 'quads',
    glutes: 'quads',
    calves: 'calves',
    back: 'chest',
    lats: 'chest',
    'upper back': 'shoulders',
    traps: 'shoulders',
  };
  return map[muscle.toLowerCase()] ?? muscle.toLowerCase();
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  const programs = useAppStore((state) => state.programs);
  const workoutLogs = useAppStore((state) => state.workoutLogs);
  const personalRecords = useAppStore((state) => state.personalRecords);
  const exercises = useAppStore((state) => state.exercises);
  const preferences = useAppStore((state) => state.preferences);
  const actions = useAppStore((state) => state.actions);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  // Calculate streak from workout logs
  const streak = useMemo(() => {
    if (workoutLogs.length === 0) return 0;
    const sorted = [...workoutLogs].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    let count = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < sorted.length; i++) {
      const logDate = new Date(sorted[i].date);
      logDate.setHours(0, 0, 0, 0);
      const diffDays = Math.floor(
        (today.getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays <= count + 2) {
        count++;
      } else {
        break;
      }
    }
    return Math.min(count, 12);
  }, [workoutLogs]);

  // Determine next scheduled workout based on the most recently used program
  const nextWorkout = useMemo(() => {
    if (programs.length === 0) return null;

    // Find the active program: the one with the most recent workout log
    const programIds = new Set(programs.map((p) => p.id));
    const validLogs = workoutLogs.filter((log) => programIds.has(log.programId));

    let activeProgram: typeof programs[0] | null = null;

    if (validLogs.length > 0) {
      // Find the most recent log that references a program still in our list
      const sortedLogs = [...validLogs].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      for (const log of sortedLogs) {
        const matchedProgram = programs.find((p) => p.id === log.programId);
        if (matchedProgram && matchedProgram.days.length > 0) {
          activeProgram = matchedProgram;
          break;
        }
      }
    }

    // Fallback: use the most recently used program (by lastUsed field)
    if (!activeProgram) {
      const programsWithDays = programs.filter((p) => p.days.length > 0);
      if (programsWithDays.length === 0) return null;

      const sorted = [...programsWithDays].sort(
        (a, b) => new Date(b.lastUsed || '').getTime() - new Date(a.lastUsed || '').getTime()
      );
      // Only show if the program has been used at least once
      if (!sorted[0].lastUsed) return null;
      activeProgram = sorted[0];
    }

    // Determine the next day in rotation for this program
    const programLogs = validLogs
      .filter((log) => log.programId === activeProgram!.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    let nextDayIndex = 0;
    if (programLogs.length > 0) {
      const lastLog = programLogs[0];
      const lastDayIdx = activeProgram.days.findIndex((d) => d.id === lastLog.dayId);
      // If the dayId is orphaned (not found), start from day 0
      if (lastDayIdx >= 0) {
        nextDayIndex = (lastDayIdx + 1) % activeProgram.days.length;
      }
    }

    const day = activeProgram.days[nextDayIndex];
    if (!day) return null;

    return {
      programId: activeProgram.id,
      programName: activeProgram.name,
      day,
    };
  }, [programs, workoutLogs]);

  // Weekly volume summary
  const weeklyStats = useMemo(() => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const thisWeekLogs = workoutLogs.filter(
      (log) => new Date(log.date) >= weekStart
    );

    const totalVolume = thisWeekLogs.reduce((sum, log) => sum + log.totalVolume, 0);
    const totalSets = thisWeekLogs.reduce(
      (sum, log) =>
        sum + log.exercises.reduce((es, ex) => es + ex.sets.length, 0),
      0
    );

    return {
      totalVolume,
      totalSets,
      workoutsCompleted: thisWeekLogs.length,
    };
  }, [workoutLogs]);

  // Recent PRs (latest 4)
  const recentPRs = useMemo(() => {
    const sorted = [...personalRecords].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    return sorted.slice(0, 4).map((pr) => {
      const exercise = exercises.find((e) => e.id === pr.exerciseId);
      return {
        ...pr,
        exerciseName: exercise?.name ?? 'Unknown',
      };
    });
  }, [personalRecords, exercises]);

  // Muscle heatmap data based on this week's logs
  const muscleData = useMemo(() => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const thisWeekLogs = workoutLogs.filter(
      (log) => new Date(log.date) >= weekStart
    );

    const muscleVolume: Record<string, number> = {};
    let maxVolume = 0;

    for (const log of thisWeekLogs) {
      for (const exLog of log.exercises) {
        const exercise = exercises.find((e) => e.id === exLog.exerciseId);
        if (!exercise) continue;
        const volume = exLog.sets.reduce((s, set) => s + set.weight * set.reps, 0);

        for (const muscle of exercise.primaryMuscles) {
          const normalized = normalizeMuscle(muscle);
          muscleVolume[normalized] = (muscleVolume[normalized] ?? 0) + volume;
        }
        for (const muscle of exercise.secondaryMuscles) {
          const normalized = normalizeMuscle(muscle);
          muscleVolume[normalized] = (muscleVolume[normalized] ?? 0) + volume * 0.5;
        }
      }
    }

    for (const key of Object.keys(muscleVolume)) {
      if (muscleVolume[key] > maxVolume) maxVolume = muscleVolume[key];
    }

    const normalizedData: Record<string, number> = {};
    if (maxVolume > 0) {
      for (const key of Object.keys(muscleVolume)) {
        normalizedData[key] = muscleVolume[key] / maxVolume;
      }
    }

    return normalizedData;
  }, [workoutLogs, exercises]);

  // Upcoming workouts (next 3)
  const upcomingWorkouts = useMemo(() => {
    if (programs.length === 0 || !nextWorkout) return [];
    const program = programs.find((p) => p.id === nextWorkout.programId);
    if (!program) return [];

    const currentDayIdx = program.days.findIndex(
      (d) => d.id === nextWorkout.day.id
    );
    // If the day isn't found in the program, don't show upcoming workouts
    if (currentDayIdx < 0) return [];

    const upcoming: {
      dayName: string;
      exercises: string[];
      dayLabel: string;
    }[] = [];

    const daysOfWeek = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    const today = new Date().getDay();

    for (let i = 0; i < 3; i++) {
      const dayIdx = (currentDayIdx + i) % program.days.length;
      const day = program.days[dayIdx];
      const futureDay = (today + i * 2 + 1) % 7;
      const exerciseNames = day.exercises.slice(0, 3).map((ex) => {
        const exerciseInfo = exercises.find((e) => e.id === ex.exerciseId);
        return exerciseInfo?.name ?? 'Unknown';
      });

      upcoming.push({
        dayName: daysOfWeek[futureDay],
        exercises: exerciseNames,
        dayLabel: day.name,
      });
    }

    return upcoming;
  }, [programs, nextWorkout, exercises]);

  const handleStartWorkout = useCallback(() => {
    if (nextWorkout) {
      actions.startWorkout(
        nextWorkout.day.name,
        nextWorkout.programId,
        nextWorkout.day.id
      );
      router.push('/log/active');
    }
  }, [nextWorkout, actions, router]);

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.brandTitle}>FITFORGE</Text>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.dateText}>{formatDate()}</Text>
          </View>
          <View style={styles.streakBadge}>
            <Ionicons name="flame" size={18} color={Colors.primary} />
            <Text style={styles.streakText}>{streak} day streak</Text>
          </View>
        </View>
      </View>

      {/* Quick Start Card */}
      {nextWorkout ? (
        <View style={styles.quickStartCard}>
          <View style={styles.quickStartAccent} />
          <View style={styles.quickStartContent}>
            <Text style={styles.quickStartLabel}>{"Today's Workout"}</Text>
            <Text style={styles.quickStartName}>{nextWorkout.day.name}</Text>
            <Text style={styles.quickStartProgram}>
              {nextWorkout.programName}
            </Text>
            <Pressable
              style={styles.startButton}
              onPress={handleStartWorkout}
            >
              <Ionicons name="play" size={18} color={Colors.background} />
              <Text style={styles.startButtonText}>Start Workout</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.emptyWorkoutCard}>
          <View style={styles.emptyWorkoutIconContainer}>
            <Ionicons name="calendar-outline" size={28} color={Colors.textSecondary} />
          </View>
          <View style={styles.emptyWorkoutContent}>
            <Text style={styles.emptyWorkoutTitle}>No Workout Scheduled</Text>
            <Text style={styles.emptyWorkoutSubtitle}>
              {programs.length === 0
                ? 'Create a program to get started'
                : 'Start a program to see your next workout here'}
            </Text>
            <Pressable
              style={styles.emptyWorkoutButton}
              onPress={() => router.push('/(tabs)/workouts')}
            >
              <Ionicons name="add" size={16} color={Colors.primary} />
              <Text style={styles.emptyWorkoutButtonText}>
                {programs.length === 0 ? 'Create Program' : 'View Programs'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.quickActionsRow}>
        <Pressable
          style={styles.quickActionCard}
          onPress={() => router.push('/exercises')}
        >
          <View style={styles.quickActionIcon}>
            <Ionicons name="library-outline" size={22} color={Colors.primary} />
          </View>
          <Text style={styles.quickActionLabel}>Exercises</Text>
        </Pressable>
        <Pressable
          style={styles.quickActionCard}
          onPress={() => {
            if (programs[0]?.id) {
              router.push(`/workouts/${programs[0].id}`);
            } else {
              router.push('/(tabs)/workouts');
            }
          }}
        >
          <View style={styles.quickActionIcon}>
            <Ionicons name="document-text-outline" size={22} color={Colors.primary} />
          </View>
          <Text style={styles.quickActionLabel}>Programs</Text>
        </Pressable>
        <Pressable
          style={styles.quickActionCard}
          onPress={() => router.push('/log/active')}
        >
          <View style={styles.quickActionIcon}>
            <Ionicons name="add-circle-outline" size={22} color={Colors.primary} />
          </View>
          <Text style={styles.quickActionLabel}>Quick Log</Text>
        </Pressable>
      </View>

      {/* Weekly Volume Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>This Week</Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Ionicons name="barbell-outline" size={20} color={Colors.primary} />
            <Text style={styles.statValue}>
              {formatVolume(weeklyStats.totalVolume)} {preferences.units}
            </Text>
            <Text style={styles.statLabel}>Total Volume</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Ionicons name="layers-outline" size={20} color={Colors.primary} />
            <Text style={styles.statValue}>{weeklyStats.totalSets}</Text>
            <Text style={styles.statLabel}>Sets</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color={Colors.primary}
            />
            <Text style={styles.statValue}>
              {weeklyStats.workoutsCompleted}
            </Text>
            <Text style={styles.statLabel}>Workouts</Text>
          </View>
        </View>
      </View>

      {/* Recent PRs */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent PRs</Text>
        <View style={styles.prList}>
          {recentPRs.map((pr, index) => (
            <View key={`${pr.exerciseId}-${pr.date}-${index}`} style={styles.prRow}>
              <View style={styles.prIconContainer}>
                <Ionicons name="trophy" size={16} color={Colors.accent} />
              </View>
              <View style={styles.prInfo}>
                <Text style={styles.prExerciseName}>{pr.exerciseName}</Text>
                <Text style={styles.prDetails}>
                  {pr.weight} {preferences.units} x {pr.reps} reps
                </Text>
              </View>
              <Text style={styles.prDate}>
                {new Date(pr.date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Muscle Heatmap */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Muscles Trained This Week</Text>
        <View style={styles.heatmapCard}>
          <MuscleHeatmap muscleData={muscleData} />
          <View style={styles.heatmapLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#444444' }]} />
              <Text style={styles.legendText}>Not trained</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#96AA36' }]} />
              <Text style={styles.legendText}>Moderate</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: Colors.primary }]} />
              <Text style={styles.legendText}>High volume</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Upcoming Workouts */}
      {upcomingWorkouts.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upcoming Workouts</Text>
          <View style={styles.upcomingList}>
            {upcomingWorkouts.map((workout, index) => (
              <View
                key={`upcoming-${index}`}
                style={styles.upcomingRow}
              >
                <View style={styles.upcomingDayContainer}>
                  <Text style={styles.upcomingDay}>{workout.dayName}</Text>
                </View>
                <View style={styles.upcomingInfo}>
                  <Text style={styles.upcomingName}>{workout.dayLabel}</Text>
                  <Text style={styles.upcomingExercises} numberOfLines={1}>
                    {workout.exercises.join(', ')}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={Colors.textSecondary}
                />
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* Bottom spacer */}
      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    paddingTop: 16,
    paddingBottom: 24,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  brandTitle: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    color: Colors.text,
    letterSpacing: 2,
  },
  greeting: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  dateText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${Colors.primary}15`,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  streakText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  // Quick Start Card
  quickStartCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderCurve: 'continuous',
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickStartAccent: {
    width: 4,
    backgroundColor: Colors.primary,
  },
  quickStartContent: {
    flex: 1,
    padding: 20,
  },
  quickStartLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  quickStartName: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.text,
    marginTop: 6,
  },
  quickStartProgram: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 12,
    borderCurve: 'continuous',
    paddingVertical: 14,
    paddingHorizontal: 24,
    marginTop: 16,
    gap: 8,
  },
  startButtonText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.background,
  },
  // Empty Workout State
  emptyWorkoutCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  emptyWorkoutIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: `${Colors.textSecondary}10`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  emptyWorkoutContent: {
    flex: 1,
  },
  emptyWorkoutTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.text,
  },
  emptyWorkoutSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  emptyWorkoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderCurve: 'continuous',
    backgroundColor: `${Colors.primary}15`,
    marginTop: 12,
    gap: 4,
  },
  emptyWorkoutButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  // Quick Actions
  quickActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderCurve: 'continuous',
    paddingVertical: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${Colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionLabel: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  // Section
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.text,
    marginBottom: 12,
  },
  // Stats Row
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderCurve: 'continuous',
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.text,
    textAlign: 'center',
  },
  statLabel: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  // PRs
  prList: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderCurve: 'continuous',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  prRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  prIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: `${Colors.accent}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  prInfo: {
    flex: 1,
  },
  prExerciseName: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.text,
  },
  prDetails: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  prDate: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  // Heatmap
  heatmapCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderCurve: 'continuous',
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  heatmapLegend: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  // Upcoming
  upcomingList: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderCurve: 'continuous',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  upcomingDayContainer: {
    width: 72,
    marginRight: 12,
  },
  upcomingDay: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  upcomingInfo: {
    flex: 1,
  },
  upcomingName: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.text,
  },
  upcomingExercises: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  bottomSpacer: {
    height: 20,
  },
});
