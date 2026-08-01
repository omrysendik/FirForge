import React, { useCallback, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import type { WorkoutLog } from '@/store/types';
import { getRecordTypeForExercise, formatSetDisplay } from '@/utils/exercise-format';

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getWeekDays(date: Date): Date[] {
  const current = new Date(date);
  const dayOfWeek = current.getDay();
  const monday = new Date(current);
  monday.setDate(current.getDate() - ((dayOfWeek + 6) % 7));

  const days: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(d);
  }
  return days;
}

function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export default function LogScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const workoutLogs = useAppStore((s) => s.workoutLogs);
  const programs = useAppStore((s) => s.programs);
  const exercises = useAppStore((s) => s.exercises);
  const preferences = useAppStore((s) => s.preferences);
  const { startWorkout } = useAppStore((s) => s.actions);

  const [selectedDate, setSelectedDate] = useState<Date>(new Date('2026-07-20'));
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date('2026-07-01'));
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const weekDays = useMemo(() => getWeekDays(selectedDate), [selectedDate]);

  const workoutDatesInMonth = useMemo(() => {
    const dates = new Set<string>();
    workoutLogs.forEach((log) => {
      const logDate = new Date(log.date);
      if (
        logDate.getMonth() === currentMonth.getMonth() &&
        logDate.getFullYear() === currentMonth.getFullYear()
      ) {
        dates.add(`${logDate.getFullYear()}-${logDate.getMonth()}-${logDate.getDate()}`);
      }
    });
    return dates;
  }, [workoutLogs, currentMonth]);

  const filteredLogs = useMemo(() => {
    return workoutLogs
      .filter((log) => {
        const logDate = new Date(log.date);
        return (
          logDate.getMonth() === currentMonth.getMonth() &&
          logDate.getFullYear() === currentMonth.getFullYear()
        );
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [workoutLogs, currentMonth]);

  const monthStats = useMemo(() => {
    const totalWorkouts = filteredLogs.length;
    const totalMinutes = filteredLogs.reduce((sum, log) => sum + log.duration, 0);
    const totalHours = Math.round(totalMinutes / 60 * 10) / 10;
    const totalVolume = filteredLogs.reduce((sum, log) => sum + log.totalVolume, 0);
    return { totalWorkouts, totalHours, totalVolume };
  }, [filteredLogs]);

  const getDayName = useCallback(
    (log: WorkoutLog): string => {
      const program = programs.find((p) => p.id === log.programId);
      if (program) {
        const day = program.days.find((d) => d.id === log.dayId);
        if (day) return day.name;
      }
      return 'Quick Workout';
    },
    [programs]
  );

  const getExerciseName = useCallback(
    (exerciseId: string): string => {
      const exercise = exercises.find((e) => e.id === exerciseId);
      return exercise?.name ?? 'Unknown';
    },
    [exercises]
  );

  const getMuscleGroups = useCallback(
    (log: WorkoutLog): string[] => {
      const muscles = new Set<string>();
      log.exercises.forEach((exLog) => {
        const exercise = exercises.find((e) => e.id === exLog.exerciseId);
        if (exercise) {
          exercise.primaryMuscles.forEach((m) => muscles.add(m));
        }
      });
      return Array.from(muscles).slice(0, 3);
    },
    [exercises]
  );

  const handlePrevMonth = useCallback(() => {
    setCurrentMonth((prev) => {
      const d = new Date(prev);
      d.setMonth(d.getMonth() - 1);
      return d;
    });
  }, []);

  const handleNextMonth = useCallback(() => {
    setCurrentMonth((prev) => {
      const d = new Date(prev);
      d.setMonth(d.getMonth() + 1);
      return d;
    });
  }, []);

  const handleDayPress = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

  const handleToggleExpand = useCallback((logId: string) => {
    setExpandedLogId((prev) => (prev === logId ? null : logId));
  }, []);

  const handleStartQuickWorkout = useCallback(() => {
    startWorkout('Quick Workout');
    router.push('/log/active' as never);
  }, [startWorkout, router]);

  const handleStartTraining = useCallback(() => {
    startWorkout('Quick Workout');
    router.push('/log/active' as never);
  }, [startWorkout, router]);

  const formatVolume = useCallback(
    (volume: number): string => {
      if (preferences.units === 'lbs') {
        return `${Math.round(volume * 2.205).toLocaleString()} lbs`;
      }
      return `${Math.round(volume).toLocaleString()} kg`;
    },
    [preferences.units]
  );

  const hasWorkoutOnDay = useCallback(
    (date: Date): boolean => {
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      return workoutDatesInMonth.has(key);
    },
    [workoutDatesInMonth]
  );

  const monthName = useMemo(() => {
    return currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [currentMonth]);

  const renderLogCard = useCallback(
    ({ item }: { item: WorkoutLog }) => {
      const isExpanded = expandedLogId === item.id;
      const dayName = getDayName(item);
      const muscleGroups = getMuscleGroups(item);

      return (
        <TouchableOpacity
          style={styles.logCard}
          activeOpacity={0.7}
          onPress={() => handleToggleExpand(item.id)}
        >
          <View style={styles.logCardHeader}>
            <View style={styles.logCardLeft}>
              <Text style={styles.logDate}>{formatDate(item.date)}</Text>
              <Text style={styles.logDayName}>{dayName}</Text>
              <View style={styles.logMeta}>
                <View style={styles.logMetaItem}>
                  <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
                  <Text style={styles.logMetaText}>{formatDuration(item.duration)}</Text>
                </View>
                <View style={styles.logMetaItem}>
                  <Ionicons name="barbell-outline" size={14} color={Colors.textSecondary} />
                  <Text style={styles.logMetaText}>{formatVolume(item.totalVolume)}</Text>
                </View>
                <View style={styles.logMetaItem}>
                  <Ionicons name="list-outline" size={14} color={Colors.textSecondary} />
                  <Text style={styles.logMetaText}>
                    {item.exercises.length} exercise{item.exercises.length !== 1 ? 's' : ''}
                  </Text>
                </View>
              </View>
              <View style={styles.muscleTagsRow}>
                {muscleGroups.map((muscle) => (
                  <View key={muscle} style={styles.muscleTag}>
                    <Text style={styles.muscleTagText}>{muscle}</Text>
                  </View>
                ))}
              </View>
            </View>
            <Ionicons
              name={isExpanded ? 'chevron-down' : 'chevron-forward'}
              size={20}
              color={Colors.textSecondary}
            />
          </View>

          {isExpanded && (
            <View style={styles.expandedSection}>
              {item.exercises.map((exLog, idx) => {
                const recordType = getRecordTypeForExercise(exLog.exerciseId, exercises);
                return (
                  <View key={`${item.id}-${exLog.exerciseId}-${idx}`} style={styles.exerciseRow}>
                    <Text style={styles.exerciseName}>{getExerciseName(exLog.exerciseId)}</Text>
                    <View style={styles.setsContainer}>
                      {exLog.sets.map((set) => (
                        <Text key={`set-${set.setNumber}`} style={styles.setText}>
                          {formatSetDisplay(recordType, set.weight, set.reps, preferences.units === 'lbs' ? 'lbs' : 'kg')}
                          {set.isPR ? ' PR' : ''}
                        </Text>
                      ))}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </TouchableOpacity>
      );
    },
    [expandedLogId, getDayName, getMuscleGroups, getExerciseName, formatVolume, handleToggleExpand, preferences.units, exercises]
  );

  const renderEmptyState = useCallback(() => {
    return (
      <View style={styles.emptyState}>
        <Ionicons name="barbell-outline" size={64} color={Colors.textSecondary} />
        <Text style={styles.emptyTitle}>No workouts logged yet</Text>
        <Text style={styles.emptySubtitle}>
          Start your first workout to see it here
        </Text>
        <TouchableOpacity style={styles.startButton} onPress={handleStartTraining}>
          <Text style={styles.startButtonText}>Start Training</Text>
        </TouchableOpacity>
      </View>
    );
  }, [handleStartTraining]);

  const keyExtractor = useCallback((item: WorkoutLog) => item.id, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Training Log</Text>
      </View>

      {/* Month Selector */}
      <View style={styles.monthSelector}>
        <TouchableOpacity onPress={handlePrevMonth} style={styles.monthArrow}>
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.monthName}>{monthName}</Text>
        <TouchableOpacity onPress={handleNextMonth} style={styles.monthArrow}>
          <Ionicons name="chevron-forward" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      {/* Calendar Strip */}
      <View style={styles.calendarStrip}>
        {weekDays.map((day, index) => {
          const isSelected = isSameDay(day, selectedDate);
          const hasWorkout = hasWorkoutOnDay(day);

          return (
            <TouchableOpacity
              key={`day-${index}`}
              style={[styles.dayCircleContainer]}
              onPress={() => handleDayPress(day)}
            >
              <Text style={styles.dayLabel}>{DAYS_OF_WEEK[index]}</Text>
              <View
                style={[
                  styles.dayCircle,
                  isSelected && styles.dayCircleSelected,
                ]}
              >
                <Text
                  style={[
                    styles.dayNumber,
                    isSelected && styles.dayNumberSelected,
                  ]}
                >
                  {day.getDate()}
                </Text>
              </View>
              {hasWorkout && <View style={styles.workoutDot} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Stats Bar */}
      <View style={styles.statsBar}>
        <View style={styles.statsBarItem}>
          <Text style={styles.statsBarValue}>{monthStats.totalWorkouts}</Text>
          <Text style={styles.statsBarLabel}>workouts</Text>
        </View>
        <View style={styles.statsBarDivider} />
        <View style={styles.statsBarItem}>
          <Text style={styles.statsBarValue}>{monthStats.totalHours}</Text>
          <Text style={styles.statsBarLabel}>hours</Text>
        </View>
        <View style={styles.statsBarDivider} />
        <View style={styles.statsBarItem}>
          <Text style={styles.statsBarValue}>{formatVolume(monthStats.totalVolume)}</Text>
          <Text style={styles.statsBarLabel}>volume</Text>
        </View>
      </View>

      {/* Workout List */}
      <FlatList
        data={filteredLogs}
        renderItem={renderLogCard}
        keyExtractor={keyExtractor}
        contentContainerStyle={[
          styles.listContent,
          filteredLogs.length === 0 && styles.listContentEmpty,
        ]}
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
      />

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 90 }]}
        onPress={handleStartQuickWorkout}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color={Colors.background} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    color: Colors.text,
  },
  monthSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 16,
  },
  monthArrow: {
    padding: 8,
  },
  monthName: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.text,
    minWidth: 140,
    textAlign: 'center',
  },
  calendarStrip: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dayCircleContainer: {
    alignItems: 'center',
    gap: 4,
  },
  dayLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
  dayCircleSelected: {
    backgroundColor: Colors.primary,
  },
  dayNumber: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.text,
  },
  dayNumberSelected: {
    color: Colors.background,
  },
  workoutDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginTop: 4,
  },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: Colors.surface,
    marginHorizontal: 20,
    marginVertical: 12,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statsBarItem: {
    alignItems: 'center',
  },
  statsBarValue: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.text,
  },
  statsBarLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statsBarDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 160,
  },
  listContentEmpty: {
    flex: 1,
  },
  logCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  logCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  logCardLeft: {
    flex: 1,
  },
  logDate: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  logDayName: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.text,
    marginTop: 4,
  },
  logMeta: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  logMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  logMetaText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  muscleTagsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  muscleTag: {
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  muscleTagText: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: Colors.textSecondary,
    textTransform: 'capitalize',
  },
  expandedSection: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  exerciseRow: {
    marginBottom: 12,
  },
  exerciseName: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.text,
    marginBottom: 4,
  },
  setsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  setText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    overflow: 'hidden',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 18,
    color: Colors.text,
    marginTop: 16,
  },
  emptySubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
  startButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 24,
  },
  startButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.background,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
