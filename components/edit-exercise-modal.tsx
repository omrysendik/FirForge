import React, { useState, useCallback, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import type { Exercise, ExerciseRecordType } from '@/store/types';

interface EditExerciseModalProps {
  visible: boolean;
  exercise: Exercise | null;
  onClose: () => void;
  onSuccess?: (exercise: Exercise) => void;
}

const CATEGORIES = [
  'chest',
  'back',
  'shoulders',
  'arms',
  'legs',
  'core',
  'cardio',
  'full body',
  'mobility',
  'skill',
  'warm up',
  'stretch',
  'handstand',
  'pull',
  'push',
  'hs drill',
  'shoulder mobility',
  'lower body mobility',
  'drill',
  'wrists',
] as const;

const EQUIPMENT_OPTIONS = [
  'bodyweight',
  'barbell',
  'dumbbells',
  'cable',
  'machine',
  'rings',
  'pull up bar',
  'dip bars',
  'p-bars',
  'resistance band',
  'kettlebell',
  'wall/p-bars',
  'ankle weights',
  'hip circle',
] as const;

const DIFFICULTY_OPTIONS: { value: Exercise['difficulty']; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const RECORD_TYPE_OPTIONS: { value: ExerciseRecordType; label: string; description: string }[] = [
  { value: 'weight_reps', label: 'Weight & Reps', description: 'Track weight and repetitions per set' },
  { value: 'reps', label: 'Reps Only', description: 'Track repetitions without weight' },
  { value: 'duration', label: 'Duration', description: 'Track time held or performed' },
  { value: 'reps_duration', label: 'Reps + Duration', description: 'Track both repetitions and time per set' },
];

const PRIMARY_MUSCLES = [
  'chest',
  'upper chest',
  'lats',
  'mid back',
  'lower back',
  'front delts',
  'side delts',
  'rear delts',
  'biceps',
  'triceps',
  'forearms',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'core',
  'hip flexors',
  'full body',
  'shoulders',
  'various',
  'back',
  'legs',
  'obliques',
  'hips',
  'ankles',
  'quadriceps',
  'mobility',
] as const;

export function EditExerciseModal({ visible, exercise, onClose, onSuccess }: EditExerciseModalProps) {
  const insets = useSafeAreaInsets();
  const actions = useAppStore((s) => s.actions);
  const exercises = useAppStore((s) => s.exercises);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('chest');
  const [primaryMuscles, setPrimaryMuscles] = useState<string[]>([]);
  const [secondaryMuscles, setSecondaryMuscles] = useState<string[]>([]);
  const [equipment, setEquipment] = useState<string>('bodyweight');
  const [difficulty, setDifficulty] = useState<Exercise['difficulty']>('intermediate');
  const [recordType, setRecordType] = useState<ExerciseRecordType>('weight_reps');
  const [step, setStep] = useState<1 | 2>(1);

  useEffect(() => {
    if (exercise && visible) {
      setName(exercise.name);
      setCategory(exercise.category);
      setPrimaryMuscles([...exercise.primaryMuscles]);
      setSecondaryMuscles([...exercise.secondaryMuscles]);
      setEquipment(exercise.equipment);
      setDifficulty(exercise.difficulty);
      setRecordType(exercise.recordType);
      setStep(1);
    }
  }, [exercise, visible]);

  const handleClose = useCallback(() => {
    setStep(1);
    onClose();
  }, [onClose]);

  const toggleMuscle = useCallback((muscle: string, type: 'primary' | 'secondary') => {
    if (type === 'primary') {
      setPrimaryMuscles((prev) =>
        prev.includes(muscle) ? prev.filter((m) => m !== muscle) : [...prev, muscle]
      );
    } else {
      setSecondaryMuscles((prev) =>
        prev.includes(muscle) ? prev.filter((m) => m !== muscle) : [...prev, muscle]
      );
    }
  }, []);

  const handleNext = useCallback(() => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert('Name Required', 'Please enter an exercise name.');
      return;
    }

    // Check for duplicates (excluding current exercise)
    const existing = exercises.find(
      (e) => e.name.toLowerCase().trim() === trimmedName.toLowerCase() && e.id !== exercise?.id
    );
    if (existing) {
      Alert.alert('Already Exists', `An exercise named "${existing.name}" already exists in the library.`);
      return;
    }

    if (primaryMuscles.length === 0) {
      Alert.alert('Muscles Required', 'Please select at least one primary muscle group.');
      return;
    }

    setStep(2);
  }, [name, primaryMuscles, exercises, exercise]);

  const handleSave = useCallback(() => {
    if (!exercise) return;
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const updates: Partial<Omit<Exercise, 'id'>> = {
      name: trimmedName,
      category,
      primaryMuscles,
      secondaryMuscles,
      equipment,
      difficulty,
      recordType,
    };

    actions.updateExercise(exercise.id, updates);

    const updatedExercise: Exercise = { ...exercise, ...updates };
    onSuccess?.(updatedExercise);
    handleClose();
  }, [exercise, name, category, primaryMuscles, secondaryMuscles, equipment, difficulty, recordType, actions, onSuccess, handleClose]);

  // Compute available categories for display (include the current one if not in the default list)
  const availableCategories = [...CATEGORIES];
  if (exercise && !availableCategories.includes(exercise.category as typeof CATEGORIES[number])) {
    availableCategories.push(exercise.category as typeof CATEGORIES[number]);
  }

  // Compute available equipment options (include the current one if not in the default list)
  const availableEquipment = [...EQUIPMENT_OPTIONS];
  if (exercise && !availableEquipment.includes(exercise.equipment as typeof EQUIPMENT_OPTIONS[number])) {
    availableEquipment.push(exercise.equipment as typeof EQUIPMENT_OPTIONS[number]);
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <Pressable style={styles.backdrop} onPress={handleClose} />
        <View style={[styles.content, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>
              {step === 1 ? 'Edit Exercise' : 'Exercise Details'}
            </Text>
            <View style={styles.stepIndicator}>
              <View style={[styles.stepDot, styles.stepDotActive]} />
              <View style={[styles.stepDot, step === 2 ? styles.stepDotActive : styles.stepDotInactive]} />
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {step === 1 ? (
              <>
                {/* Name */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Exercise Name</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. Pistol Squat, Ring Muscle-Up"
                    placeholderTextColor={Colors.textTertiary}
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                    returnKeyType="next"
                  />
                </View>

                {/* Record Type */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Record Type</Text>
                  <View style={styles.recordTypeList}>
                    {RECORD_TYPE_OPTIONS.map((opt) => (
                      <Pressable
                        key={opt.value}
                        style={[
                          styles.recordTypeOption,
                          recordType === opt.value ? styles.recordTypeActive : styles.recordTypeInactive,
                        ]}
                        onPress={() => setRecordType(opt.value)}
                      >
                        <View style={styles.recordTypeHeader}>
                          <Ionicons
                            name={
                              recordType === opt.value ? 'radio-button-on' : 'radio-button-off'
                            }
                            size={20}
                            color={recordType === opt.value ? Colors.primary : Colors.textSecondary}
                          />
                          <Text
                            style={[
                              styles.recordTypeLabel,
                              recordType === opt.value
                                ? styles.recordTypeLabelActive
                                : styles.recordTypeLabelInactive,
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </View>
                        <Text style={styles.recordTypeDesc}>{opt.description}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {/* Category */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Category</Text>
                  <View style={styles.chipGrid}>
                    {availableCategories.map((cat) => (
                      <Pressable
                        key={cat}
                        style={[
                          styles.chip,
                          category === cat ? styles.chipActive : styles.chipInactive,
                        ]}
                        onPress={() => setCategory(cat)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            category === cat ? styles.chipTextActive : styles.chipTextInactive,
                          ]}
                        >
                          {cat.charAt(0).toUpperCase() + cat.slice(1)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {/* Primary Muscles */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>
                    Primary Muscles{' '}
                    <Text style={styles.fieldHint}>
                      ({primaryMuscles.length} selected)
                    </Text>
                  </Text>
                  <View style={styles.chipGrid}>
                    {PRIMARY_MUSCLES.map((muscle) => (
                      <Pressable
                        key={`primary-${muscle}`}
                        style={[
                          styles.chip,
                          primaryMuscles.includes(muscle) ? styles.chipActive : styles.chipInactive,
                        ]}
                        onPress={() => toggleMuscle(muscle, 'primary')}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            primaryMuscles.includes(muscle) ? styles.chipTextActive : styles.chipTextInactive,
                          ]}
                        >
                          {muscle}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {/* Secondary Muscles */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>
                    Secondary Muscles{' '}
                    <Text style={styles.fieldHint}>(optional)</Text>
                  </Text>
                  <View style={styles.chipGrid}>
                    {PRIMARY_MUSCLES.filter((m) => !primaryMuscles.includes(m)).map((muscle) => (
                      <Pressable
                        key={`secondary-${muscle}`}
                        style={[
                          styles.chipSmall,
                          secondaryMuscles.includes(muscle) ? styles.chipActive : styles.chipInactive,
                        ]}
                        onPress={() => toggleMuscle(muscle, 'secondary')}
                      >
                        <Text
                          style={[
                            styles.chipTextSmall,
                            secondaryMuscles.includes(muscle) ? styles.chipTextActive : styles.chipTextInactive,
                          ]}
                        >
                          {muscle}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </>
            ) : (
              <>
                {/* Equipment */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Equipment</Text>
                  <View style={styles.chipGrid}>
                    {availableEquipment.map((eq) => (
                      <Pressable
                        key={eq}
                        style={[
                          styles.chip,
                          equipment === eq ? styles.chipActive : styles.chipInactive,
                        ]}
                        onPress={() => setEquipment(eq)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            equipment === eq ? styles.chipTextActive : styles.chipTextInactive,
                          ]}
                        >
                          {eq.charAt(0).toUpperCase() + eq.slice(1)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {/* Difficulty */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Difficulty</Text>
                  <View style={styles.optionRow}>
                    {DIFFICULTY_OPTIONS.map((opt) => (
                      <Pressable
                        key={opt.value}
                        style={[
                          styles.optionCard,
                          difficulty === opt.value ? styles.optionCardActive : styles.optionCardInactive,
                        ]}
                        onPress={() => setDifficulty(opt.value)}
                      >
                        <Text
                          style={[
                            styles.optionCardText,
                            difficulty === opt.value ? styles.optionCardTextActive : styles.optionCardTextInactive,
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {/* Summary */}
                <View style={styles.summaryBox}>
                  <Text style={styles.summaryTitle}>{name.trim()}</Text>
                  <Text style={styles.summaryMeta}>
                    {category} {'·'} {equipment} {'·'} {difficulty}
                  </Text>
                  <Text style={styles.summaryMuscles}>
                    {primaryMuscles.join(', ')}
                    {secondaryMuscles.length > 0 ? ` + ${secondaryMuscles.join(', ')}` : ''}
                  </Text>
                  <Text style={styles.summaryMeta}>
                    {RECORD_TYPE_OPTIONS.find((o) => o.value === recordType)?.label ?? 'Weight & Reps'}
                  </Text>
                </View>
              </>
            )}
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            {step === 1 ? (
              <>
                <Pressable style={styles.cancelButton} onPress={handleClose}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
                <Pressable style={styles.nextButton} onPress={handleNext}>
                  <Text style={styles.nextText}>Next</Text>
                  <Ionicons name="arrow-forward" size={16} color={Colors.background} />
                </Pressable>
              </>
            ) : (
              <>
                <Pressable style={styles.cancelButton} onPress={() => setStep(1)}>
                  <Ionicons name="arrow-back" size={16} color={Colors.text} />
                  <Text style={styles.cancelText}>Back</Text>
                </Pressable>
                <Pressable style={styles.saveButton} onPress={handleSave}>
                  <Ionicons name="checkmark" size={18} color={Colors.background} />
                  <Text style={styles.saveText}>Save Changes</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  content: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    maxHeight: '88%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.textSecondary,
    alignSelf: 'center',
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    color: Colors.text,
  },
  stepIndicator: {
    flexDirection: 'row',
    gap: 6,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stepDotActive: {
    backgroundColor: Colors.primary,
  },
  stepDotInactive: {
    backgroundColor: Colors.border,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  fieldGroup: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.text,
    marginBottom: 10,
  },
  fieldHint: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  textInput: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: Fonts.medium,
    fontSize: 16,
    color: Colors.text,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipSmall: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipInactive: {
    backgroundColor: Colors.background,
    borderColor: Colors.border,
  },
  chipText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
  },
  chipTextSmall: {
    fontFamily: Fonts.medium,
    fontSize: 12,
  },
  chipTextActive: {
    color: Colors.background,
  },
  chipTextInactive: {
    color: Colors.textSecondary,
  },
  optionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  optionCard: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    borderCurve: 'continuous',
  },
  optionCardActive: {
    backgroundColor: `${Colors.primary}15`,
    borderColor: Colors.primary,
  },
  optionCardInactive: {
    backgroundColor: Colors.background,
    borderColor: Colors.border,
  },
  optionCardText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
  },
  optionCardTextActive: {
    color: Colors.primary,
  },
  optionCardTextInactive: {
    color: Colors.textSecondary,
  },
  recordTypeList: {
    gap: 10,
  },
  recordTypeOption: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderCurve: 'continuous',
  },
  recordTypeActive: {
    backgroundColor: `${Colors.primary}10`,
    borderColor: Colors.primary,
  },
  recordTypeInactive: {
    backgroundColor: Colors.background,
    borderColor: Colors.border,
  },
  recordTypeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  recordTypeLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  recordTypeLabelActive: {
    color: Colors.text,
  },
  recordTypeLabelInactive: {
    color: Colors.textSecondary,
  },
  recordTypeDesc: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
    marginLeft: 30,
  },
  summaryBox: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderCurve: 'continuous',
    marginTop: 4,
  },
  summaryTitle: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    color: Colors.text,
  },
  summaryMeta: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    textTransform: 'capitalize',
  },
  summaryMuscles: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 4,
    textTransform: 'capitalize',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    gap: 6,
  },
  cancelText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.text,
  },
  nextButton: {
    flex: 1.5,
    paddingVertical: 16,
    borderRadius: 14,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    gap: 6,
  },
  nextText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.background,
  },
  saveButton: {
    flex: 1.5,
    paddingVertical: 16,
    borderRadius: 14,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    gap: 6,
  },
  saveText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.background,
  },
});
