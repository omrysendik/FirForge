import React, { useCallback } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';

interface SetInputRowProps {
  setNumber: number;
  weight: string;
  reps: string;
  previousWeight?: string;
  previousReps?: string;
  isWarmup: boolean;
  isCompleted: boolean;
  onWeightChange: (value: string) => void;
  onRepsChange: (value: string) => void;
  onToggleComplete: () => void;
}

export default function SetInputRow({
  setNumber,
  weight,
  reps,
  previousWeight,
  previousReps,
  isWarmup,
  isCompleted,
  onWeightChange,
  onRepsChange,
  onToggleComplete,
}: SetInputRowProps) {
  const handleWeightChange = useCallback(
    (value: string) => {
      onWeightChange(value);
    },
    [onWeightChange]
  );

  const handleRepsChange = useCallback(
    (value: string) => {
      onRepsChange(value);
    },
    [onRepsChange]
  );

  const handleToggle = useCallback(() => {
    onToggleComplete();
  }, [onToggleComplete]);

  return (
    <View style={[styles.container, isCompleted && styles.containerCompleted]}>
      <View style={styles.setNumberContainer}>
        <Text style={[styles.setNumber, isWarmup && styles.warmupText]}>
          {isWarmup ? 'W' : setNumber}
        </Text>
      </View>

      <View style={styles.previousContainer}>
        {previousWeight && previousReps ? (
          <Text style={styles.previousText}>
            {previousWeight} x {previousReps}
          </Text>
        ) : (
          <Text style={styles.previousText}>-</Text>
        )}
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.input, isCompleted && styles.inputCompleted]}
          value={weight}
          onChangeText={handleWeightChange}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={Colors.textSecondary}
          editable={!isCompleted}
        />
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={[styles.input, isCompleted && styles.inputCompleted]}
          value={reps}
          onChangeText={handleRepsChange}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor={Colors.textSecondary}
          editable={!isCompleted}
        />
      </View>

      <Pressable
        onPress={handleToggle}
        style={[
          styles.checkButton,
          isCompleted && styles.checkButtonCompleted,
        ]}
        hitSlop={6}
      >
        <Ionicons
          name="checkmark"
          size={18}
          color={isCompleted ? Colors.background : Colors.textSecondary}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 8,
  },
  containerCompleted: {
    backgroundColor: 'rgba(46, 213, 115, 0.05)',
  },
  setNumberContainer: {
    width: 28,
    alignItems: 'center',
  },
  setNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  warmupText: {
    color: Colors.primary,
  },
  previousContainer: {
    width: 64,
    alignItems: 'center',
  },
  previousText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  inputContainer: {
    flex: 1,
  },
  input: {
    backgroundColor: Colors.surfaceLight,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  inputCompleted: {
    backgroundColor: 'rgba(46, 213, 115, 0.1)',
    borderColor: Colors.success,
  },
  checkButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkButtonCompleted: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
});
