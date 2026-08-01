import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "@/constants/Colors";
import { Fonts } from "@/constants/Typography";
import { useAppStore } from "@/store/useAppStore";
import { EditExerciseModal } from "@/components/edit-exercise-modal";
import type { Exercise } from "@/store/types";
import { formatSetDisplay } from "@/utils/exercise-format";

function getDifficultyColor(difficulty: Exercise["difficulty"]): string {
  switch (difficulty) {
    case "beginner":
      return Colors.success;
    case "intermediate":
      return "#FFD93D";
    case "advanced":
      return Colors.accent;
  }
}

function getRecordTypeLabel(recordType: Exercise["recordType"]): string {
  switch (recordType) {
    case "weight_reps":
      return "Weight & Reps";
    case "reps":
      return "Reps Only";
    case "duration":
      return "Duration";
    case "reps_duration":
      return "Reps + Duration";
    default:
      return "Weight & Reps";
  }
}

function getRecordTypeIcon(recordType: Exercise["recordType"]): "barbell-outline" | "repeat-outline" | "timer-outline" | "layers-outline" {
  switch (recordType) {
    case "weight_reps":
      return "barbell-outline";
    case "reps":
      return "repeat-outline";
    case "duration":
      return "timer-outline";
    case "reps_duration":
      return "layers-outline";
    default:
      return "barbell-outline";
  }
}

interface ExerciseHistory {
  date: string;
  bestWeight: number;
  bestReps: number;
  totalVolume: number;
}

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [showEditModal, setShowEditModal] = useState(false);

  const exercises = useAppStore((state) => state.exercises);
  const workoutLogs = useAppStore((state) => state.workoutLogs);
  const preferences = useAppStore((state) => state.preferences);

  const exercise = useMemo(
    () => exercises.find((e) => e.id === id),
    [exercises, id]
  );

  const relatedExercises = useMemo(() => {
    if (!exercise) return [];
    return exercises
      .filter((e) => e.category === exercise.category && e.id !== exercise.id)
      .slice(0, 4);
  }, [exercises, exercise]);

  const exerciseHistory = useMemo((): ExerciseHistory[] => {
    if (!id) return [];

    const history: ExerciseHistory[] = [];

    for (const log of workoutLogs) {
      const exerciseLog = log.exercises.find((el) => el.exerciseId === id);
      if (exerciseLog && exerciseLog.sets.length > 0) {
        let bestWeight = 0;
        let bestReps = 0;
        let totalVolume = 0;

        for (const set of exerciseLog.sets) {
          if (set.weight > bestWeight) {
            bestWeight = set.weight;
            bestReps = set.reps;
          } else if (set.weight === bestWeight && set.reps > bestReps) {
            bestReps = set.reps;
          }
          totalVolume += set.weight * set.reps;
        }

        history.push({
          date: log.date,
          bestWeight,
          bestReps,
          totalVolume,
        });
      }
    }

    return history
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [workoutLogs, id]);

  const addPersonalRecord = useAppStore((state) => state.actions.addPersonalRecord);
  const deleteExercise = useAppStore((state) => state.actions.deleteExercise);

  const handleLogPr = useCallback(() => {
    if (!exercise || exerciseHistory.length === 0) return;
    const best = exerciseHistory[0];
    const estimated1rm = Math.round(best.bestWeight * (1 + best.bestReps / 30));
    addPersonalRecord({
      exerciseId: exercise.id,
      weight: best.bestWeight,
      reps: best.bestReps,
      estimated1RM: estimated1rm,
      date: new Date().toISOString(),
      workoutLogId: '',
    });
    const prDisplay = formatSetDisplay(exercise.recordType, best.bestWeight, best.bestReps, preferences.units);
    const estimateText = exercise.recordType === 'weight_reps' ? ` (est. 1RM: ${estimated1rm} ${preferences.units})` : '';
    Alert.alert('PR Logged', `${exercise.name}: ${prDisplay}${estimateText}`);
  }, [exercise, exerciseHistory, addPersonalRecord, preferences.units]);

  const handleAddToWorkout = useCallback(() => {
    Alert.alert(
      "Add to Workout",
      `${exercise?.name ?? "This exercise"} will be added to your current workout.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "OK",
          onPress: () => {
            router.back();
          },
        },
      ]
    );
  }, [exercise]);

  const handleRelatedExercisePress = useCallback((exerciseId: string) => {
    router.push(`/exercises/${exerciseId}`);
  }, []);

  const handleGoBack = useCallback(() => {
    router.back();
  }, []);

  const handleEdit = useCallback(() => {
    setShowEditModal(true);
  }, []);

  const handleEditClose = useCallback(() => {
    setShowEditModal(false);
  }, []);

  const handleEditSuccess = useCallback(() => {
    setShowEditModal(false);
  }, []);

  const handleDelete = useCallback(() => {
    if (!exercise) return;
    Alert.alert(
      "Delete Exercise",
      `Are you sure you want to delete "${exercise.name}"? This action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteExercise(exercise.id);
            router.back();
          },
        },
      ]
    );
  }, [exercise, deleteExercise]);

  const formatDate = useCallback((dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, []);

  if (!exercises || exercises.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!exercise) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={48} color={Colors.accent} />
        <Text style={styles.errorTitle}>Exercise Not Found</Text>
        <Text style={styles.errorSubtitle}>
          The exercise you are looking for does not exist or has been removed.
        </Text>
        <Pressable style={styles.errorButton} onPress={handleGoBack}>
          <Text style={styles.errorButtonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const units = preferences.units;

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 80 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View style={[styles.heroSection, { paddingTop: insets.top + 12 }]}>
          <View style={styles.heroTopRow}>
            <Pressable style={styles.backButton} onPress={handleGoBack}>
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </Pressable>
            <View style={styles.heroActions}>
              <Pressable style={styles.editButton} onPress={handleEdit}>
                <Ionicons name="create-outline" size={20} color={Colors.primary} />
                <Text style={styles.editButtonText}>Edit</Text>
              </Pressable>
              <Pressable style={styles.deleteIconButton} onPress={handleDelete}>
                <Ionicons name="trash-outline" size={20} color={Colors.accent} />
              </Pressable>
            </View>
          </View>
          <Text style={styles.heroTitle}>{exercise.name}</Text>
          <View style={styles.heroBadges}>
            <View
              style={[
                styles.difficultyBadge,
                { backgroundColor: getDifficultyColor(exercise.difficulty) + "20" },
              ]}
            >
              <View
                style={[
                  styles.difficultyDot,
                  { backgroundColor: getDifficultyColor(exercise.difficulty) },
                ]}
              />
              <Text
                style={[
                  styles.difficultyBadgeText,
                  { color: getDifficultyColor(exercise.difficulty) },
                ]}
              >
                {exercise.difficulty}
              </Text>
            </View>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{exercise.category}</Text>
            </View>
            <View style={styles.recordTypeBadge}>
              <Ionicons name={getRecordTypeIcon(exercise.recordType)} size={12} color={Colors.primary} />
              <Text style={styles.recordTypeBadgeText}>
                {getRecordTypeLabel(exercise.recordType)}
              </Text>
            </View>
          </View>
        </View>

        {/* Info Cards */}
        <View style={styles.infoCardsRow}>
          <View style={styles.infoCard}>
            <Ionicons name="fitness-outline" size={20} color={Colors.primary} />
            <Text style={styles.infoCardLabel}>Primary</Text>
            <Text style={styles.infoCardValue} numberOfLines={2}>
              {exercise.primaryMuscles.join(", ")}
            </Text>
          </View>
          <View style={styles.infoCard}>
            <Ionicons name="body-outline" size={20} color={Colors.textSecondary} />
            <Text style={styles.infoCardLabel}>Secondary</Text>
            <Text style={styles.infoCardValue} numberOfLines={2}>
              {exercise.secondaryMuscles.length > 0
                ? exercise.secondaryMuscles.join(", ")
                : "None"}
            </Text>
          </View>
          <View style={styles.infoCard}>
            <Ionicons name="barbell-outline" size={20} color={Colors.textSecondary} />
            <Text style={styles.infoCardLabel}>Equipment</Text>
            <Text style={styles.infoCardValue} numberOfLines={2}>
              {exercise.equipment}
            </Text>
          </View>
        </View>

        {/* Instructions Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions</Text>
          <View style={styles.instructionsList}>
            {exercise.instructions.map((step, index) => (
              <View key={index} style={styles.instructionRow}>
                <View style={styles.instructionNumber}>
                  <Text style={styles.instructionNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.instructionText}>{step}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* History Section */}
        {exerciseHistory.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent History</Text>
            <View style={styles.historyList}>
              {exerciseHistory.map((entry, index) => (
                <View key={index} style={styles.historyRow}>
                  <Text style={styles.historyDate}>{formatDate(entry.date)}</Text>
                  <View style={styles.historyStats}>
                    <Text style={styles.historyBestSet}>
                      {formatSetDisplay(exercise.recordType, entry.bestWeight, entry.bestReps, units)}
                    </Text>
                    {exercise.recordType === 'weight_reps' && (
                      <Text style={styles.historyVolume}>
                        Vol: {entry.totalVolume.toLocaleString()}
                        {units}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Variations / Related Exercises */}
        {relatedExercises.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Related Exercises</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.relatedRow}
            >
              {relatedExercises.map((related) => (
                <Pressable
                  key={related.id}
                  style={styles.relatedCard}
                  onPress={() => handleRelatedExercisePress(related.id)}
                >
                  <Text style={styles.relatedCardName} numberOfLines={2}>
                    {related.name}
                  </Text>
                  <View style={styles.relatedCardMeta}>
                    <View
                      style={[
                        styles.relatedDifficultyDot,
                        {
                          backgroundColor: getDifficultyColor(related.difficulty),
                        },
                      ]}
                    />
                    <Text style={styles.relatedCardEquipment}>
                      {related.equipment}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>

      {/* Bottom Action */}
      <View style={[styles.bottomAction, { paddingBottom: insets.bottom + 16 }]}>
        {exerciseHistory.length > 0 && (
          <Pressable style={styles.logPRButton} onPress={handleLogPr}>
            <Ionicons name="trophy-outline" size={20} color={Colors.accent} />
            <Text style={styles.logPRButtonText}>Log PR</Text>
          </Pressable>
        )}
        <Pressable style={styles.addButton} onPress={handleAddToWorkout}>
          <Ionicons name="add-circle-outline" size={22} color={Colors.background} />
          <Text style={styles.addButtonText}>Add to Workout</Text>
        </Pressable>
      </View>

      <EditExerciseModal
        visible={showEditModal}
        exercise={exercise}
        onClose={handleEditClose}
        onSuccess={handleEditSuccess}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  errorContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  errorTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 20,
    color: Colors.text,
    marginTop: 16,
  },
  errorSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    marginTop: 8,
  },
  errorButton: {
    marginTop: 24,
    backgroundColor: Colors.surface,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  errorButtonText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  heroSection: {
    marginBottom: 20,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: `${Colors.primary}15`,
    borderWidth: 1,
    borderColor: `${Colors.primary}40`,
  },
  editButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.primary,
  },
  heroActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  deleteIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${Colors.accent}15`,
    borderWidth: 1,
    borderColor: `${Colors.accent}40`,
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    color: Colors.text,
    marginBottom: 12,
  },
  heroBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  difficultyBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  difficultyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  difficultyBadgeText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    textTransform: "capitalize",
  },
  categoryBadge: {
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  categoryBadgeText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.textSecondary,
    textTransform: "capitalize",
  },
  recordTypeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${Colors.primary}15`,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 5,
  },
  recordTypeBadgeText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.primary,
  },
  infoCardsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
  infoCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  infoCardLabel: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: Colors.textSecondary,
    textTransform: "uppercase",
  },
  infoCardValue: {
    fontFamily: Fonts.semiBold,
    fontSize: 12,
    color: Colors.text,
    textAlign: "center",
    textTransform: "capitalize",
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 18,
    color: Colors.text,
    marginBottom: 14,
  },
  instructionsList: {
    gap: 12,
  },
  instructionRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  instructionNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surfaceLight,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  instructionNumberText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  instructionText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.text,
    lineHeight: 21,
    flex: 1,
    paddingTop: 4,
  },
  historyList: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  historyDate: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  historyStats: {
    alignItems: "flex-end",
    gap: 2,
  },
  historyBestSet: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.text,
  },
  historyVolume: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  relatedRow: {
    gap: 12,
  },
  relatedCard: {
    width: 150,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: "space-between",
    minHeight: 90,
  },
  relatedCardName: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.text,
    marginBottom: 8,
  },
  relatedCardMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  relatedDifficultyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  relatedCardEquipment: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.textSecondary,
    textTransform: "capitalize",
  },
  bottomAction: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 16,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  logPRButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: `${Colors.accent}15`,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.accent,
    paddingVertical: 12,
    gap: 6,
    marginBottom: 10,
  },
  logPRButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.accent,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
  },
  addButtonText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.background,
  },
});
