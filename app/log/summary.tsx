import React, { useState, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import { getRecordTypeForExercise, formatSetDisplay } from '@/utils/exercise-format';
import type { ExerciseRecordType } from '@/store/types';

export default function WorkoutSummaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const workoutLogs = useAppStore((s) => s.workoutLogs);
  const exercises = useAppStore((s) => s.exercises);
  const personalRecords = useAppStore((s) => s.personalRecords);

  const [notes, setNotes] = useState('');
  const [sharePressed, setSharePressed] = useState(false);

  const latestLog = useMemo(() => {
    if (workoutLogs.length === 0) return null;
    return workoutLogs[workoutLogs.length - 1];
  }, [workoutLogs]);

  const stats = useMemo(() => {
    if (!latestLog) {
      return { duration: 0, volume: 0, sets: 0, exerciseCount: 0 };
    }

    const totalSets = latestLog.exercises.reduce(
      (count, ex) => count + ex.sets.length,
      0
    );

    return {
      duration: latestLog.duration,
      volume: Math.round(latestLog.totalVolume),
      sets: totalSets,
      exerciseCount: latestLog.exercises.length,
    };
  }, [latestLog]);

  const prs = useMemo(() => {
    if (!latestLog) return [];

    return personalRecords.filter((pr) => pr.workoutLogId === latestLog.id);
  }, [latestLog, personalRecords]);

  const musclesTrained = useMemo(() => {
    if (!latestLog) return [];

    const muscleSet = new Set<string>();
    latestLog.exercises.forEach((exLog) => {
      const exerciseInfo = exercises.find((e) => e.id === exLog.exerciseId);
      if (exerciseInfo) {
        exerciseInfo.primaryMuscles.forEach((m) => muscleSet.add(m));
        exerciseInfo.secondaryMuscles.forEach((m) => muscleSet.add(m));
      }
    });

    return Array.from(muscleSet);
  }, [latestLog, exercises]);

  const getExerciseName = useCallback(
    (exerciseId: string) => {
      const ex = exercises.find((e) => e.id === exerciseId);
      return ex?.name ?? 'Unknown Exercise';
    },
    [exercises]
  );

  const getExerciseRecordType = useCallback(
    (exerciseId: string): ExerciseRecordType => {
      return getRecordTypeForExercise(exerciseId, exercises);
    },
    [exercises]
  );

  const handleSaveAndClose = useCallback(() => {
    router.replace('/(tabs)');
  }, [router]);

  const handleShare = useCallback(() => {
    setSharePressed(true);
    Alert.alert('Shared', 'Workout summary has been shared!');
  }, []);

  const formatDuration = useCallback((minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hrs}h ${mins}m`;
  }, []);

  // Edge case: no workout data
  if (!latestLog) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.emptyState}>
          <Ionicons name="alert-circle-outline" size={64} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>No Workout Data</Text>
          <Text style={styles.emptySubtitle}>
            Complete a workout to see your summary here.
          </Text>
          <TouchableOpacity style={styles.backButton} onPress={handleSaveAndClose}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.checkCircle}>
          <Ionicons name="checkmark" size={36} color={Colors.success} />
        </View>
        <Text style={styles.headerTitle}>Workout Complete</Text>
        <Text style={styles.headerSubtitle}>Great job finishing your session!</Text>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Ionicons name="time-outline" size={22} color={Colors.primary} />
          <Text style={styles.statValue}>{formatDuration(stats.duration)}</Text>
          <Text style={styles.statLabel}>Duration</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="barbell-outline" size={22} color={Colors.primary} />
          <Text style={styles.statValue}>{stats.volume.toLocaleString()} kg</Text>
          <Text style={styles.statLabel}>Total Volume</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="layers-outline" size={22} color={Colors.primary} />
          <Text style={styles.statValue}>{stats.sets}</Text>
          <Text style={styles.statLabel}>Sets</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="fitness-outline" size={22} color={Colors.primary} />
          <Text style={styles.statValue}>{stats.exerciseCount}</Text>
          <Text style={styles.statLabel}>Exercises</Text>
        </View>
      </View>

      {/* PRs Section */}
      {prs.length > 0 && (
        <View style={styles.prSection}>
          <View style={styles.prHeader}>
            <Ionicons name="trophy" size={22} color="#FFD700" />
            <Text style={styles.prHeaderText}>New Personal Records!</Text>
          </View>
          {prs.map((pr, index) => (
            <View key={`pr-${pr.exerciseId}-${index}`} style={styles.prCard}>
              <View style={styles.prIconContainer}>
                <Ionicons name="trophy" size={18} color="#FFD700" />
              </View>
              <View style={styles.prInfo}>
                <Text style={styles.prExerciseName}>{getExerciseName(pr.exerciseId)}</Text>
                <Text style={styles.prDetails}>
                  {formatSetDisplay(getExerciseRecordType(pr.exerciseId), pr.weight, pr.reps, 'kg')}
                </Text>
                {getExerciseRecordType(pr.exerciseId) === 'weight_reps' && (
                  <Text style={styles.prEstimate}>
                    Est. 1RM: {pr.estimated1RM} kg
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Muscles Trained */}
      {musclesTrained.length > 0 && (
        <View style={styles.musclesSection}>
          <Text style={styles.sectionTitle}>Muscles Trained</Text>
          <View style={styles.muscleChips}>
            {musclesTrained.map((muscle) => (
              <View key={muscle} style={styles.muscleChip}>
                <Text style={styles.muscleChipText}>{muscle}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Notes */}
      <View style={styles.notesSection}>
        <Text style={styles.sectionTitle}>Workout Notes</Text>
        <TextInput
          style={styles.notesInput}
          placeholder="How did this workout feel? Any notes for next time..."
          placeholderTextColor={Colors.textSecondary}
          multiline
          value={notes}
          onChangeText={setNotes}
          textAlignVertical="top"
        />
      </View>

      {/* Actions */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity style={styles.saveButton} onPress={handleSaveAndClose}>
          <Ionicons name="checkmark-circle" size={20} color={Colors.background} />
          <Text style={styles.saveButtonText}>Save & Close</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.shareButton, sharePressed && styles.shareButtonPressed]}
          onPress={handleShare}
        >
          <Ionicons name="share-outline" size={20} color={Colors.text} />
          <Text style={styles.shareButtonText}>Share</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 20,
    color: Colors.text,
    marginTop: 16,
  },
  emptySubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  backButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },
  backButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.background,
  },
  // Header
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  checkCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(46, 213, 115, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 26,
    color: Colors.text,
  },
  headerSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 6,
  },
  // Stats grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    width: '47%',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    flexGrow: 1,
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.text,
    marginTop: 8,
  },
  statLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  // PRs
  prSection: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  prHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  prHeaderText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: '#FFD700',
  },
  prCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  prIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 215, 0, 0.12)',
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
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.primary,
    marginTop: 2,
  },
  prEstimate: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  // Muscles
  musclesSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.text,
    marginBottom: 12,
  },
  muscleChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  muscleChip: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  muscleChipText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.text,
    textTransform: 'capitalize',
  },
  // Notes
  notesSection: {
    marginBottom: 28,
  },
  notesInput: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    padding: 14,
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.text,
    minHeight: 80,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  // Actions
  actionsContainer: {
    gap: 12,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  saveButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.background,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  shareButtonPressed: {
    borderColor: Colors.primary,
  },
  shareButtonText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.text,
  },
});
