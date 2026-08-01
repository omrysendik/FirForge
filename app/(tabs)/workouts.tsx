import React, { useState, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Swipeable } from 'react-native-gesture-handler';
import { Colors } from '@/constants/Colors';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import type { Program } from '@/store/types';

type TabType = 'programs' | 'templates';

function formatLastUsed(dateStr: string): string {
  if (!dateStr) return 'Never used';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Used today';
  if (diffDays === 1) return 'Used yesterday';
  if (diffDays < 7) return `Used ${diffDays} days ago`;
  if (diffDays < 30) return `Used ${Math.floor(diffDays / 7)} weeks ago`;
  return `Used ${Math.floor(diffDays / 30)} months ago`;
}

function getDifficultyDots(program: Program): number {
  const totalExercises = program.days.reduce((sum, day) => sum + day.exercises.length, 0);
  const avgExercisesPerDay = totalExercises / Math.max(program.days.length, 1);
  if (avgExercisesPerDay <= 3) return 1;
  if (avgExercisesPerDay <= 5) return 2;
  return 3;
}

export default function WorkoutsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('programs');
  const [isLoading] = useState(false);

  const programs = useAppStore((state) => state.programs);
  const actions = useAppStore((state) => state.actions);

  const myPrograms = useMemo(
    () => programs.filter((p) => !p.isTemplate),
    [programs]
  );

  const templates = useMemo(
    () => programs.filter((p) => p.isTemplate),
    [programs]
  );

  const handleProgramPress = useCallback(
    (programId: string) => {
      router.push(`/workouts/${programId}`);
    },
    [router]
  );

  const handleDeleteProgram = useCallback(
    (programId: string, programName: string) => {
      Alert.alert(
        'Delete Program',
        `Are you sure you want to delete "${programName}"? This action cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => actions.deleteProgram(programId),
          },
        ]
      );
    },
    [actions]
  );

  const handleImportTemplate = useCallback(
    (programId: string) => {
      actions.duplicateProgram(programId);
      Alert.alert('Imported', 'Template has been added to your programs.');
      setActiveTab('programs');
    },
    [actions]
  );

  const handleCreateProgram = useCallback(() => {
    const newProgram: Program = {
      id: `program-${Date.now()}`,
      name: 'New Program',
      description: '',
      days: [],
      createdAt: new Date().toISOString(),
      lastUsed: '',
      isTemplate: false,
    };
    actions.addProgram(newProgram);
    router.push(`/workouts/${newProgram.id}`);
  }, [actions, router]);

  const handleTabPress = useCallback((tab: TabType) => {
    setActiveTab(tab);
  }, []);

  const renderRightActions = useCallback(
    (programId: string, programName: string) => {
      const RightActions = () => (
        <Pressable
          style={styles.deleteAction}
          onPress={() => handleDeleteProgram(programId, programName)}
        >
          <Ionicons name="trash-outline" size={22} color={Colors.text} />
          <Text style={styles.deleteActionText}>Delete</Text>
        </Pressable>
      );
      return RightActions;
    },
    [handleDeleteProgram]
  );

  const renderProgramCard = useCallback(
    ({ item }: { item: Program }) => {
      const exerciseCount = item.days.reduce(
        (sum, day) => sum + day.exercises.length,
        0
      );

      return (
        <Swipeable
          renderRightActions={renderRightActions(item.id, item.name)}
          overshootRight={false}
        >
          <Pressable
            style={({ pressed }) => [
              styles.card,
              pressed && styles.cardPressed,
            ]}
            onPress={() => handleProgramPress(item.id)}
          >
            <View style={styles.cardContent}>
              <Text style={styles.cardName} numberOfLines={1}>
                {item.name}
              </Text>
              <View style={styles.cardMeta}>
                <View style={styles.metaItem}>
                  <Ionicons
                    name="calendar-outline"
                    size={14}
                    color={Colors.textSecondary}
                  />
                  <Text style={styles.metaText}>
                    {item.days.length} days/week
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons
                    name="barbell-outline"
                    size={14}
                    color={Colors.textSecondary}
                  />
                  <Text style={styles.metaText}>
                    {exerciseCount} exercises
                  </Text>
                </View>
              </View>
              <Text style={styles.cardLastUsed}>
                {formatLastUsed(item.lastUsed)}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={Colors.textSecondary}
            />
          </Pressable>
        </Swipeable>
      );
    },
    [handleProgramPress, renderRightActions]
  );

  const renderTemplateCard = useCallback(
    ({ item }: { item: Program }) => {
      const difficulty = getDifficultyDots(item);

      return (
        <Pressable
          style={({ pressed }) => [
            styles.card,
            pressed && styles.cardPressed,
          ]}
          onPress={() => handleProgramPress(item.id)}
        >
          <View style={styles.cardContent}>
            <Text style={styles.cardName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.cardDescription} numberOfLines={2}>
              {item.description}
            </Text>
            <View style={styles.cardMeta}>
              <View style={styles.metaItem}>
                <Ionicons
                  name="calendar-outline"
                  size={14}
                  color={Colors.textSecondary}
                />
                <Text style={styles.metaText}>
                  {item.days.length} days/week
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaText}>Difficulty: </Text>
                {[1, 2, 3].map((dot) => (
                  <View
                    key={dot}
                    style={[
                      styles.difficultyDot,
                      dot <= difficulty && styles.difficultyDotActive,
                    ]}
                  />
                ))}
              </View>
            </View>
            <Pressable
              style={styles.importButton}
              onPress={() => handleImportTemplate(item.id)}
            >
              <Ionicons name="download-outline" size={16} color={Colors.background} />
              <Text style={styles.importButtonText}>Import</Text>
            </Pressable>
          </View>
        </Pressable>
      );
    },
    [handleProgramPress, handleImportTemplate]
  );

  const renderEmptyPrograms = useCallback(
    () => (
      <View style={styles.emptyContainer}>
        <Ionicons
          name="barbell-outline"
          size={48}
          color={Colors.textSecondary}
        />
        <Text style={styles.emptyTitle}>No Programs Yet</Text>
        <Text style={styles.emptySubtitle}>
          Create a new program or import a template to get started.
        </Text>
      </View>
    ),
    []
  );

  const renderEmptyTemplates = useCallback(
    () => (
      <View style={styles.emptyContainer}>
        <Ionicons
          name="document-text-outline"
          size={48}
          color={Colors.textSecondary}
        />
        <Text style={styles.emptyTitle}>No Templates Available</Text>
        <Text style={styles.emptySubtitle}>
          Templates will appear here when available.
        </Text>
      </View>
    ),
    []
  );

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Workouts</Text>
      </View>

      <View style={styles.tabBar}>
        <Pressable
          style={[
            styles.tab,
            activeTab === 'programs' && styles.tabActive,
          ]}
          onPress={() => handleTabPress('programs')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'programs' && styles.tabTextActive,
            ]}
          >
            My Programs
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.tab,
            activeTab === 'templates' && styles.tabActive,
          ]}
          onPress={() => handleTabPress('templates')}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === 'templates' && styles.tabTextActive,
            ]}
          >
            Templates
          </Text>
        </Pressable>
      </View>

      {activeTab === 'programs' ? (
        <FlatList
          data={myPrograms}
          keyExtractor={(item) => item.id}
          renderItem={renderProgramCard}
          ListEmptyComponent={renderEmptyPrograms}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <FlatList
          data={templates}
          keyExtractor={(item) => item.id}
          renderItem={renderTemplateCard}
          ListEmptyComponent={renderEmptyTemplates}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {activeTab === 'programs' && (
        <Pressable
          style={[styles.fab, { bottom: insets.bottom + 24 }]}
          onPress={handleCreateProgram}
        >
          <Ionicons name="add" size={28} color={Colors.background} />
        </Pressable>
      )}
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
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    color: Colors.text,
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 10,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.background,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
    flexGrow: 1,
    gap: 12,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardPressed: {
    opacity: 0.8,
  },
  cardContent: {
    flex: 1,
  },
  cardName: {
    fontFamily: Fonts.bold,
    fontSize: 17,
    color: Colors.text,
    marginBottom: 6,
  },
  cardDescription: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 8,
    lineHeight: 18,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  cardLastUsed: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  difficultyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.surfaceLight,
    marginLeft: 2,
  },
  difficultyDotActive: {
    backgroundColor: Colors.primary,
  },
  importButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  importButtonText: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    color: Colors.background,
  },
  deleteAction: {
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    borderRadius: 16,
    marginLeft: 10,
  },
  deleteActionText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
    color: Colors.text,
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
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
    lineHeight: 20,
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
