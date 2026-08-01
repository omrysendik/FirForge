import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "@/constants/Colors";
import { Fonts } from "@/constants/Typography";
import { useAppStore } from "@/store/useAppStore";
import { AddExerciseModal } from "@/components/add-exercise-modal";
import type { Exercise } from "@/store/types";

const EQUIPMENT_OPTIONS = ["All", "Barbell", "Dumbbell", "Cable", "Machine", "Bodyweight", "P-Bars", "Rings", "Pull Up Bar", "Dip Bars", "Resistance Band"] as const;

type EquipmentFilter = (typeof EQUIPMENT_OPTIONS)[number];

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

export default function ExerciseLibraryScreen() {
  const insets = useSafeAreaInsets();
  const exercises = useAppStore((state) => state.exercises);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentFilter>("All");
  const [showAddModal, setShowAddModal] = useState(false);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    exercises.forEach((ex) => cats.add(ex.category));
    return ["All", ...Array.from(cats).sort()];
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

    if (selectedCategory !== "All") {
      result = result.filter((ex) => ex.category === selectedCategory);
    }

    if (selectedEquipment !== "All") {
      const equipmentFilter = selectedEquipment.toLowerCase();
      result = result.filter((ex) => {
        const eq = ex.equipment.toLowerCase();
        if (equipmentFilter === "dumbbell") {
          return eq === "dumbbells" || eq === "dumbbell";
        }
        if (equipmentFilter === "p-bars") {
          return eq.includes("p-bar") || eq.includes("p bar");
        }
        if (equipmentFilter === "pull up bar") {
          return eq.includes("pull up bar");
        }
        if (equipmentFilter === "dip bars") {
          return eq.includes("dip bar");
        }
        if (equipmentFilter === "rings") {
          return eq.includes("ring");
        }
        if (equipmentFilter === "resistance band") {
          return eq.includes("band") || eq.includes("resistance");
        }
        return eq === equipmentFilter;
      });
    }

    return result;
  }, [exercises, searchQuery, selectedCategory, selectedEquipment]);

  const handleExercisePress = useCallback((exerciseId: string) => {
    router.push(`/exercises/${exerciseId}`);
  }, []);

  const handleCategoryFilter = useCallback((category: string) => {
    setSelectedCategory(category);
  }, []);

  const handleEquipmentFilter = useCallback((equipment: EquipmentFilter) => {
    setSelectedEquipment(equipment);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedCategory("All");
    setSelectedEquipment("All");
  }, []);

  const handleExerciseCreated = useCallback((exercise: Exercise) => {
    // Navigate to the newly created exercise
    router.push(`/exercises/${exercise.id}`);
  }, []);

  const renderExerciseItem = useCallback(
    ({ item }: { item: Exercise }) => (
      <Pressable
        style={styles.exerciseItem}
        onPress={() => handleExercisePress(item.id)}
      >
        <View style={styles.exerciseContent}>
          <View style={styles.exerciseHeader}>
            <Text style={styles.exerciseName} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={styles.badgeRow}>
              {item.isCustom && (
                <View style={styles.customBadge}>
                  <Text style={styles.customBadgeText}>Custom</Text>
                </View>
              )}
              <View style={styles.difficultyBadge}>
                <View
                  style={[
                    styles.difficultyDot,
                    { backgroundColor: getDifficultyColor(item.difficulty) },
                  ]}
                />
                <Text style={styles.difficultyText}>{item.difficulty}</Text>
              </View>
            </View>
          </View>
          <View style={styles.exerciseMeta}>
            <View style={styles.muscleTags}>
              {item.primaryMuscles.map((muscle) => (
                <View key={muscle} style={styles.muscleTag}>
                  <Text style={styles.muscleTagText}>{muscle}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.equipmentText}>{item.equipment}</Text>
          </View>
        </View>
        <Ionicons
          name="chevron-forward"
          size={18}
          color={Colors.textSecondary}
        />
      </Pressable>
    ),
    [handleExercisePress]
  );

  const keyExtractor = useCallback((item: Exercise) => item.id, []);

  if (!exercises) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.title}>Exercise Library</Text>
        <Pressable
          style={styles.headerAddButton}
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add" size={20} color={Colors.background} />
          <Text style={styles.headerAddText}>New</Text>
        </Pressable>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons
          name="search"
          size={20}
          color={Colors.textSecondary}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search exercises..."
          placeholderTextColor={Colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCorrect={false}
          autoCapitalize="none"
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery("")} style={styles.clearButton}>
            <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
          </Pressable>
        )}
      </View>

      <View style={styles.filtersSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={styles.filterScroll}
        >
          {categories.map((category) => (
            <Pressable
              key={category}
              style={[
                styles.filterChip,
                selectedCategory === category
                  ? styles.filterChipActive
                  : styles.filterChipInactive,
              ]}
              onPress={() => handleCategoryFilter(category)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedCategory === category
                    ? styles.filterChipTextActive
                    : styles.filterChipTextInactive,
                ]}
              >
                {category === "All" ? "All" : category.charAt(0).toUpperCase() + category.slice(1)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={styles.filterScroll}
        >
          {EQUIPMENT_OPTIONS.map((equipment) => (
            <Pressable
              key={equipment}
              style={[
                styles.filterChip,
                selectedEquipment === equipment
                  ? styles.filterChipActive
                  : styles.filterChipInactive,
              ]}
              onPress={() => handleEquipmentFilter(equipment)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedEquipment === equipment
                    ? styles.filterChipTextActive
                    : styles.filterChipTextInactive,
                ]}
              >
                {equipment}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View style={styles.resultCount}>
        <Text style={styles.resultCountText}>
          {filteredExercises.length} exercise{filteredExercises.length !== 1 ? "s" : ""}
        </Text>
      </View>

      {filteredExercises.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="barbell-outline" size={48} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>No exercises found</Text>
          <Text style={styles.emptySubtitle}>
            Try adjusting your search or clearing filters
          </Text>
          <Pressable style={styles.clearFiltersButton} onPress={handleClearFilters}>
            <Text style={styles.clearFiltersText}>Clear Filters</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredExercises}
          renderItem={renderExerciseItem}
          keyExtractor={keyExtractor}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={15}
        />
      )}

      {/* Floating Action Button */}
      <Pressable
        style={[styles.fab, { bottom: insets.bottom + 20 }]}
        onPress={() => setShowAddModal(true)}
      >
        <Ionicons name="add" size={28} color={Colors.background} />
      </Pressable>

      {/* Add Custom Exercise Modal */}
      <AddExerciseModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={handleExerciseCreated}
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
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    color: Colors.text,
  },
  headerAddButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderCurve: "continuous",
  },
  headerAddText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    color: Colors.background,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    height: 48,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 16,
    color: Colors.text,
    height: 48,
  },
  clearButton: {
    padding: 4,
  },
  filtersSection: {
    marginTop: 12,
  },
  filterScroll: {
    flexGrow: 0,
  },
  filterRow: {
    paddingHorizontal: 20,
    paddingVertical: 6,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
  },
  filterChipInactive: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
  },
  filterChipTextActive: {
    color: Colors.background,
  },
  filterChipTextInactive: {
    color: Colors.textSecondary,
  },
  resultCount: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  resultCountText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  exerciseItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  exerciseContent: {
    flex: 1,
    marginRight: 8,
  },
  exerciseHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
    gap: 8,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  customBadge: {
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  customBadgeText: {
    fontFamily: Fonts.medium,
    fontSize: 9,
    color: Colors.primary,
  },
  exerciseName: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    color: Colors.text,
    flex: 1,
    marginRight: 8,
  },
  difficultyBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  difficultyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  difficultyText: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.textSecondary,
    textTransform: "capitalize",
  },
  exerciseMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  muscleTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    flex: 1,
  },
  muscleTag: {
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  muscleTagText: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    color: Colors.textSecondary,
    textTransform: "capitalize",
  },
  equipmentText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSecondary,
    textTransform: "capitalize",
    marginLeft: 8,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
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
    textAlign: "center",
    marginTop: 8,
  },
  clearFiltersButton: {
    marginTop: 20,
    backgroundColor: Colors.surface,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  clearFiltersText: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.primary,
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 4px 14px rgba(232, 255, 71, 0.3)",
  },
});
