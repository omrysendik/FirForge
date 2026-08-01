import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import type { ActiveSet, ExerciseRecordType, Exercise, WorkoutExercise } from '@/store/types';
import { getRecordTypeForExercise } from '@/utils/exercise-format';

// Exercise Picker for swapping exercises mid-workout
function SwapExercisePicker({ visible, onClose, onSelect }: {
  visible: boolean;
  onClose: () => void;
  onSelect: (exercise: Exercise) => void;
}) {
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
      <Pressable style={swapStyles.exerciseItem} onPress={() => handleSelect(item)}>
        <View style={swapStyles.exerciseContent}>
          <Text style={swapStyles.exerciseName} numberOfLines={1}>{item.name}</Text>
          <View style={swapStyles.exerciseMeta}>
            <Text style={swapStyles.exerciseCategory}>{item.category}</Text>
            <Text style={swapStyles.exerciseEquipment}>{item.equipment}</Text>
          </View>
        </View>
        <Ionicons name="swap-horizontal" size={22} color={Colors.primary} />
      </Pressable>
    ),
    [handleSelect]
  );

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View style={[swapStyles.overlay, { paddingTop: insets.top }]}>
        <View style={[swapStyles.container, { paddingBottom: insets.bottom }]}>
          <View style={swapStyles.header}>
            <Text style={swapStyles.title}>Swap Exercise</Text>
            <Pressable onPress={handleClose} style={swapStyles.closeBtn}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </Pressable>
          </View>

          <View style={swapStyles.searchContainer}>
            <Ionicons name="search" size={18} color={Colors.textSecondary} />
            <TextInput
              style={swapStyles.searchInput}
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
            contentContainerStyle={swapStyles.categoryRow}
            style={{ flexGrow: 0 }}
          >
            {categories.map((cat) => (
              <Pressable
                key={cat}
                style={[swapStyles.categoryChip, selectedCategory === cat && swapStyles.categoryChipActive]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[swapStyles.categoryText, selectedCategory === cat && swapStyles.categoryTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <Text style={swapStyles.resultCount}>
            {filteredExercises.length} exercise{filteredExercises.length !== 1 ? 's' : ''}
          </Text>

          <FlatList
            data={filteredExercises}
            keyExtractor={(item) => item.id}
            renderItem={renderExerciseItem}
            contentContainerStyle={swapStyles.list}
            showsVerticalScrollIndicator={false}
            initialNumToRender={20}
          />
        </View>
      </View>
    </Modal>
  );
}

export default function ActiveWorkoutScreen() {
  // Keep the screen awake during active workout sessions
  useKeepAwake('active-workout');

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const exercises = useAppStore((s) => s.exercises);
  const programs = useAppStore((s) => s.programs);
  const actions = useAppStore((s) => s.actions);

  // Total workout elapsed timer
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Exercise stopwatch (separate from total time)
  const [exerciseStopwatch, setExerciseStopwatch] = useState(0);
  const [isStopwatchRunning, setIsStopwatchRunning] = useState(true);
  const stopwatchIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Rest timer
  const [restTimer, setRestTimer] = useState<number | null>(null);
  const [restDuration, setRestDuration] = useState(0);
  const restIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Local set values & editing state
  const [localSets, setLocalSets] = useState<Record<string, { weight: string; reps: string; rpe: string; duration: string }>>({});
  const [editingSet, setEditingSet] = useState<string | null>(null);

  // Notes visibility
  const [showNotes, setShowNotes] = useState<Record<number, boolean>>({});

  // Swap exercise state
  const [showSwapPicker, setShowSwapPicker] = useState(false);
  const [swapTargetIndex, setSwapTargetIndex] = useState<number | null>(null);

  // Rename workout state
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renameValue, setRenameValue] = useState('');

  const [isFinishing, setIsFinishing] = useState(false);

  // Total elapsed timer
  useEffect(() => {
    if (!activeWorkout) return;
    const startTime = new Date(activeWorkout.startTime).getTime();
    const updateElapsed = () => {
      const now = Date.now();
      setElapsedSeconds(Math.floor((now - startTime) / 1000));
    };
    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [activeWorkout]);

  // Exercise stopwatch timer
  useEffect(() => {
    if (isStopwatchRunning) {
      stopwatchIntervalRef.current = setInterval(() => {
        setExerciseStopwatch((prev) => prev + 1);
      }, 1000);
    } else {
      if (stopwatchIntervalRef.current) {
        clearInterval(stopwatchIntervalRef.current);
        stopwatchIntervalRef.current = null;
      }
    }
    return () => {
      if (stopwatchIntervalRef.current) clearInterval(stopwatchIntervalRef.current);
    };
  }, [isStopwatchRunning]);

  // Rest timer countdown
  useEffect(() => {
    if (restDuration <= 0) return undefined;
    setRestTimer(restDuration);
    restIntervalRef.current = setInterval(() => {
      setRestTimer((prev) => {
        if (prev === null || prev <= 1) {
          if (restIntervalRef.current) clearInterval(restIntervalRef.current);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (restIntervalRef.current) clearInterval(restIntervalRef.current);
    };
  }, [restDuration]);

  const formattedTotalTime = useMemo(() => {
    const hrs = Math.floor(elapsedSeconds / 3600);
    const mins = Math.floor((elapsedSeconds % 3600) / 60);
    const secs = elapsedSeconds % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [elapsedSeconds]);

  const formattedStopwatch = useMemo(() => {
    const mins = Math.floor(exerciseStopwatch / 60);
    const secs = exerciseStopwatch % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [exerciseStopwatch]);

  const formattedRest = useMemo(() => {
    if (restTimer === null) return '';
    const mins = Math.floor(restTimer / 60);
    const secs = restTimer % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }, [restTimer]);

  const getLocalSetKey = useCallback((exerciseIndex: number, setIndex: number) => {
    return `${exerciseIndex}-${setIndex}`;
  }, []);

  const getLocalSetValue = useCallback((exerciseIndex: number, setIndex: number, set: ActiveSet) => {
    const key = getLocalSetKey(exerciseIndex, setIndex);
    if (localSets[key]) return localSets[key];
    return { weight: set.weight || '', reps: set.reps || '', rpe: set.rpe || '', duration: '' };
  }, [localSets, getLocalSetKey]);

  const updateLocalSet = useCallback((exerciseIndex: number, setIndex: number, field: 'weight' | 'reps' | 'rpe' | 'duration', value: string) => {
    const key = getLocalSetKey(exerciseIndex, setIndex);
    setLocalSets((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] ?? { weight: '', reps: '', rpe: '', duration: '' }),
        [field]: value,
      },
    }));
  }, [getLocalSetKey]);

  const handleCompleteSet = useCallback((exerciseIndex: number, setIndex: number, set: ActiveSet, restTime: number, recordType: ExerciseRecordType) => {
    const values = getLocalSetValue(exerciseIndex, setIndex, set);

    if (recordType === 'weight_reps') {
      if (!values.weight || !values.reps) {
        Alert.alert('Missing Data', 'Please enter weight and reps before completing the set.');
        return;
      }
    } else if (recordType === 'reps') {
      if (!values.reps) {
        Alert.alert('Missing Data', 'Please enter reps before completing the set.');
        return;
      }
    } else if (recordType === 'duration') {
      if (!values.duration) {
        Alert.alert('Missing Data', 'Please enter duration before completing the set.');
        return;
      }
    } else if (recordType === 'reps_duration') {
      if (!values.reps || !values.duration) {
        Alert.alert('Missing Data', 'Please enter reps and duration before completing the set.');
        return;
      }
    }

    const weightVal = recordType === 'duration' ? values.duration : (recordType === 'reps_duration' ? values.duration : values.weight);
    const repsVal = recordType === 'duration' ? '1' : values.reps;

    actions.completeSet(exerciseIndex, setIndex, weightVal || '0', repsVal || '0', values.rpe);

    // Clear editing state
    setEditingSet(null);

    // Start rest timer
    if (restTime > 0) {
      setRestDuration((prev) => prev + 1);
      setRestTimer(restTime);
    }
  }, [actions, getLocalSetValue]);

  // Feature 6: Edit set data after checking it off
  const handleTapCompletedSet = useCallback((exerciseIndex: number, setIndex: number, set: ActiveSet, recordType: ExerciseRecordType) => {
    const key = getLocalSetKey(exerciseIndex, setIndex);

    // Pre-fill local values with the completed set data
    if (recordType === 'duration') {
      setLocalSets((prev) => ({
        ...prev,
        [key]: { weight: '', reps: '', rpe: set.rpe || '', duration: set.weight || '' },
      }));
    } else if (recordType === 'reps_duration') {
      setLocalSets((prev) => ({
        ...prev,
        [key]: { weight: '', reps: set.reps || '', rpe: set.rpe || '', duration: set.weight || '' },
      }));
    } else {
      setLocalSets((prev) => ({
        ...prev,
        [key]: { weight: set.weight || '', reps: set.reps || '', rpe: set.rpe || '', duration: '' },
      }));
    }

    // Mark as editing and un-complete the set
    setEditingSet(key);
    actions.uncompleteSet(exerciseIndex, setIndex);
  }, [actions, getLocalSetKey]);

  const handleAddSet = useCallback((exerciseIndex: number) => {
    const state = useAppStore.getState();
    if (!state.activeWorkout) return;

    const exercisesList = [...state.activeWorkout.exercises];
    const exercise = { ...exercisesList[exerciseIndex] };
    exercise.sets = [
      ...exercise.sets,
      { weight: '', reps: '', rpe: '', isWarmup: false, isCompleted: false, isPR: false },
    ];
    exercisesList[exerciseIndex] = exercise;

    useAppStore.setState({
      activeWorkout: { ...state.activeWorkout, exercises: exercisesList },
    });
  }, []);

  const handleToggleWarmup = useCallback((exerciseIndex: number, setIndex: number) => {
    const state = useAppStore.getState();
    if (!state.activeWorkout) return;

    const exercisesList = [...state.activeWorkout.exercises];
    const exercise = { ...exercisesList[exerciseIndex] };
    const sets = [...exercise.sets];
    sets[setIndex] = { ...sets[setIndex], isWarmup: !sets[setIndex].isWarmup };
    exercise.sets = sets;
    exercisesList[exerciseIndex] = exercise;

    useAppStore.setState({
      activeWorkout: { ...state.activeWorkout, exercises: exercisesList },
    });
  }, []);

  const handleToggleNotes = useCallback((exerciseIndex: number) => {
    setShowNotes((prev) => ({ ...prev, [exerciseIndex]: !prev[exerciseIndex] }));
  }, []);

  // Feature 5: Update exercise notes
  const handleUpdateNotes = useCallback((exerciseIndex: number, notes: string) => {
    actions.updateExerciseNotes(exerciseIndex, notes);
  }, [actions]);

  const handleSkipRest = useCallback(() => {
    setRestTimer(null);
    if (restIntervalRef.current) clearInterval(restIntervalRef.current);
  }, []);

  // Rename workout handlers
  const handleOpenRenameWorkout = useCallback(() => {
    if (!activeWorkout) return;
    setRenameValue(activeWorkout.dayName);
    setShowRenameModal(true);
  }, [activeWorkout]);

  const handleCloseRenameWorkout = useCallback(() => {
    setShowRenameModal(false);
    setRenameValue('');
  }, []);

  const handleSaveRenameWorkout = useCallback(() => {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      Alert.alert('Name Required', 'Please enter a workout name.');
      return;
    }
    actions.renameActiveWorkout(trimmed);
    setShowRenameModal(false);
    setRenameValue('');
  }, [renameValue, actions]);

  // Feature 2: Stopwatch controls
  const handleToggleStopwatch = useCallback(() => {
    setIsStopwatchRunning((prev) => !prev);
  }, []);

  const handleResetStopwatch = useCallback(() => {
    setExerciseStopwatch(0);
  }, []);

  // Feature 4: Swap exercise mid-workout
  const handleOpenSwapPicker = useCallback((exerciseIndex: number) => {
    setSwapTargetIndex(exerciseIndex);
    setShowSwapPicker(true);
  }, []);

  const handleSwapExercise = useCallback((selectedExercise: Exercise) => {
    if (swapTargetIndex === null || !activeWorkout) return;

    // Swap the exercise in the active workout
    actions.swapExerciseInActiveWorkout(swapTargetIndex, selectedExercise.id, selectedExercise.name);

    // Create a "Copy" day in the program if this workout is from a program
    if (activeWorkout.programId && activeWorkout.dayId) {
      const program = programs.find((p) => p.id === activeWorkout.programId);
      const originalDay = program?.days.find((d) => d.id === activeWorkout.dayId);

      if (program && originalDay) {
        // Create new exercises array with the swap
        const newExercises: WorkoutExercise[] = originalDay.exercises.map((ex, idx) => {
          if (idx === swapTargetIndex) {
            return {
              exerciseId: selectedExercise.id,
              sets: ex.sets,
              reps: ex.reps,
              weight: 0,
              restTime: ex.restTime,
              notes: '',
            };
          }
          return ex;
        });

        // Add a new "Copy" day
        const copyDayName = `${originalDay.name} Copy`;
        actions.addDayToProgram(program.id, copyDayName);

        // Get the newly created day and add exercises to it
        setTimeout(() => {
          const updatedState = useAppStore.getState();
          const updatedProgram = updatedState.programs.find((p) => p.id === program.id);
          const copyDay = updatedProgram?.days.find((d) => d.name === copyDayName);
          if (copyDay && updatedProgram) {
            for (const ex of newExercises) {
              actions.addExerciseToProgram(updatedProgram.id, copyDay.id, ex);
            }
          }
        }, 50);
      }
    }

    setShowSwapPicker(false);
    setSwapTargetIndex(null);
  }, [swapTargetIndex, activeWorkout, programs, actions]);

  const handleFinishWorkout = useCallback(async () => {
    if (!activeWorkout) return;

    const completedSets = activeWorkout.exercises.reduce(
      (count, ex) => count + ex.sets.filter((s) => s.isCompleted).length,
      0
    );

    if (completedSets === 0) {
      Alert.alert('No Sets Completed', 'Complete at least one set before finishing the workout.');
      return;
    }

    setIsFinishing(true);
    try {
      actions.finishWorkout();
      router.replace('/log/summary');
    } catch {
      Alert.alert('Error', 'Failed to finish workout. Please try again.');
      setIsFinishing(false);
    }
  }, [activeWorkout, actions, router]);

  const handleQuickStart = useCallback(() => {
    actions.startWorkout('Quick Workout');
  }, [actions]);

  // No active workout state
  if (!activeWorkout) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.emptyState}>
          <Ionicons name="barbell-outline" size={64} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>No Active Workout</Text>
          <Text style={styles.emptySubtitle}>Start a workout from your programs or begin a quick session</Text>
          <TouchableOpacity style={styles.quickStartButton} onPress={handleQuickStart}>
            <Ionicons name="flash" size={20} color={Colors.background} />
            <Text style={styles.quickStartText}>Quick Start</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={process.env.EXPO_OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Top Bar with Total Time (Feature 3) */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.topBarLeft} onPress={handleOpenRenameWorkout} accessibilityRole="button" accessibilityLabel="Rename workout">
          <View style={styles.workoutNameRow}>
            <Text style={styles.workoutName} numberOfLines={1}>
              {activeWorkout.dayName}
            </Text>
            <Ionicons name="pencil-outline" size={14} color={Colors.primary} />
          </View>
          <View style={styles.totalTimeRow}>
            <Ionicons name="time-outline" size={14} color={Colors.primary} />
            <Text style={styles.totalTimeText}>{formattedTotalTime}</Text>
          </View>
        </Pressable>
        <TouchableOpacity style={styles.finishButton} onPress={handleFinishWorkout} disabled={isFinishing}>
          {isFinishing ? (
            <ActivityIndicator size="small" color={Colors.text} />
          ) : (
            <Text style={styles.finishButtonText}>Finish</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Exercise Stopwatch (Feature 2) */}
      <View style={styles.stopwatchBar}>
        <View style={styles.stopwatchDisplay}>
          <Ionicons name="stopwatch-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.stopwatchTime}>{formattedStopwatch}</Text>
        </View>
        <View style={styles.stopwatchControls}>
          <TouchableOpacity style={styles.stopwatchBtn} onPress={handleToggleStopwatch}>
            <Ionicons
              name={isStopwatchRunning ? 'pause' : 'play'}
              size={16}
              color={Colors.text}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.stopwatchBtn} onPress={handleResetStopwatch}>
            <Ionicons name="refresh" size={16} color={Colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Exercise List */}
      <ScrollView
        style={styles.exerciseList}
        contentContainerStyle={[styles.exerciseListContent, { paddingBottom: insets.bottom + 100 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {activeWorkout.exercises.map((exercise, exerciseIndex) => {
          const recordType = getRecordTypeForExercise(exercise.exerciseId, exercises);
          return (
          <View key={`${exercise.exerciseId}-${exerciseIndex}`} style={styles.exerciseCard}>
            <View style={styles.exerciseNameRow}>
              <Text style={styles.exerciseName}>{exercise.exerciseName}</Text>
              <View style={styles.exerciseHeaderActions}>
                {recordType !== 'weight_reps' && (
                  <View style={styles.recordTypePill}>
                    <Text style={styles.recordTypePillText}>
                      {recordType === 'reps' ? 'Reps' : recordType === 'duration' ? 'Duration' : 'Reps+Time'}
                    </Text>
                  </View>
                )}
                {/* Feature 4: Swap button */}
                <TouchableOpacity
                  style={styles.swapButton}
                  onPress={() => handleOpenSwapPicker(exerciseIndex)}
                >
                  <Ionicons name="swap-horizontal" size={18} color={Colors.primary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Column Headers */}
            <View style={styles.headerRow}>
              <Text style={[styles.headerCell, styles.setCol]}>SET</Text>
              <Text style={[styles.headerCell, styles.prevCol]}>PREVIOUS</Text>
              {recordType === 'weight_reps' && (
                <>
                  <Text style={[styles.headerCell, styles.inputCol]}>KG</Text>
                  <Text style={[styles.headerCell, styles.inputCol]}>REPS</Text>
                </>
              )}
              {recordType === 'reps' && (
                <Text style={[styles.headerCell, styles.inputColWide]}>REPS</Text>
              )}
              {recordType === 'duration' && (
                <Text style={[styles.headerCell, styles.inputColWide]}>SEC</Text>
              )}
              {recordType === 'reps_duration' && (
                <>
                  <Text style={[styles.headerCell, styles.inputCol]}>REPS</Text>
                  <Text style={[styles.headerCell, styles.inputCol]}>SEC</Text>
                </>
              )}
              <View style={styles.checkCol}>
                <Ionicons name="checkmark-circle" size={16} color={Colors.textSecondary} />
              </View>
            </View>

            {/* Set Rows */}
            {exercise.sets.map((set, setIndex) => {
              const localVal = getLocalSetValue(exerciseIndex, setIndex, set);
              const setKey = getLocalSetKey(exerciseIndex, setIndex);
              const isEditing = editingSet === setKey;

              return (
                <Pressable
                  key={`set-${setIndex}`}
                  style={[styles.setRow, set.isCompleted && styles.setRowCompleted]}
                  onPress={set.isCompleted ? () => handleTapCompletedSet(exerciseIndex, setIndex, set, recordType) : undefined}
                >
                  <TouchableOpacity
                    style={styles.setCol}
                    onPress={() => handleToggleWarmup(exerciseIndex, setIndex)}
                  >
                    <Text style={[styles.setNumber, set.isWarmup && styles.warmupText]}>
                      {set.isWarmup ? 'W' : setIndex + 1}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.prevCol}>
                    <Text style={styles.prevText}>
                      {set.isCompleted
                        ? recordType === 'duration'
                          ? `${set.weight}s`
                          : recordType === 'reps'
                            ? `${set.reps} reps`
                            : recordType === 'reps_duration'
                              ? `${set.reps}r / ${set.weight}s`
                              : `${set.weight} x ${set.reps}`
                        : '--'}
                    </Text>
                  </View>

                  {/* Weight & Reps inputs */}
                  {recordType === 'weight_reps' && (
                    <>
                      <View style={styles.inputCol}>
                        <TextInput
                          style={[styles.setInput, set.isCompleted && !isEditing && styles.setInputCompleted]}
                          keyboardType="numeric"
                          placeholder="0"
                          placeholderTextColor={Colors.textSecondary}
                          value={set.isCompleted && !isEditing ? set.weight : localVal.weight}
                          onChangeText={(val) => updateLocalSet(exerciseIndex, setIndex, 'weight', val)}
                          editable={!set.isCompleted || isEditing}
                        />
                      </View>
                      <View style={styles.inputCol}>
                        <TextInput
                          style={[styles.setInput, set.isCompleted && !isEditing && styles.setInputCompleted]}
                          keyboardType="numeric"
                          placeholder="0"
                          placeholderTextColor={Colors.textSecondary}
                          value={set.isCompleted && !isEditing ? set.reps : localVal.reps}
                          onChangeText={(val) => updateLocalSet(exerciseIndex, setIndex, 'reps', val)}
                          editable={!set.isCompleted || isEditing}
                        />
                      </View>
                    </>
                  )}

                  {/* Reps only input */}
                  {recordType === 'reps' && (
                    <View style={styles.inputColWide}>
                      <TextInput
                        style={[styles.setInput, set.isCompleted && !isEditing && styles.setInputCompleted]}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor={Colors.textSecondary}
                        value={set.isCompleted && !isEditing ? set.reps : localVal.reps}
                        onChangeText={(val) => updateLocalSet(exerciseIndex, setIndex, 'reps', val)}
                        editable={!set.isCompleted || isEditing}
                      />
                    </View>
                  )}

                  {/* Duration only input */}
                  {recordType === 'duration' && (
                    <View style={styles.inputColWide}>
                      <TextInput
                        style={[styles.setInput, styles.durationInput, set.isCompleted && !isEditing && styles.setInputCompleted]}
                        keyboardType="numeric"
                        placeholder="30"
                        placeholderTextColor={Colors.textSecondary}
                        value={set.isCompleted && !isEditing ? set.weight : localVal.duration}
                        onChangeText={(val) => updateLocalSet(exerciseIndex, setIndex, 'duration', val)}
                        editable={!set.isCompleted || isEditing}
                      />
                    </View>
                  )}

                  {/* Reps + Duration inputs */}
                  {recordType === 'reps_duration' && (
                    <>
                      <View style={styles.inputCol}>
                        <TextInput
                          style={[styles.setInput, set.isCompleted && !isEditing && styles.setInputCompleted]}
                          keyboardType="numeric"
                          placeholder="0"
                          placeholderTextColor={Colors.textSecondary}
                          value={set.isCompleted && !isEditing ? set.reps : localVal.reps}
                          onChangeText={(val) => updateLocalSet(exerciseIndex, setIndex, 'reps', val)}
                          editable={!set.isCompleted || isEditing}
                        />
                      </View>
                      <View style={styles.inputCol}>
                        <TextInput
                          style={[styles.setInput, styles.durationInput, set.isCompleted && !isEditing && styles.setInputCompleted]}
                          keyboardType="numeric"
                          placeholder="30"
                          placeholderTextColor={Colors.textSecondary}
                          value={set.isCompleted && !isEditing ? set.weight : localVal.duration}
                          onChangeText={(val) => updateLocalSet(exerciseIndex, setIndex, 'duration', val)}
                          editable={!set.isCompleted || isEditing}
                        />
                      </View>
                    </>
                  )}

                  <View style={styles.checkCol}>
                    <TouchableOpacity
                      onPress={() => handleCompleteSet(exerciseIndex, setIndex, set, exercise.restTime, recordType)}
                      disabled={set.isCompleted && !isEditing}
                    >
                      <Ionicons
                        name={set.isCompleted ? 'checkmark-circle' : 'checkmark-circle-outline'}
                        size={28}
                        color={set.isCompleted ? Colors.success : isEditing ? Colors.primary : Colors.textSecondary}
                      />
                    </TouchableOpacity>
                  </View>
                </Pressable>
              );
            })}

            {/* Add Set Button */}
            <TouchableOpacity style={styles.addSetButton} onPress={() => handleAddSet(exerciseIndex)}>
              <Ionicons name="add" size={18} color={Colors.primary} />
              <Text style={styles.addSetText}>Add Set</Text>
            </TouchableOpacity>

            {/* Feature 5: Notes Toggle & Input */}
            <TouchableOpacity style={styles.notesToggle} onPress={() => handleToggleNotes(exerciseIndex)}>
              <Ionicons name="document-text-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.notesToggleText}>
                {showNotes[exerciseIndex] ? 'Hide notes' : (exercise.notes ? 'Show notes' : 'Add notes')}
              </Text>
              {exercise.notes && !showNotes[exerciseIndex] ? (
                <View style={styles.notesIndicator} />
              ) : null}
            </TouchableOpacity>

            {showNotes[exerciseIndex] && (
              <View style={styles.notesContainer}>
                <TextInput
                  style={styles.notesInput}
                  placeholder="Exercise notes..."
                  placeholderTextColor={Colors.textSecondary}
                  multiline
                  value={exercise.notes}
                  onChangeText={(text) => handleUpdateNotes(exerciseIndex, text)}
                />
              </View>
            )}
          </View>
          );
        })}
      </ScrollView>

      {/* Rest Timer Banner */}
      {restTimer !== null && (
        <View style={[styles.restBanner, { bottom: insets.bottom + 16 }]}>
          <View style={styles.restBannerContent}>
            <Ionicons name="timer-outline" size={22} color={Colors.primary} />
            <Text style={styles.restLabel}>Rest</Text>
            <Text style={styles.restTime}>{formattedRest}</Text>
          </View>
          <TouchableOpacity style={styles.skipButton} onPress={handleSkipRest}>
            <Text style={styles.skipButtonText}>Skip</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Feature 4: Swap Exercise Picker */}
      <SwapExercisePicker
        visible={showSwapPicker}
        onClose={() => {
          setShowSwapPicker(false);
          setSwapTargetIndex(null);
        }}
        onSelect={handleSwapExercise}
      />

      {/* Rename Workout Modal */}
      <Modal
        visible={showRenameModal}
        animationType="slide"
        transparent
        onRequestClose={handleCloseRenameWorkout}
      >
        <KeyboardAvoidingView
          behavior={process.env.EXPO_OS === 'ios' ? 'padding' : 'height'}
          style={styles.renameModalOverlay}
        >
          <Pressable style={styles.renameModalBackdrop} onPress={handleCloseRenameWorkout} />
          <View style={[styles.renameModalContent, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.renameModalHandle} />
            <Text style={styles.renameModalTitle}>Rename Workout</Text>
            <Text style={styles.renameModalSubtitle}>
              Enter a new name for this workout session.
            </Text>

            <TextInput
              style={styles.renameModalInput}
              placeholder="Workout name"
              placeholderTextColor={Colors.textSecondary}
              value={renameValue}
              onChangeText={setRenameValue}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSaveRenameWorkout}
              selectTextOnFocus
            />

            <View style={styles.renameModalButtons}>
              <Pressable
                style={styles.renameModalCancelButton}
                onPress={handleCloseRenameWorkout}
              >
                <Text style={styles.renameModalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.renameModalSaveButton,
                  !renameValue.trim() && styles.renameModalSaveButtonDisabled,
                ]}
                onPress={handleSaveRenameWorkout}
                disabled={!renameValue.trim()}
              >
                <Text style={[
                  styles.renameModalSaveText,
                  !renameValue.trim() && styles.renameModalSaveTextDisabled,
                ]}>
                  Save
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
  quickStartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 24,
    gap: 8,
  },
  quickStartText: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.background,
  },
  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  topBarLeft: {
    flex: 1,
    marginRight: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  workoutNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  workoutName: {
    fontFamily: Fonts.semiBold,
    fontSize: 18,
    color: Colors.text,
  },
  totalTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  totalTimeText: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
  },
  finishButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  finishButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.text,
  },
  // Stopwatch bar (Feature 2)
  stopwatchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  stopwatchDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stopwatchTime: {
    fontFamily: Fonts.semiBold,
    fontSize: 18,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
  stopwatchControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stopwatchBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  // Exercise list
  exerciseList: {
    flex: 1,
  },
  exerciseListContent: {
    padding: 16,
    gap: 20,
  },
  exerciseCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  exerciseNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  exerciseName: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    color: Colors.text,
    flex: 1,
  },
  exerciseHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recordTypePill: {
    backgroundColor: `${Colors.primary}20`,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  recordTypePillText: {
    fontFamily: Fonts.medium,
    fontSize: 10,
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  swapButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: `${Colors.primary}15`,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: `${Colors.primary}40`,
  },
  // Header row
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  headerCell: {
    fontFamily: Fonts.medium,
    fontSize: 11,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  setCol: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prevCol: {
    flex: 1,
    paddingHorizontal: 4,
  },
  inputCol: {
    width: 60,
    marginHorizontal: 4,
  },
  inputColWide: {
    width: 80,
    marginHorizontal: 4,
  },
  checkCol: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Set rows
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 6,
  },
  setRowCompleted: {
    backgroundColor: `${Colors.success}08`,
  },
  setNumber: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.text,
    textAlign: 'center',
  },
  warmupText: {
    color: Colors.primary,
  },
  prevText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  setInput: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.text,
    textAlign: 'center',
  },
  setInputCompleted: {
    backgroundColor: Colors.border,
    opacity: 0.7,
  },
  durationInput: {
    borderWidth: 1,
    borderColor: `${Colors.primary}40`,
  },
  // Add set
  addSetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 8,
    gap: 4,
  },
  addSetText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.primary,
  },
  // Notes (Feature 5)
  notesToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: 4,
  },
  notesToggleText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  notesIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginLeft: 4,
  },
  notesContainer: {
    marginTop: 8,
  },
  notesInput: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: 8,
    padding: 12,
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.text,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  // Rest timer banner
  restBanner: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  restBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  restLabel: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  restTime: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
  },
  skipButton: {
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  skipButtonText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.text,
  },
  // Rename Modal styles
  renameModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  renameModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  renameModalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  renameModalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.textSecondary,
    alignSelf: 'center',
    marginBottom: 20,
  },
  renameModalTitle: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.text,
    marginBottom: 6,
  },
  renameModalSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 20,
    lineHeight: 20,
  },
  renameModalInput: {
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
  renameModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  renameModalCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  renameModalCancelText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.text,
  },
  renameModalSaveButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  renameModalSaveButtonDisabled: {
    backgroundColor: Colors.surfaceLight,
  },
  renameModalSaveText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.background,
  },
  renameModalSaveTextDisabled: {
    color: Colors.textSecondary,
  },
});

// Swap picker styles
const swapStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    color: Colors.text,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    gap: 10,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.text,
    height: 44,
  },
  categoryRow: {
    gap: 8,
    paddingVertical: 4,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.textSecondary,
    textTransform: 'capitalize',
  },
  categoryTextActive: {
    color: Colors.background,
  },
  resultCount: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 8,
    marginTop: 8,
  },
  list: {
    paddingBottom: 20,
  },
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  exerciseContent: {
    flex: 1,
    marginRight: 12,
  },
  exerciseName: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.text,
    marginBottom: 4,
  },
  exerciseMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  exerciseCategory: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    textTransform: 'capitalize',
  },
  exerciseEquipment: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    textTransform: 'capitalize',
  },
});
