import React, { useState, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  LayoutAnimation,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import type { WorkoutDay, WorkoutExercise, Exercise } from '@/store/types';
import { formatExerciseDetails, getRecordTypeForExercise } from '@/utils/exercise-format';

const DAY_PRESETS = ['Day A', 'Day B', 'Day C', 'Push Day', 'Pull Day', 'Leg Day', 'Upper Body', 'Lower Body'];

interface ExercisePickerProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (exercise: Exercise) => void;
}

function ExercisePicker({ visible, onClose, onSelect }: ExercisePickerProps) {
  const insets = useSafeAreaInsets();
  const exercises = useAppStore((state) => state.exercises);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const cats = new Set<string>();
    exercises.forEach((ex) => cats.add(ex.category));
    return ['All', ...Array.from(cats).sort()];
  }, [exercises]);

  const filteredExercises = useMemo(() => {
    let result = exercises;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        (ex) =>
          ex.name.toLowerCase().includes(query) ||
          ex.primaryMuscles.some((m) => m.toLowerCase().includes(query)) ||
          ex.equipment.toLowerCase().includes(query) ||
          ex.category.toLowerCase().includes(query)
      );
    }

    if (selectedCategory !== 'All') {
      result = result.filter((ex) => ex.category === selectedCategory);
    }

    return result;
  }, [exercises, searchQuery, selectedCategory]);

  const handleClose = useCallback(() => {
    setSearchQuery('');
    setSelectedCategory('All');
    onClose();
  }, [onClose]);

  const handleSelect = useCallback(
    (exercise: Exercise) => {
      onSelect(exercise);
      setSearchQuery('');
      setSelectedCategory('All');
    },
    [onSelect]
  );

  const renderExerciseItem = useCallback(
    ({ item }: { item: Exercise }) => (
      <Pressable
        style={styles.pickerExerciseItem}
        onPress={() => handleSelect(item)}
      >
        <View style={styles.pickerExerciseContent}>
          <View style={styles.pickerExerciseHeader}>
            <Text style={styles.pickerExerciseName} numberOfLines={1}>
              {item.name}
            </Text>
            {item.isCustom && (
              <View style={styles.customBadge}>
                <Text style={styles.customBadgeText}>Custom</Text>
              </View>
            )}
          </View>
          <View style={styles.pickerExerciseMeta}>
            <Text style={styles.pickerExerciseCategory}>{item.category}</Text>
            <Text style={styles.pickerExerciseEquipment}>{item.equipment}</Text>
          </View>
        </View>
        <Ionicons name="add-circle" size={24} color={Colors.primary} />
      </Pressable>
    ),
    [handleSelect]
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View style={[styles.pickerOverlay, { paddingTop: insets.top }]}>
        <View style={[styles.pickerContainer, { paddingBottom: insets.bottom }]}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>Choose Exercise</Text>
            <Pressable onPress={handleClose} style={styles.pickerCloseBtn}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </Pressable>
          </View>

          <View style={styles.pickerSearchContainer}>
            <Ionicons name="search" size={18} color={Colors.textSecondary} />
            <TextInput
              style={styles.pickerSearchInput}
              placeholder="Search exercises..."
              placeholderTextColor={Colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCorrect={false}
              autoCapitalize="none"
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={Colors.textSecondary} />
              </Pressable>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pickerCategoryRow}
            style={styles.pickerCategoryScroll}
          >
            {categories.map((cat) => (
              <Pressable
                key={cat}
                style={[
                  styles.pickerCategoryChip,
                  selectedCategory === cat && styles.pickerCategoryChipActive,
                ]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text
                  style={[
                    styles.pickerCategoryText,
                    selectedCategory === cat && styles.pickerCategoryTextActive,
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <Text style={styles.pickerResultCount}>
            {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''}
          </Text>

          <FlatList
            data={filteredExercises}
            keyExtractor={(item) => item.id}
            renderItem={renderExerciseItem}
            contentContainerStyle={styles.pickerList}
            showsVerticalScrollIndicator={false}
            initialNumToRender={20}
          />
        </View>
      </View>
    </Modal>
  );
}

export default function ProgramDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});
  const [isEditMode, setIsEditMode] = useState(false);
  const [showAddDayModal, setShowAddDayModal] = useState(false);
  const [newDayName, setNewDayName] = useState('');
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [pickerTargetDayId, setPickerTargetDayId] = useState<string | null>(null);
  const [pickerReplaceIndex, setPickerReplaceIndex] = useState<number | null>(null);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [showRenameDayModal, setShowRenameDayModal] = useState(false);
  const [renameDayId, setRenameDayId] = useState<string | null>(null);
  const [renameDayValue, setRenameDayValue] = useState('');

  const programs = useAppStore((state) => state.programs);
  const exercises = useAppStore((state) => state.exercises);
  const preferences = useAppStore((state) => state.preferences);
  const actions = useAppStore((state) => state.actions);

  const program = useMemo(
    () => programs.find((p) => p.id === id),
    [programs, id]
  );

  const exerciseMap = useMemo(() => {
    const map: Record<string, string> = {};
    exercises.forEach((ex) => {
      map[ex.id] = ex.name;
    });
    return map;
  }, [exercises]);

  const formatWeight = useCallback(
    (weight: number) => {
      if (preferences.units === 'lbs') {
        return `${Math.round(weight * 2.205)} lbs`;
      }
      return `${weight} kg`;
    },
    [preferences.units]
  );

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleToggleEdit = useCallback(() => {
    setIsEditMode((prev) => !prev);
  }, []);

  const handleToggleDay = useCallback((dayId: string) => {
    setExpandedDays((prev) => ({
      ...prev,
      [dayId]: !prev[dayId],
    }));
  }, []);

  const handleStartWorkout = useCallback(
    (day: WorkoutDay) => {
      if (!program) return;
      actions.startWorkout(day.name, program.id, day.id);
      router.push('/log/active');
    },
    [program, actions, router]
  );

  const handleOpenExercisePicker = useCallback((dayId: string, replaceIndex?: number) => {
    setPickerTargetDayId(dayId);
    setPickerReplaceIndex(replaceIndex !== undefined ? replaceIndex : null);
    setShowExercisePicker(true);
  }, []);

  const handleExerciseSelected = useCallback(
    (exercise: Exercise) => {
      if (!program || !pickerTargetDayId) return;

      const newExercise: WorkoutExercise = {
        exerciseId: exercise.id,
        sets: 3,
        reps: exercise.recordType === 'duration' ? 30 : 10,
        weight: 0,
        restTime: 90,
        notes: '',
      };

      if (pickerReplaceIndex !== null) {
        actions.replaceExerciseInProgram(program.id, pickerTargetDayId, pickerReplaceIndex, newExercise);
      } else {
        actions.addExerciseToProgram(program.id, pickerTargetDayId, newExercise);
      }

      setShowExercisePicker(false);
      setPickerTargetDayId(null);
      setPickerReplaceIndex(null);
    },
    [program, pickerTargetDayId, pickerReplaceIndex, actions]
  );

  const handleRemoveExercise = useCallback(
    (dayId: string, exerciseIndex: number, exerciseName: string) => {
      if (!program) return;
      Alert.alert(
        'Remove Exercise',
        `Remove "${exerciseName}" from this day?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => actions.removeExerciseFromProgram(program.id, dayId, exerciseIndex),
          },
        ]
      );
    },
    [program, actions]
  );

  const handleSwapExercise = useCallback(
    (dayId: string, exerciseIndex: number) => {
      handleOpenExercisePicker(dayId, exerciseIndex);
    },
    [handleOpenExercisePicker]
  );

  // Feature 1: Drag to reorder exercises
  const handleMoveExercise = useCallback(
    (dayId: string, fromIndex: number, direction: 'up' | 'down') => {
      if (!program) return;
      const day = program.days.find((d) => d.id === dayId);
      if (!day) return;

      const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
      if (toIndex < 0 || toIndex >= day.exercises.length) return;

      const newExercises = [...day.exercises];
      const temp = newExercises[fromIndex];
      newExercises[fromIndex] = newExercises[toIndex];
      newExercises[toIndex] = temp;

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      actions.reorderExercisesInDay(program.id, dayId, newExercises);
    },
    [program, actions]
  );

  const handleMoveDay = useCallback(
    (dayIndex: number, direction: 'up' | 'down') => {
      if (!program) return;
      const days = [...program.days];
      const targetIndex = direction === 'up' ? dayIndex - 1 : dayIndex + 1;
      if (targetIndex < 0 || targetIndex >= days.length) return;

      const temp = days[dayIndex];
      days[dayIndex] = days[targetIndex];
      days[targetIndex] = temp;

      actions.updateProgram(program.id, { days });
    },
    [program, actions]
  );

  const handleOpenAddDayModal = useCallback(() => {
    setNewDayName('');
    setShowAddDayModal(true);
  }, []);

  const handleCloseAddDayModal = useCallback(() => {
    setShowAddDayModal(false);
    setNewDayName('');
  }, []);

  const handleAddDay = useCallback(() => {
    if (!program) return;
    const name = newDayName.trim();
    if (!name) return;

    actions.addDayToProgram(program.id, name);
    setShowAddDayModal(false);
    setNewDayName('');
  }, [program, actions, newDayName]);

  const handleSelectPreset = useCallback((preset: string) => {
    setNewDayName(preset);
  }, []);

  const handleRemoveDay = useCallback(
    (dayId: string, dayName: string) => {
      if (!program) return;
      Alert.alert(
        'Remove Day',
        `Are you sure you want to remove "${dayName}" and all its exercises?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => actions.removeDayFromProgram(program.id, dayId),
          },
        ]
      );
    },
    [program, actions]
  );

  const handleDeleteProgram = useCallback(() => {
    if (!program) return;
    Alert.alert(
      'Delete Program',
      `Are you sure you want to delete "${program.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            actions.deleteProgram(program.id);
            router.back();
          },
        },
      ]
    );
  }, [program, actions, router]);

  const handleOpenRename = useCallback(() => {
    if (!program) return;
    setRenameValue(program.name);
    setShowRenameModal(true);
  }, [program]);

  const handleCloseRename = useCallback(() => {
    setShowRenameModal(false);
    setRenameValue('');
  }, []);

  const handleSaveRename = useCallback(() => {
    if (!program) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      Alert.alert('Name Required', 'Please enter a program name.');
      return;
    }
    actions.updateProgram(program.id, { name: trimmed });
    setShowRenameModal(false);
    setRenameValue('');
  }, [program, renameValue, actions]);

  const handleOpenRenameDay = useCallback((dayId: string, currentName: string) => {
    setRenameDayId(dayId);
    setRenameDayValue(currentName);
    setShowRenameDayModal(true);
  }, []);

  const handleCloseRenameDay = useCallback(() => {
    setShowRenameDayModal(false);
    setRenameDayId(null);
    setRenameDayValue('');
  }, []);

  const handleSaveRenameDay = useCallback(() => {
    if (!program || !renameDayId) return;
    const trimmed = renameDayValue.trim();
    if (!trimmed) {
      Alert.alert('Name Required', 'Please enter a day name.');
      return;
    }
    actions.renameDayInProgram(program.id, renameDayId, trimmed);
    setShowRenameDayModal(false);
    setRenameDayId(null);
    setRenameDayValue('');
  }, [program, renameDayId, renameDayValue, actions]);

  if (!program) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Ionicons name="alert-circle-outline" size={48} color={Colors.accent} />
        <Text style={styles.errorText}>Program not found</Text>
        <Pressable style={styles.retryButton} onPress={handleBack}>
          <Text style={styles.retryButtonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Pressable style={styles.programNameRow} onPress={handleOpenRename} accessibilityRole="button" accessibilityLabel="Rename program">
              <Text style={styles.programName} numberOfLines={2}>{program.name}</Text>
              <View style={styles.renameButton}>
                <Ionicons name="pencil-outline" size={18} color={Colors.primary} />
              </View>
            </Pressable>
            <View style={styles.headerActions}>
              {!program.isTemplate && (
                <Pressable
                  style={styles.deleteButton}
                  onPress={handleDeleteProgram}
                >
                  <Ionicons name="trash-outline" size={20} color={Colors.accent} />
                </Pressable>
              )}
              <Pressable
                style={[
                  styles.editButton,
                  isEditMode && styles.editButtonActive,
                ]}
                onPress={handleToggleEdit}
              >
                <Ionicons
                  name={isEditMode ? 'checkmark' : 'create-outline'}
                  size={20}
                  color={isEditMode ? Colors.background : Colors.primary}
                />
              </Pressable>
            </View>
          </View>
          {program.description ? (
            <Text style={styles.programDescription}>
              {program.description}
            </Text>
          ) : null}
          <View style={styles.programMeta}>
            <View style={styles.metaChip}>
              <Ionicons
                name="calendar-outline"
                size={14}
                color={Colors.textSecondary}
              />
              <Text style={styles.metaChipText}>
                {program.days.length} days
              </Text>
            </View>
            <View style={styles.metaChip}>
              <Ionicons
                name="barbell-outline"
                size={14}
                color={Colors.textSecondary}
              />
              <Text style={styles.metaChipText}>
                {program.days.reduce(
                  (sum, day) => sum + day.exercises.length,
                  0
                )}{' '}
                exercises
              </Text>
            </View>
          </View>
        </View>

        {/* Workout Days */}
        {program.days.map((day, dayIndex) => {
          const isExpanded = expandedDays[day.id] ?? false;

          return (
            <View key={day.id} style={styles.dayCard}>
              <Pressable
                style={styles.dayHeader}
                onPress={() => handleToggleDay(day.id)}
              >
                <View style={styles.dayHeaderLeft}>
                  {isEditMode && (
                    <View style={styles.reorderButtons}>
                      <Pressable
                        onPress={() => handleMoveDay(dayIndex, 'up')}
                        style={styles.reorderBtn}
                        disabled={dayIndex === 0}
                      >
                        <Ionicons
                          name="chevron-up"
                          size={16}
                          color={
                            dayIndex === 0
                              ? Colors.textSecondary
                              : Colors.primary
                          }
                        />
                      </Pressable>
                      <Pressable
                        onPress={() => handleMoveDay(dayIndex, 'down')}
                        style={styles.reorderBtn}
                        disabled={dayIndex === program.days.length - 1}
                      >
                        <Ionicons
                          name="chevron-down"
                          size={16}
                          color={
                            dayIndex === program.days.length - 1
                              ? Colors.textSecondary
                              : Colors.primary
                          }
                        />
                      </Pressable>
                    </View>
                  )}
                  <View style={styles.dayInfo}>
                    <Text style={styles.dayName}>{day.name}</Text>
                    <Text style={styles.dayExerciseCount}>
                      {day.exercises.length} exercises
                    </Text>
                  </View>
                </View>
                <View style={styles.dayHeaderRight}>
                  {isEditMode && (
                    <Pressable
                      style={styles.renameDayBtn}
                      onPress={() => handleOpenRenameDay(day.id, day.name)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="pencil-outline" size={16} color={Colors.primary} />
                    </Pressable>
                  )}
                  {isEditMode && (
                    <Pressable
                      style={styles.removeDayBtn}
                      onPress={() => handleRemoveDay(day.id, day.name)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="close-circle" size={22} color={Colors.accent} />
                    </Pressable>
                  )}
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={Colors.textSecondary}
                  />
                </View>
              </Pressable>

              {isExpanded && (
                <View style={styles.dayContent}>
                  {day.exercises.map((exercise, exIndex) => (
                    <View key={`${exercise.exerciseId}-${exIndex}`} style={styles.exerciseRow}>
                      <View style={styles.exerciseRowMain}>
                        {/* Feature 1: Drag handle with reorder buttons in edit mode */}
                        {isEditMode && (
                          <View style={styles.dragHandle}>
                            <Pressable
                              onPress={() => handleMoveExercise(day.id, exIndex, 'up')}
                              style={styles.dragBtn}
                              disabled={exIndex === 0}
                            >
                              <Ionicons
                                name="chevron-up"
                                size={14}
                                color={exIndex === 0 ? Colors.textSecondary : Colors.text}
                              />
                            </Pressable>
                            <Ionicons name="menu" size={18} color={Colors.textSecondary} />
                            <Pressable
                              onPress={() => handleMoveExercise(day.id, exIndex, 'down')}
                              style={styles.dragBtn}
                              disabled={exIndex === day.exercises.length - 1}
                            >
                              <Ionicons
                                name="chevron-down"
                                size={14}
                                color={exIndex === day.exercises.length - 1 ? Colors.textSecondary : Colors.text}
                              />
                            </Pressable>
                          </View>
                        )}
                        <View style={styles.exerciseInfo}>
                          <Text style={styles.exerciseName} numberOfLines={1}>
                            {exerciseMap[exercise.exerciseId] ?? exercise.exerciseId}
                          </Text>
                          <Text style={styles.exerciseDetails}>
                            {formatExerciseDetails(
                              getRecordTypeForExercise(exercise.exerciseId, exercises),
                              exercise.sets,
                              exercise.reps,
                              exercise.weight,
                              formatWeight
                            )}
                          </Text>
                        </View>
                      </View>
                      {exercise.notes ? (
                        <Text style={styles.exerciseNotes}>
                          {exercise.notes}
                        </Text>
                      ) : null}
                      {isEditMode && (
                        <View style={styles.exerciseActions}>
                          <Pressable
                            style={styles.exerciseActionBtn}
                            onPress={() => handleSwapExercise(day.id, exIndex)}
                          >
                            <Ionicons name="swap-horizontal" size={16} color={Colors.primary} />
                            <Text style={styles.exerciseActionText}>Swap</Text>
                          </Pressable>
                          <Pressable
                            style={styles.exerciseActionBtn}
                            onPress={() =>
                              handleRemoveExercise(
                                day.id,
                                exIndex,
                                exerciseMap[exercise.exerciseId] ?? exercise.exerciseId
                              )
                            }
                          >
                            <Ionicons name="trash-outline" size={16} color={Colors.accent} />
                            <Text style={[styles.exerciseActionText, { color: Colors.accent }]}>
                              Remove
                            </Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  ))}

                  {day.exercises.length === 0 && (
                    <View style={styles.emptyExercises}>
                      <Text style={styles.emptyExercisesText}>
                        No exercises yet. Tap edit to add some.
                      </Text>
                    </View>
                  )}

                  {isEditMode && (
                    <Pressable
                      style={styles.addExerciseButton}
                      onPress={() => handleOpenExercisePicker(day.id)}
                    >
                      <Ionicons
                        name="add-circle-outline"
                        size={18}
                        color={Colors.primary}
                      />
                      <Text style={styles.addExerciseText}>Add Exercise</Text>
                    </Pressable>
                  )}

                  {!isEditMode && day.exercises.length > 0 && (
                    <Pressable
                      style={styles.startWorkoutButton}
                      onPress={() => handleStartWorkout(day)}
                    >
                      <Ionicons
                        name="play"
                        size={18}
                        color={Colors.background}
                      />
                      <Text style={styles.startWorkoutText}>
                        Start Workout
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          );
        })}

        {/* Add Day Button - shown in edit mode */}
        {isEditMode && (
          <Pressable
            style={styles.addDayButton}
            onPress={handleOpenAddDayModal}
          >
            <Ionicons name="add-circle-outline" size={22} color={Colors.primary} />
            <Text style={styles.addDayButtonText}>Add Workout Day</Text>
          </Pressable>
        )}

        {/* Empty state */}
        {program.days.length === 0 && !isEditMode && (
          <View style={styles.emptyDays}>
            <Ionicons
              name="fitness-outline"
              size={40}
              color={Colors.textSecondary}
            />
            <Text style={styles.emptyDaysText}>
              No workout days added yet.
            </Text>
            <Text style={styles.emptyDaysSubtext}>
              Tap the edit button to start building your program.
            </Text>
          </View>
        )}

        {/* Empty state in edit mode */}
        {program.days.length === 0 && isEditMode && (
          <View style={styles.emptyDaysEdit}>
            <Ionicons
              name="add-circle-outline"
              size={32}
              color={Colors.textSecondary}
            />
            <Text style={styles.emptyDaysEditText}>
              Tap &quot;Add Workout Day&quot; above to create your first day.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Exercise Picker */}
      <ExercisePicker
        visible={showExercisePicker}
        onClose={() => {
          setShowExercisePicker(false);
          setPickerTargetDayId(null);
          setPickerReplaceIndex(null);
        }}
        onSelect={handleExerciseSelected}
      />

      {/* Add Day Modal */}
      <Modal
        visible={showAddDayModal}
        animationType="slide"
        transparent
        onRequestClose={handleCloseAddDayModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <Pressable style={styles.modalBackdrop} onPress={handleCloseAddDayModal} />
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Add Workout Day</Text>
            <Text style={styles.modalSubtitle}>
              Give your workout day a name or pick from presets below.
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Day name (e.g. Push Day)"
              placeholderTextColor={Colors.textSecondary}
              value={newDayName}
              onChangeText={setNewDayName}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleAddDay}
            />

            <View style={styles.presetsContainer}>
              <Text style={styles.presetsLabel}>Quick picks:</Text>
              <View style={styles.presetsList}>
                {DAY_PRESETS.map((preset) => (
                  <Pressable
                    key={preset}
                    style={[
                      styles.presetChip,
                      newDayName === preset && styles.presetChipActive,
                    ]}
                    onPress={() => handleSelectPreset(preset)}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        newDayName === preset && styles.presetChipTextActive,
                      ]}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.modalButtons}>
              <Pressable
                style={styles.modalCancelButton}
                onPress={handleCloseAddDayModal}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalAddButton,
                  !newDayName.trim() && styles.modalAddButtonDisabled,
                ]}
                onPress={handleAddDay}
                disabled={!newDayName.trim()}
              >
                <Text style={[
                  styles.modalAddText,
                  !newDayName.trim() && styles.modalAddTextDisabled,
                ]}>
                  Add Day
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Rename Program Modal */}
      <Modal
        visible={showRenameModal}
        animationType="slide"
        transparent
        onRequestClose={handleCloseRename}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <Pressable style={styles.modalBackdrop} onPress={handleCloseRename} />
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Rename Program</Text>
            <Text style={styles.modalSubtitle}>
              Enter a new name for your program.
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Program name"
              placeholderTextColor={Colors.textSecondary}
              value={renameValue}
              onChangeText={setRenameValue}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSaveRename}
              selectTextOnFocus
            />

            <View style={styles.modalButtons}>
              <Pressable
                style={styles.modalCancelButton}
                onPress={handleCloseRename}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalAddButton,
                  !renameValue.trim() && styles.modalAddButtonDisabled,
                ]}
                onPress={handleSaveRename}
                disabled={!renameValue.trim()}
              >
                <Text style={[
                  styles.modalAddText,
                  !renameValue.trim() && styles.modalAddTextDisabled,
                ]}>
                  Save
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Rename Day Modal */}
      <Modal
        visible={showRenameDayModal}
        animationType="slide"
        transparent
        onRequestClose={handleCloseRenameDay}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <Pressable style={styles.modalBackdrop} onPress={handleCloseRenameDay} />
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Rename Day</Text>
            <Text style={styles.modalSubtitle}>
              Enter a new name for this workout day.
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Day name (e.g. Push Day)"
              placeholderTextColor={Colors.textSecondary}
              value={renameDayValue}
              onChangeText={setRenameDayValue}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSaveRenameDay}
              selectTextOnFocus
            />

            <View style={styles.presetsContainer}>
              <Text style={styles.presetsLabel}>Quick picks:</Text>
              <View style={styles.presetsList}>
                {DAY_PRESETS.map((preset) => (
                  <Pressable
                    key={preset}
                    style={[
                      styles.presetChip,
                      renameDayValue === preset && styles.presetChipActive,
                    ]}
                    onPress={() => setRenameDayValue(preset)}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        renameDayValue === preset && styles.presetChipTextActive,
                      ]}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.modalButtons}>
              <Pressable
                style={styles.modalCancelButton}
                onPress={handleCloseRenameDay}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalAddButton,
                  !renameDayValue.trim() && styles.modalAddButtonDisabled,
                ]}
                onPress={handleSaveRenameDay}
                disabled={!renameDayValue.trim()}
              >
                <Text style={[
                  styles.modalAddText,
                  !renameDayValue.trim() && styles.modalAddTextDisabled,
                ]}>
                  Save
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  header: {
    marginBottom: 24,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  programNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
    gap: 10,
    minHeight: 44,
  },
  programName: {
    fontFamily: Fonts.bold,
    fontSize: 24,
    color: Colors.text,
    flexShrink: 1,
  },
  renameButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${Colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: `${Colors.primary}40`,
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  editButtonActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  programDescription: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
    lineHeight: 20,
  },
  programMeta: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  metaChipText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  dayCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
    overflow: 'hidden',
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  dayHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dayHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reorderButtons: {
    marginRight: 12,
    gap: 2,
  },
  reorderBtn: {
    padding: 2,
  },
  dayInfo: {
    flex: 1,
  },
  dayName: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.text,
  },
  dayExerciseCount: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  renameDayBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: `${Colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: `${Colors.primary}30`,
  },
  removeDayBtn: {
    padding: 4,
  },
  dayContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
  },
  exerciseRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  exerciseRowMain: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dragHandle: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    paddingVertical: 2,
    gap: 0,
  },
  dragBtn: {
    padding: 2,
    minHeight: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exerciseInfo: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exerciseName: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    color: Colors.text,
    flex: 1,
  },
  exerciseDetails: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  exerciseNotes: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
    fontStyle: 'italic',
  },
  exerciseActions: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
    paddingTop: 8,
  },
  exerciseActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: Colors.surfaceLight,
  },
  exerciseActionText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.primary,
  },
  emptyExercises: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyExercisesText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  addExerciseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    marginTop: 8,
  },
  addExerciseText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.primary,
  },
  startWorkoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 12,
  },
  startWorkoutText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.background,
  },
  addDayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    borderRadius: 16,
    paddingVertical: 18,
    marginBottom: 12,
  },
  addDayButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.primary,
  },
  emptyDays: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyDaysText: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.text,
    marginTop: 16,
  },
  emptyDaysSubtext: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyDaysEdit: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 40,
  },
  emptyDaysEditText: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 12,
    textAlign: 'center',
    lineHeight: 20,
  },
  errorText: {
    fontFamily: Fonts.semiBold,
    fontSize: 18,
    color: Colors.text,
    marginTop: 16,
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  retryButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.background,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.textSecondary,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.text,
    marginBottom: 6,
  },
  modalSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 20,
    lineHeight: 20,
  },
  modalInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: Fonts.medium,
    fontSize: 16,
    color: Colors.text,
    marginBottom: 20,
  },
  presetsContainer: {
    marginBottom: 24,
  },
  presetsLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  presetsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  presetChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  presetChipText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.text,
  },
  presetChipTextActive: {
    color: Colors.background,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalCancelText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.text,
  },
  modalAddButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  modalAddButtonDisabled: {
    backgroundColor: Colors.surfaceLight,
  },
  modalAddText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.background,
  },
  modalAddTextDisabled: {
    color: Colors.textSecondary,
  },
  // Exercise Picker styles
  pickerOverlay: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  pickerContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  pickerTitle: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: Colors.text,
  },
  pickerCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    gap: 10,
    marginBottom: 12,
  },
  pickerSearchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.text,
    height: 44,
  },
  pickerCategoryScroll: {
    flexGrow: 0,
    marginBottom: 12,
  },
  pickerCategoryRow: {
    gap: 8,
    paddingVertical: 4,
  },
  pickerCategoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pickerCategoryChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  pickerCategoryText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.textSecondary,
    textTransform: 'capitalize',
  },
  pickerCategoryTextActive: {
    color: Colors.background,
  },
  pickerResultCount: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  pickerList: {
    paddingBottom: 20,
  },
  pickerExerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pickerExerciseContent: {
    flex: 1,
    marginRight: 12,
  },
  pickerExerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  pickerExerciseName: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.text,
    flex: 1,
  },
  customBadge: {
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  customBadgeText: {
    fontFamily: Fonts.medium,
    fontSize: 10,
    color: Colors.primary,
  },
  pickerExerciseMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pickerExerciseCategory: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    textTransform: 'capitalize',
  },
  pickerExerciseEquipment: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    textTransform: 'capitalize',
  },
});
