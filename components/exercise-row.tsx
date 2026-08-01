import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';

interface ExerciseRowProps {
  name: string;
  primaryMuscles: string[];
  equipment: string;
  difficulty: string;
  onPress: () => void;
}

export default function ExerciseRow({
  name,
  primaryMuscles,
  equipment,
  difficulty,
  onPress,
}: ExerciseRowProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        pressed && styles.containerPressed,
      ]}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={Colors.textSecondary}
          />
        </View>
        <View style={styles.tagsRow}>
          {primaryMuscles.map((muscle) => (
            <View key={muscle} style={styles.muscleChip}>
              <Text style={styles.muscleChipText}>{muscle}</Text>
            </View>
          ))}
          <View style={styles.equipmentTag}>
            <Text style={styles.equipmentTagText}>{equipment}</Text>
          </View>
          <View style={styles.difficultyTag}>
            <Text style={styles.difficultyTagText}>{difficulty}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  containerPressed: {
    opacity: 0.7,
  },
  content: {
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
    marginRight: 8,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  muscleChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(232, 255, 71, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(232, 255, 71, 0.3)',
  },
  muscleChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primary,
  },
  equipmentTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: Colors.surfaceLight,
  },
  equipmentTagText: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  difficultyTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: Colors.surfaceLight,
  },
  difficultyTagText: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
});
