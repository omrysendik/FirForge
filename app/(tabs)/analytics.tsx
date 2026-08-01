import React, { useState, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Circle, Polyline, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import type { WorkoutLog, PersonalRecord, Exercise } from '@/store/types';
import MuscleHeatmap from '@/components/muscle-heatmap';

type TabKey = 'volume' | 'strength' | 'frequency' | 'muscles';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'volume', label: 'Volume' },
  { key: 'strength', label: 'Strength' },
  { key: 'frequency', label: 'Frequency' },
  { key: 'muscles', label: 'Muscles' },
];

function getStartOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatShortDate(dateStr: string): string {
  const d = new Date(dateStr);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export default function AnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<TabKey>('volume');

  const workoutLogs = useAppStore((s) => s.workoutLogs);
  const personalRecords = useAppStore((s) => s.personalRecords);
  const exercises = useAppStore((s) => s.exercises);
  const preferences = useAppStore((s) => s.preferences);

  const handleTabPress = useCallback((key: TabKey) => {
    setActiveTab(key);
  }, []);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Analytics</Text>
        <Text style={styles.subtitle}>Track your progress</Text>
      </View>

      <View style={styles.tabContainer}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              activeTab === tab.key && styles.tabActive,
            ]}
            onPress={() => handleTabPress(tab.key)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab.key && styles.tabTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'volume' && (
          <VolumeTab workoutLogs={workoutLogs} units={preferences.units} />
        )}
        {activeTab === 'strength' && (
          <StrengthTab
            workoutLogs={workoutLogs}
            personalRecords={personalRecords}
            exercises={exercises}
            units={preferences.units}
          />
        )}
        {activeTab === 'frequency' && (
          <FrequencyTab workoutLogs={workoutLogs} />
        )}
        {activeTab === 'muscles' && (
          <MusclesTab workoutLogs={workoutLogs} exercises={exercises} />
        )}
      </ScrollView>
    </View>
  );
}

// ─── VOLUME TAB ──────────────────────────────────────────────────────────────

function VolumeTab({ workoutLogs, units }: { workoutLogs: WorkoutLog[]; units: string }) {
  const weeklyVolume = useMemo(() => {
    const now = new Date('2026-07-20T00:00:00.000Z');
    const weeks: { label: string; volume: number; weekStart: Date }[] = [];

    for (let i = 7; i >= 0; i--) {
      const weekStart = getStartOfWeek(new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000));
      const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);

      const weekVolume = workoutLogs
        .filter((log) => {
          const logDate = new Date(log.date);
          return logDate >= weekStart && logDate < weekEnd;
        })
        .reduce((sum, log) => sum + log.totalVolume, 0);

      weeks.push({
        label: `W${8 - i}`,
        volume: weekVolume,
        weekStart,
      });
    }

    return weeks;
  }, [workoutLogs]);

  const maxVolume = useMemo(
    () => Math.max(...weeklyVolume.map((w) => w.volume), 1),
    [weeklyVolume]
  );

  const monthlyVolume = useMemo(() => {
    const now = new Date('2026-07-20T00:00:00.000Z');
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    return workoutLogs
      .filter((log) => new Date(log.date) >= monthStart)
      .reduce((sum, log) => sum + log.totalVolume, 0);
  }, [workoutLogs]);

  const avgVolumePerWorkout = useMemo(() => {
    if (workoutLogs.length === 0) return 0;
    const totalVol = workoutLogs.reduce((sum, log) => sum + log.totalVolume, 0);
    return Math.round(totalVol / workoutLogs.length);
  }, [workoutLogs]);

  const hasData = weeklyVolume.some((w) => w.volume > 0);

  if (!hasData) {
    return <EmptyState message="Not enough volume data yet. Log more workouts to see weekly trends." />;
  }

  const chartHeight = 180;

  return (
    <View>
      <Text style={styles.sectionTitle}>Weekly Volume</Text>
      <View style={styles.chartCard}>
        <Text style={styles.yAxisLabel}>
          {Math.round(maxVolume).toLocaleString()} {units}
        </Text>
        <View style={styles.barChart}>
          {weeklyVolume.map((week, index) => {
            const barHeight = week.volume > 0 ? (week.volume / maxVolume) * chartHeight : 2;
            return (
              <View key={index} style={styles.barColumn}>
                <View style={styles.barWrapper}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: barHeight,
                        backgroundColor: week.volume > 0 ? Colors.primary : Colors.surfaceLight,
                        opacity: week.volume > 0 ? 0.7 + (week.volume / maxVolume) * 0.3 : 0.3,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.barLabel}>{week.label}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Ionicons name="trending-up" size={20} color={Colors.primary} />
          <Text style={styles.statValue}>
            {monthlyVolume.toLocaleString()} {units}
          </Text>
          <Text style={styles.statLabel}>Total Volume This Month</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="barbell-outline" size={20} color={Colors.primary} />
          <Text style={styles.statValue}>
            {avgVolumePerWorkout.toLocaleString()} {units}
          </Text>
          <Text style={styles.statLabel}>Avg Per Workout</Text>
        </View>
      </View>
    </View>
  );
}

// ─── STRENGTH TAB ────────────────────────────────────────────────────────────

function StrengthTab({
  workoutLogs,
  personalRecords,
  exercises,
  units,
}: {
  workoutLogs: WorkoutLog[];
  personalRecords: PersonalRecord[];
  exercises: Exercise[];
  units: string;
}) {
  const { width: screenWidth } = useWindowDimensions();
  const exercisesWithData = useMemo(() => {
    const exerciseIds = new Set<string>();
    workoutLogs.forEach((log) => {
      log.exercises.forEach((ex) => {
        exerciseIds.add(ex.exerciseId);
      });
    });
    return exercises.filter((ex) => exerciseIds.has(ex.id));
  }, [workoutLogs, exercises]);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(
    exercisesWithData[0]?.id ?? ''
  );

  const handleExerciseSelect = useCallback((id: string) => {
    setSelectedExerciseId(id);
  }, []);

  const progressionData = useMemo(() => {
    if (!selectedExerciseId) return [];

    const dataPoints: { date: string; estimated1RM: number }[] = [];

    const sortedLogs = [...workoutLogs].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    sortedLogs.forEach((log) => {
      const exerciseLog = log.exercises.find(
        (ex) => ex.exerciseId === selectedExerciseId
      );
      if (!exerciseLog) return;

      let maxEstimated1rm = 0;
      exerciseLog.sets.forEach((set) => {
        if (!set.isWarmup && set.weight > 0 && set.reps > 0) {
          // Epley formula
          const e1rm = set.reps === 1 ? set.weight : set.weight * (1 + set.reps / 30);
          if (e1rm > maxEstimated1rm) {
            maxEstimated1rm = e1rm;
          }
        }
      });

      if (maxEstimated1rm > 0) {
        dataPoints.push({ date: log.date, estimated1RM: Math.round(maxEstimated1rm * 10) / 10 });
      }
    });

    return dataPoints;
  }, [workoutLogs, selectedExerciseId]);

  const currentPr = useMemo(() => {
    return personalRecords.find((pr) => pr.exerciseId === selectedExerciseId);
  }, [personalRecords, selectedExerciseId]);

  const current1rm = useMemo(() => {
    if (progressionData.length === 0) return 0;
    return progressionData[progressionData.length - 1].estimated1RM;
  }, [progressionData]);

  if (exercisesWithData.length === 0) {
    return <EmptyState message="Not enough strength data yet. Log workouts with progressive overload to track gains." />;
  }

  const chartWidth = screenWidth - 80;
  const chartHeight = 180;
  const padding = { top: 20, bottom: 30, left: 40, right: 20 };
  const plotWidth = chartWidth - padding.left - padding.right;
  const plotHeight = chartHeight - padding.top - padding.bottom;

  const minY = progressionData.length > 0 ? Math.min(...progressionData.map((d) => d.estimated1RM)) * 0.9 : 0;
  const maxY = progressionData.length > 0 ? Math.max(...progressionData.map((d) => d.estimated1RM)) * 1.1 : 100;

  const points = progressionData.map((d, i) => {
    const x = padding.left + (progressionData.length > 1 ? (i / (progressionData.length - 1)) * plotWidth : plotWidth / 2);
    const y = padding.top + plotHeight - ((d.estimated1RM - minY) / (maxY - minY || 1)) * plotHeight;
    return { x, y };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <View>
      <Text style={styles.sectionTitle}>Exercise Progression</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.exercisePicker}
        contentContainerStyle={styles.exercisePickerContent}
      >
        {exercisesWithData.map((ex) => (
          <TouchableOpacity
            key={ex.id}
            style={[
              styles.exerciseChip,
              selectedExerciseId === ex.id && styles.exerciseChipActive,
            ]}
            onPress={() => handleExerciseSelect(ex.id)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.exerciseChipText,
                selectedExerciseId === ex.id && styles.exerciseChipTextActive,
              ]}
            >
              {ex.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {progressionData.length < 2 ? (
        <EmptyState message="Need at least 2 data points to show progression. Keep training!" />
      ) : (
        <>
          <View style={styles.current1rmContainer}>
            <Text style={styles.current1rmLabel}>Current Estimated 1RM</Text>
            <Text style={styles.current1rmValue}>
              {current1rm} {units}
            </Text>
          </View>

          <View style={styles.chartCard}>
            <Svg width={chartWidth} height={chartHeight}>
              {/* Y-axis labels */}
              <SvgText
                x={padding.left - 5}
                y={padding.top + 4}
                textAnchor="end"
                fontSize={10}
                fill={Colors.textSecondary}
              >
                {Math.round(maxY)}
              </SvgText>
              <SvgText
                x={padding.left - 5}
                y={padding.top + plotHeight + 4}
                textAnchor="end"
                fontSize={10}
                fill={Colors.textSecondary}
              >
                {Math.round(minY)}
              </SvgText>

              {/* Grid lines */}
              <Line
                x1={padding.left}
                y1={padding.top}
                x2={padding.left + plotWidth}
                y2={padding.top}
                stroke={Colors.border}
                strokeWidth={0.5}
              />
              <Line
                x1={padding.left}
                y1={padding.top + plotHeight}
                x2={padding.left + plotWidth}
                y2={padding.top + plotHeight}
                stroke={Colors.border}
                strokeWidth={0.5}
              />

              {/* Line */}
              <Polyline
                points={polylinePoints}
                fill="none"
                stroke={Colors.primary}
                strokeWidth={2.5}
              />

              {/* Dots */}
              {points.map((p, i) => (
                <Circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r={5}
                  fill={Colors.primary}
                  stroke={Colors.background}
                  strokeWidth={2}
                />
              ))}

              {/* X-axis date labels */}
              {progressionData.length <= 8 &&
                progressionData.map((d, i) => (
                  <SvgText
                    key={i}
                    x={points[i].x}
                    y={chartHeight - 5}
                    textAnchor="middle"
                    fontSize={9}
                    fill={Colors.textSecondary}
                  >
                    {formatShortDate(d.date)}
                  </SvgText>
                ))}
              {progressionData.length > 8 && (
                <>
                  <SvgText
                    x={points[0].x}
                    y={chartHeight - 5}
                    textAnchor="middle"
                    fontSize={9}
                    fill={Colors.textSecondary}
                  >
                    {formatShortDate(progressionData[0].date)}
                  </SvgText>
                  <SvgText
                    x={points[points.length - 1].x}
                    y={chartHeight - 5}
                    textAnchor="middle"
                    fontSize={9}
                    fill={Colors.textSecondary}
                  >
                    {formatShortDate(progressionData[progressionData.length - 1].date)}
                  </SvgText>
                </>
              )}
            </Svg>
          </View>

          {currentPr && (
            <View style={styles.prCard}>
              <View style={styles.prCardHeader}>
                <Ionicons name="trophy" size={20} color={Colors.primary} />
                <Text style={styles.prCardTitle}>All Time PR</Text>
              </View>
              <View style={styles.prCardContent}>
                <View style={styles.prStat}>
                  <Text style={styles.prStatValue}>
                    {currentPr.weight} {units}
                  </Text>
                  <Text style={styles.prStatLabel}>Weight</Text>
                </View>
                <View style={styles.prStat}>
                  <Text style={styles.prStatValue}>{currentPr.reps} reps</Text>
                  <Text style={styles.prStatLabel}>Reps</Text>
                </View>
                <View style={styles.prStat}>
                  <Text style={styles.prStatValue}>
                    {currentPr.estimated1RM} {units}
                  </Text>
                  <Text style={styles.prStatLabel}>Est. 1RM</Text>
                </View>
              </View>
              <Text style={styles.prDate}>
                Set on {new Date(currentPr.date).toLocaleDateString()}
              </Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}

// ─── FREQUENCY TAB ───────────────────────────────────────────────────────────

function FrequencyTab({ workoutLogs }: { workoutLogs: WorkoutLog[] }) {
  const WEEKS_TO_SHOW = 12;
  const CELL_SIZE = 16;
  const CELL_GAP = 3;

  const heatmapData = useMemo(() => {
    const now = new Date('2026-07-20T00:00:00.000Z');
    // Find the Monday 12 weeks ago
    const startDate = getStartOfWeek(new Date(now.getTime() - (WEEKS_TO_SHOW - 1) * 7 * 24 * 60 * 60 * 1000));

    const workoutCountByDate: Record<string, number> = {};
    workoutLogs.forEach((log) => {
      const dateKey = new Date(log.date).toISOString().split('T')[0];
      workoutCountByDate[dateKey] = (workoutCountByDate[dateKey] ?? 0) + 1;
    });

    const grid: { date: string; count: number; dayOfWeek: number; weekIndex: number }[] = [];

    for (let week = 0; week < WEEKS_TO_SHOW; week++) {
      for (let day = 0; day < 7; day++) {
        const cellDate = new Date(startDate.getTime() + (week * 7 + day) * 24 * 60 * 60 * 1000);
        const dateKey = cellDate.toISOString().split('T')[0];
        grid.push({
          date: dateKey,
          count: workoutCountByDate[dateKey] ?? 0,
          dayOfWeek: day,
          weekIndex: week,
        });
      }
    }

    return grid;
  }, [workoutLogs]);

  const stats = useMemo(() => {
    const now = new Date('2026-07-20T00:00:00.000Z');
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthWorkouts = workoutLogs.filter(
      (log) => new Date(log.date) >= monthStart
    ).length;

    // Calculate streak
    let streak = 0;
    const today = new Date('2026-07-20T00:00:00.000Z');
    const checkDate = new Date(today);

    const workoutDates = new Set(
      workoutLogs.map((log) => new Date(log.date).toISOString().split('T')[0])
    );

    // Check if today or yesterday had a workout to start the streak
    const todayKey = checkDate.toISOString().split('T')[0];
    if (!workoutDates.has(todayKey)) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    while (true) {
      const key = checkDate.toISOString().split('T')[0];
      if (workoutDates.has(key)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    // Most active day
    const dayCounts: number[] = [0, 0, 0, 0, 0, 0, 0];
    workoutLogs.forEach((log) => {
      const day = new Date(log.date).getDay();
      dayCounts[day]++;
    });
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const maxDayIndex = dayCounts.indexOf(Math.max(...dayCounts));
    const mostActiveDay = dayCounts[maxDayIndex] > 0 ? dayNames[maxDayIndex] : 'N/A';

    return { thisMonthWorkouts, streak, mostActiveDay };
  }, [workoutLogs]);

  const hasData = workoutLogs.length > 0;

  if (!hasData) {
    return <EmptyState message="No workout history yet. Start logging workouts to see your training frequency." />;
  }

  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <View>
      <Text style={styles.sectionTitle}>Training Frequency</Text>

      <View style={styles.chartCard}>
        <View style={styles.heatmapContainer}>
          <View style={styles.heatmapDayLabels}>
            {dayLabels.map((label, i) => (
              <Text
                key={i}
                style={[
                  styles.heatmapDayLabel,
                  { height: CELL_SIZE + CELL_GAP, lineHeight: CELL_SIZE + CELL_GAP },
                ]}
              >
                {i % 2 === 0 ? label : ''}
              </Text>
            ))}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.heatmapGrid}>
              {Array.from({ length: WEEKS_TO_SHOW }).map((_, weekIdx) => (
                <View key={weekIdx} style={styles.heatmapColumn}>
                  {Array.from({ length: 7 }).map((_, dayIdx) => {
                    const cell = heatmapData.find(
                      (c) => c.weekIndex === weekIdx && c.dayOfWeek === dayIdx
                    );
                    const count = cell?.count ?? 0;
                    let bgColor = Colors.surface;
                    if (count === 1) {
                      bgColor = 'rgba(232, 255, 71, 0.4)';
                    } else if (count >= 2) {
                      bgColor = Colors.primary;
                    }
                    return (
                      <View
                        key={dayIdx}
                        style={[
                          styles.heatmapCell,
                          {
                            width: CELL_SIZE,
                            height: CELL_SIZE,
                            backgroundColor: bgColor,
                            marginBottom: CELL_GAP,
                            marginRight: CELL_GAP,
                          },
                        ]}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>

        <View style={styles.legendContainer}>
          <Text style={styles.legendLabel}>Less</Text>
          <View style={[styles.legendCell, { backgroundColor: Colors.surface }]} />
          <View style={[styles.legendCell, { backgroundColor: 'rgba(232, 255, 71, 0.4)' }]} />
          <View style={[styles.legendCell, { backgroundColor: Colors.primary }]} />
          <Text style={styles.legendLabel}>More</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
          <Text style={styles.statValue}>{stats.thisMonthWorkouts}</Text>
          <Text style={styles.statLabel}>Workouts This Month</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="flame-outline" size={20} color={Colors.accent} />
          <Text style={styles.statValue}>{stats.streak} days</Text>
          <Text style={styles.statLabel}>Current Streak</Text>
        </View>
      </View>

      <View style={[styles.statCard, { marginHorizontal: 20, marginTop: 12 }]}>
        <Ionicons name="star-outline" size={20} color={Colors.primary} />
        <Text style={styles.statValue}>{stats.mostActiveDay}</Text>
        <Text style={styles.statLabel}>Most Active Day</Text>
      </View>
    </View>
  );
}

// ─── MUSCLES TAB ─────────────────────────────────────────────────────────────

function MusclesTab({
  workoutLogs,
  exercises,
}: {
  workoutLogs: WorkoutLog[];
  exercises: Exercise[];
}) {
  const muscleFrequency = useMemo(() => {
    const now = new Date('2026-07-20T00:00:00.000Z');
    const fourWeeksAgo = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);

    const recentLogs = workoutLogs.filter(
      (log) => new Date(log.date) >= fourWeeksAgo
    );

    const muscleCounts: Record<string, number> = {};

    recentLogs.forEach((log) => {
      log.exercises.forEach((exLog) => {
        const exercise = exercises.find((e) => e.id === exLog.exerciseId);
        if (exercise) {
          exercise.primaryMuscles.forEach((muscle) => {
            muscleCounts[muscle] = (muscleCounts[muscle] ?? 0) + 1;
          });
          exercise.secondaryMuscles.forEach((muscle) => {
            muscleCounts[muscle] = (muscleCounts[muscle] ?? 0) + 0.5;
          });
        }
      });
    });

    return muscleCounts;
  }, [workoutLogs, exercises]);

  const muscleHeatmapData = useMemo(() => {
    const normalized: Record<string, number> = {};

    // Map common muscle names to heatmap keys
    const muscleMapping: Record<string, string> = {
      chest: 'chest',
      'upper chest': 'chest',
      'front delts': 'shoulders',
      'side delts': 'shoulders',
      'rear delts': 'shoulders',
      shoulders: 'shoulders',
      biceps: 'biceps',
      brachialis: 'biceps',
      triceps: 'biceps',
      forearms: 'forearms',
      core: 'abs',
      'hip flexors': 'abs',
      abs: 'abs',
      quads: 'quads',
      glutes: 'quads',
      hamstrings: 'quads',
      calves: 'calves',
      lats: 'chest',
      'mid back': 'chest',
      'lower back': 'abs',
      traps: 'shoulders',
      rhomboids: 'shoulders',
    };

    const aggregated: Record<string, number> = {};
    Object.entries(muscleFrequency).forEach(([muscle, count]) => {
      const key = muscleMapping[muscle] ?? muscle;
      aggregated[key] = (aggregated[key] ?? 0) + count;
    });

    const aggregatedMax = Math.max(...Object.values(aggregated), 1);
    Object.entries(aggregated).forEach(([key, count]) => {
      normalized[key] = count / aggregatedMax;
    });

    return normalized;
  }, [muscleFrequency]);

  const sortedMuscles = useMemo(() => {
    return Object.entries(muscleFrequency)
      .sort((a, b) => b[1] - a[1])
      .map(([muscle, count]) => ({ muscle, count }));
  }, [muscleFrequency]);

  const maxMuscleCount = useMemo(() => {
    return Math.max(...sortedMuscles.map((m) => m.count), 1);
  }, [sortedMuscles]);

  const hasData = sortedMuscles.length > 0;

  if (!hasData) {
    return <EmptyState message="No muscle training data yet. Log workouts to see which muscles you're targeting." />;
  }

  return (
    <View>
      <Text style={styles.sectionTitle}>Muscle Heatmap</Text>

      <View style={[styles.chartCard, { alignItems: 'center', paddingVertical: 24 }]}>
        <MuscleHeatmap muscleData={muscleHeatmapData} />
      </View>

      <Text style={[styles.sectionTitle, { marginTop: 24 }]}>
        Training Frequency (Last 4 Weeks)
      </Text>

      <View style={styles.muscleListCard}>
        {sortedMuscles.map((item, index) => {
          const barWidth = (item.count / maxMuscleCount) * 100;
          return (
            <View key={index} style={styles.muscleRow}>
              <Text style={styles.muscleName}>{item.muscle}</Text>
              <View style={styles.muscleBarContainer}>
                <View
                  style={[
                    styles.muscleBar,
                    { width: `${barWidth}%` },
                  ]}
                />
              </View>
              <Text style={styles.muscleCount}>{Math.round(item.count)}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ─── EMPTY STATE ─────────────────────────────────────────────────────────────

function EmptyState({ message }: { message: string }) {
  return (
    <View style={styles.emptyState}>
      <Ionicons name="analytics-outline" size={48} color={Colors.textSecondary} />
      <Text style={styles.emptyStateText}>{message}</Text>
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    color: Colors.text,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.background,
    fontFamily: Fonts.semiBold,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  sectionTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 18,
    color: Colors.text,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  chartCard: {
    backgroundColor: Colors.surface,
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  yAxisLabel: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  barChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 200,
    justifyContent: 'space-between',
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
  },
  barWrapper: {
    flex: 1,
    justifyContent: 'flex-end',
    width: '100%',
    alignItems: 'center',
  },
  bar: {
    width: '60%',
    borderRadius: 4,
    minHeight: 2,
  },
  barLabel: {
    fontFamily: Fonts.regular,
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginTop: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.text,
    marginTop: 8,
  },
  statLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  // Strength tab
  exercisePicker: {
    marginBottom: 16,
    maxHeight: 44,
  },
  exercisePickerContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  exerciseChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  exerciseChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  exerciseChipText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  exerciseChipTextActive: {
    color: Colors.background,
    fontFamily: Fonts.semiBold,
  },
  current1rmContainer: {
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  current1rmLabel: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  current1rmValue: {
    fontFamily: Fonts.bold,
    fontSize: 32,
    color: Colors.primary,
    marginTop: 4,
  },
  prCard: {
    backgroundColor: Colors.surface,
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  prCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  prCardTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.text,
  },
  prCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  prStat: {
    alignItems: 'center',
  },
  prStatValue: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    color: Colors.text,
  },
  prStatLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  prDate: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 12,
  },
  // Frequency tab
  heatmapContainer: {
    flexDirection: 'row',
  },
  heatmapDayLabels: {
    marginRight: 8,
  },
  heatmapDayLabel: {
    fontFamily: Fonts.regular,
    fontSize: 10,
    color: Colors.textSecondary,
  },
  heatmapGrid: {
    flexDirection: 'row',
  },
  heatmapColumn: {
    flexDirection: 'column',
  },
  heatmapCell: {
    borderRadius: 3,
  },
  legendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 4,
  },
  legendLabel: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.textSecondary,
    marginHorizontal: 4,
  },
  legendCell: {
    width: 14,
    height: 14,
    borderRadius: 3,
  },
  // Muscles tab
  muscleListCard: {
    backgroundColor: Colors.surface,
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  muscleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  muscleName: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.text,
    width: 90,
    textTransform: 'capitalize',
  },
  muscleBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 4,
    marginHorizontal: 8,
    overflow: 'hidden',
  },
  muscleBar: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  muscleCount: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.textSecondary,
    width: 30,
    textAlign: 'right',
  },
  // Empty state
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyStateText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 20,
  },
});
