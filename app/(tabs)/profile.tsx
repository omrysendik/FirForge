import React, { useCallback, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Switch,
  Pressable,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Fonts } from '@/constants/Typography';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/hooks/useTheme';
import { ImportDataModal } from '@/components/import-data-modal';
import type { BodyStats } from '@/store/types';

const TRAINING_GOALS = ['Strength', 'Hypertrophy', 'Endurance', 'Weight Loss', 'General Fitness'];

const REST_TIMER_OPTIONS = [30, 45, 60, 90, 120, 180, 240, 300];

interface SettingRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  isToggle?: boolean;
  toggleValue?: boolean;
  onToggle?: (value: boolean) => void;
  onPress?: () => void;
  showChevron?: boolean;
  destructive?: boolean;
}

function SettingRow({
  icon,
  label,
  value,
  isToggle,
  toggleValue,
  onToggle,
  onPress,
  showChevron,
  destructive,
}: SettingRowProps) {
  const { colors } = useTheme();

  const content = (
    <View style={[settingStyles.row, { borderBottomColor: colors.border }]}>
      <View style={settingStyles.left}>
        <View style={[settingStyles.iconContainer, { backgroundColor: colors.surfaceLight }]}>
          <Ionicons name={icon} size={20} color={destructive ? colors.accent : colors.primary} />
        </View>
        <Text style={[settingStyles.label, { color: destructive ? colors.accent : colors.text }]}>
          {label}
        </Text>
      </View>
      <View style={settingStyles.right}>
        {isToggle && onToggle ? (
          <Switch
            value={toggleValue}
            onValueChange={onToggle}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.text}
          />
        ) : (
          <>
            {value ? (
              <Text style={[settingStyles.value, { color: colors.textSecondary }]}>{value}</Text>
            ) : null}
            {showChevron ? (
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textSecondary}
                style={settingStyles.chevron}
              />
            ) : null}
          </>
        )}
      </View>
    </View>
  );

  if (onPress && !isToggle) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.7 }}>
        {content}
      </Pressable>
    );
  }

  return content;
}

const settingStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 15,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  value: {
    fontFamily: Fonts.regular,
    fontSize: 14,
  },
  chevron: {
    marginLeft: 4,
  },
});

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  const userProfile = useAppStore((s) => s.userProfile);
  const bodyStats = useAppStore((s) => s.bodyStats);
  const workoutLogs = useAppStore((s) => s.workoutLogs);
  const personalRecords = useAppStore((s) => s.personalRecords);
  const programs = useAppStore((s) => s.programs);
  const preferences = useAppStore((s) => s.preferences);
  const actions = useAppStore((s) => s.actions);

  const [showEditNameModal, setShowEditNameModal] = useState(false);
  const [showBodyStatsModal, setShowBodyStatsModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showTrainingAgeModal, setShowTrainingAgeModal] = useState(false);
  const [showRestTimerModal, setShowRestTimerModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const [editName, setEditName] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editHeight, setEditHeight] = useState('');
  const [editTrainingAge, setEditTrainingAge] = useState('');

  const latestBodyStats = useMemo(() => {
    if (bodyStats.length === 0) return null;
    const sorted = [...bodyStats].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    return sorted[0];
  }, [bodyStats]);

  const totalVolume = useMemo(() => {
    return workoutLogs.reduce((sum, log) => sum + log.totalVolume, 0);
  }, [workoutLogs]);

  const memberSinceDate = useMemo(() => {
    if (workoutLogs.length === 0) return 'Today';
    const sorted = [...workoutLogs].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    const firstDate = new Date(sorted[0].date);
    return firstDate.toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });
  }, [workoutLogs]);

  const userInitial = useMemo(() => {
    return userProfile.name.charAt(0).toUpperCase();
  }, [userProfile.name]);

  // Format helpers
  const formatWeight = useCallback(
    (weight: number) => {
      if (preferences.units === 'lbs') {
        return `${Math.round(weight * 2.205)} lbs`;
      }
      return `${weight.toFixed(1)} kg`;
    },
    [preferences.units]
  );

  const formatVolume = useCallback(
    (volume: number) => {
      if (preferences.units === 'lbs') {
        return `${Math.round(volume * 2.205).toLocaleString()} lbs`;
      }
      return `${Math.round(volume).toLocaleString()} kg`;
    },
    [preferences.units]
  );

  const formatRestTimer = useCallback((seconds: number) => {
    if (seconds >= 60) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
    }
    return `${seconds}s`;
  }, []);

  // Handlers
  const handleOpenEditName = useCallback(() => {
    setEditName(userProfile.name);
    setShowEditNameModal(true);
  }, [userProfile.name]);

  const handleSaveName = useCallback(() => {
    const name = editName.trim();
    if (name.length > 0) {
      actions.updateProfile({ name });
    }
    setShowEditNameModal(false);
  }, [editName, actions]);

  const handleOpenBodyStats = useCallback(() => {
    setEditWeight(latestBodyStats ? String(latestBodyStats.bodyweight) : '');
    setEditHeight(latestBodyStats ? String(latestBodyStats.height) : '');
    setShowBodyStatsModal(true);
  }, [latestBodyStats]);

  const handleSaveBodyStats = useCallback(() => {
    const weight = parseFloat(editWeight);
    const height = parseFloat(editHeight);

    if (isNaN(weight) || weight <= 0) {
      Alert.alert('Invalid Weight', 'Please enter a valid body weight.');
      return;
    }
    if (isNaN(height) || height <= 0) {
      Alert.alert('Invalid Height', 'Please enter a valid height in cm.');
      return;
    }

    const newStats: BodyStats = {
      date: new Date().toISOString(),
      bodyweight: weight,
      height,
      notes: '',
    };
    actions.addBodyStats(newStats);
    setShowBodyStatsModal(false);
  }, [editWeight, editHeight, actions]);

  const handleSelectGoal = useCallback(
    (goal: string) => {
      actions.updateProfile({ trainingGoal: goal });
      setShowGoalModal(false);
    },
    [actions]
  );

  const handleOpenTrainingAge = useCallback(() => {
    setEditTrainingAge(String(userProfile.trainingAge));
    setShowTrainingAgeModal(true);
  }, [userProfile.trainingAge]);

  const handleSaveTrainingAge = useCallback(() => {
    const age = parseInt(editTrainingAge, 10);
    if (isNaN(age) || age < 0 || age > 50) {
      Alert.alert('Invalid', 'Please enter a valid training age (0-50 years).');
      return;
    }
    actions.updateProfile({ trainingAge: age });
    setShowTrainingAgeModal(false);
  }, [editTrainingAge, actions]);

  const handleUnitsToggle = useCallback(() => {
    actions.toggleUnits();
  }, [actions]);

  const handleThemeToggle = useCallback(() => {
    actions.toggleTheme();
  }, [actions]);

  const handleRestTimerAlertToggle = useCallback(
    (value: boolean) => {
      actions.updatePreferences({
        notifications: { ...preferences.notifications, restTimerAlerts: value },
      });
    },
    [actions, preferences.notifications]
  );

  const handleWorkoutReminderToggle = useCallback(
    (value: boolean) => {
      actions.updatePreferences({
        notifications: { ...preferences.notifications, workoutReminders: value },
      });
    },
    [actions, preferences.notifications]
  );


  const handleSelectRestTimer = useCallback(
    (seconds: number) => {
      actions.updatePreferences({ restTimerDefault: seconds });
      setShowRestTimerModal(false);
    },
    [actions]
  );

  const handleExportData = useCallback(async () => {
    try {
      const exportData = {
        exportDate: new Date().toISOString(),
        appVersion: '1.0.0',
        userProfile,
        programs: programs.filter((p) => !p.isTemplate),
        workoutLogs,
        personalRecords,
        bodyStats,
        preferences,
      };

      const jsonString = JSON.stringify(exportData, null, 2);

      await Share.share({
        message: jsonString,
        title: 'FitForge Data Export',
      });
    } catch (error) {
      if (error instanceof Error && error.message !== 'User did not share') {
        Alert.alert('Export Failed', 'There was an error exporting your data. Please try again.');
      }
    }
  }, [userProfile, programs, workoutLogs, personalRecords, bodyStats, preferences]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Avatar Section */}
      <Pressable style={styles.avatarSection} onPress={handleOpenEditName}>
        <View style={[styles.avatarCircle, { backgroundColor: colors.surfaceLight, borderColor: colors.primary }]}>
          <Text style={[styles.avatarInitial, { color: colors.primary }]}>{userInitial}</Text>
        </View>
        <Text style={[styles.userName, { color: colors.text }]}>{userProfile.name}</Text>
        <View style={styles.editNameRow}>
          <Ionicons name="create-outline" size={14} color={colors.primary} />
          <Text style={[styles.editLink, { color: colors.primary }]}>Edit Profile</Text>
        </View>
      </Pressable>

      {/* Body Stats Card */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Body Stats</Text>
          <Pressable
            onPress={handleOpenBodyStats}
            style={[styles.updateButton, { backgroundColor: colors.surfaceLight }]}
          >
            <Ionicons name="refresh-outline" size={14} color={colors.primary} />
            <Text style={[styles.updateButtonText, { color: colors.primary }]}>Update</Text>
          </Pressable>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {latestBodyStats ? formatWeight(latestBodyStats.bodyweight) : '--'}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Weight</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {latestBodyStats ? `${latestBodyStats.height} cm` : '--'}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Height</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {userProfile.trainingAge} {userProfile.trainingAge === 1 ? 'yr' : 'yrs'}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Training Age</Text>
          </View>
        </View>
      </View>

      {/* Training Info */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.cardTitleStandalone, { color: colors.text }]}>Training Info</Text>
        <SettingRow
          icon="trophy-outline"
          label="Training Goal"
          value={userProfile.trainingGoal}
          showChevron
          onPress={() => setShowGoalModal(true)}
        />
        <SettingRow
          icon="time-outline"
          label="Training Age"
          value={`${userProfile.trainingAge} ${userProfile.trainingAge === 1 ? 'year' : 'years'}`}
          showChevron
          onPress={handleOpenTrainingAge}
        />
      </View>

      {/* Settings Section */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>Settings</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <SettingRow
            icon="barbell-outline"
            label={preferences.units === 'kg' ? 'Metric (kg)' : 'Imperial (lbs)'}
            isToggle
            toggleValue={preferences.units === 'lbs'}
            onToggle={handleUnitsToggle}
          />
          <View style={[styles.settingSeparator, { backgroundColor: colors.border }]}>
            <Text style={[styles.unitsHint, { color: colors.textSecondary }]}>
              {preferences.units === 'kg' ? 'Metric (kg) - tap to switch to Imperial (lbs)' : 'Imperial (lbs) - tap to switch to Metric (kg)'}
            </Text>
          </View>
          <SettingRow
            icon="moon-outline"
            label="Dark Mode"
            isToggle
            toggleValue={isDark}
            onToggle={handleThemeToggle}
          />
          <SettingRow
            icon="timer-outline"
            label="Rest Timer Default"
            value={formatRestTimer(preferences.restTimerDefault)}
            showChevron
            onPress={() => setShowRestTimerModal(true)}
          />
        </View>
      </View>

      {/* Notifications */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>Notifications</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <SettingRow
            icon="alarm-outline"
            label="Rest Timer Alerts"
            isToggle
            toggleValue={preferences.notifications.restTimerAlerts}
            onToggle={handleRestTimerAlertToggle}
          />
          <SettingRow
            icon="notifications-outline"
            label="Workout Reminders"
            isToggle
            toggleValue={preferences.notifications.workoutReminders}
            onToggle={handleWorkoutReminderToggle}
          />
        </View>
      </View>

      {/* Data Section */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>Data</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <SettingRow
            icon="cloud-upload-outline"
            label="Import Workout History"
            onPress={() => setShowImportModal(true)}
            showChevron
          />
          <SettingRow
            icon="download-outline"
            label="Export Data (JSON)"
            onPress={handleExportData}
            showChevron
          />
          <SettingRow
            icon="list-outline"
            label="Workout History"
            value={`${workoutLogs.length} workouts`}
            showChevron
            onPress={() =>
              Alert.alert(
                'Workout History',
                `You have completed ${workoutLogs.length} workouts with a total volume of ${formatVolume(totalVolume)}.`
              )
            }
          />
        </View>
      </View>

      {/* Stats Summary */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>Stats Summary</Text>
        <View style={styles.summaryGrid}>
          <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="fitness-outline" size={24} color={colors.primary} />
            <Text style={[styles.summaryValue, { color: colors.text, fontVariant: ['tabular-nums'] }]}>
              {workoutLogs.length}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Workouts</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="barbell-outline" size={24} color={colors.primary} />
            <Text style={[styles.summaryValue, { color: colors.text }]}>{formatVolume(totalVolume)}</Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Volume</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="trophy-outline" size={24} color={colors.primary} />
            <Text style={[styles.summaryValue, { color: colors.text, fontVariant: ['tabular-nums'] }]}>
              {personalRecords.length}
            </Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Personal Records</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="calendar-outline" size={24} color={colors.primary} />
            <Text style={[styles.summaryValue, { color: colors.text }]}>{memberSinceDate}</Text>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Member Since</Text>
          </View>
        </View>
      </View>

      <View style={{ height: insets.bottom + 100 }} />

      {/* Edit Name Modal */}
      <Modal visible={showEditNameModal} transparent animationType="slide" onRequestClose={() => setShowEditNameModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowEditNameModal(false)} />
          <View style={[styles.modalContent, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.textSecondary }]} />
            <Text style={[styles.modalTitle, { color: colors.text }]}>Edit Name</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              placeholder="Your name"
              placeholderTextColor={colors.textSecondary}
              value={editName}
              onChangeText={setEditName}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSaveName}
            />
            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalCancelBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                onPress={() => setShowEditNameModal(false)}
              >
                <Text style={[styles.modalCancelText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalSaveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveName}
                disabled={!editName.trim()}
              >
                <Text style={[styles.modalSaveText, { color: colors.background }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Body Stats Modal */}
      <Modal visible={showBodyStatsModal} transparent animationType="slide" onRequestClose={() => setShowBodyStatsModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowBodyStatsModal(false)} />
          <View style={[styles.modalContent, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.textSecondary }]} />
            <Text style={[styles.modalTitle, { color: colors.text }]}>Update Body Stats</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              Enter your current measurements.
            </Text>
            <View style={styles.inputRow}>
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
                  Weight ({preferences.units})
                </Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  placeholder={preferences.units === 'kg' ? '78.0' : '172'}
                  placeholderTextColor={colors.textSecondary}
                  value={editWeight}
                  onChangeText={setEditWeight}
                  keyboardType="decimal-pad"
                  autoFocus
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Height (cm)</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  placeholder="178"
                  placeholderTextColor={colors.textSecondary}
                  value={editHeight}
                  onChangeText={setEditHeight}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalCancelBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                onPress={() => setShowBodyStatsModal(false)}
              >
                <Text style={[styles.modalCancelText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalSaveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveBodyStats}
              >
                <Text style={[styles.modalSaveText, { color: colors.background }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Training Goal Modal */}
      <Modal visible={showGoalModal} transparent animationType="slide" onRequestClose={() => setShowGoalModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowGoalModal(false)} />
          <View style={[styles.modalContent, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.textSecondary }]} />
            <Text style={[styles.modalTitle, { color: colors.text }]}>Training Goal</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              What are you training for?
            </Text>
            <View style={styles.goalList}>
              {TRAINING_GOALS.map((goal) => {
                const isSelected = userProfile.trainingGoal === goal;
                return (
                  <Pressable
                    key={goal}
                    style={[
                      styles.goalOption,
                      { backgroundColor: colors.background, borderColor: isSelected ? colors.primary : colors.border },
                    ]}
                    onPress={() => handleSelectGoal(goal)}
                  >
                    <Text style={[styles.goalText, { color: isSelected ? colors.primary : colors.text }]}>
                      {goal}
                    </Text>
                    {isSelected && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Training Age Modal */}
      <Modal visible={showTrainingAgeModal} transparent animationType="slide" onRequestClose={() => setShowTrainingAgeModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowTrainingAgeModal(false)} />
          <View style={[styles.modalContent, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.textSecondary }]} />
            <Text style={[styles.modalTitle, { color: colors.text }]}>Training Age</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              How many years have you been training consistently?
            </Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              placeholder="Years of training"
              placeholderTextColor={colors.textSecondary}
              value={editTrainingAge}
              onChangeText={setEditTrainingAge}
              keyboardType="number-pad"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSaveTrainingAge}
            />
            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalCancelBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
                onPress={() => setShowTrainingAgeModal(false)}
              >
                <Text style={[styles.modalCancelText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalSaveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveTrainingAge}
              >
                <Text style={[styles.modalSaveText, { color: colors.background }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Rest Timer Modal */}
      <Modal visible={showRestTimerModal} transparent animationType="slide" onRequestClose={() => setShowRestTimerModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowRestTimerModal(false)} />
          <View style={[styles.modalContent, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.textSecondary }]} />
            <Text style={[styles.modalTitle, { color: colors.text }]}>Default Rest Timer</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              Choose how long to rest between sets.
            </Text>
            <View style={styles.restTimerGrid}>
              {REST_TIMER_OPTIONS.map((seconds) => {
                const isSelected = preferences.restTimerDefault === seconds;
                return (
                  <Pressable
                    key={seconds}
                    style={[
                      styles.restTimerOption,
                      {
                        backgroundColor: isSelected ? colors.primary : colors.background,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => handleSelectRestTimer(seconds)}
                  >
                    <Text
                      style={[
                        styles.restTimerText,
                        { color: isSelected ? colors.background : colors.text },
                      ]}
                    >
                      {formatRestTimer(seconds)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Import Data Modal */}
      <ImportDataModal
        visible={showImportModal}
        onClose={() => setShowImportModal(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: Fonts.bold,
    fontSize: 36,
  },
  userName: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    marginTop: 12,
  },
  editNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  editLink: {
    fontFamily: Fonts.medium,
    fontSize: 14,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
  },
  cardTitleStandalone: {
    fontFamily: Fonts.semiBold,
    fontSize: 16,
    marginBottom: 4,
  },
  updateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  updateButtonText: {
    fontFamily: Fonts.medium,
    fontSize: 12,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: Fonts.bold,
    fontSize: 16,
  },
  statLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 32,
  },
  sectionContainer: {
    marginTop: 8,
  },
  sectionHeader: {
    fontFamily: Fonts.semiBold,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
    marginLeft: 4,
  },
  settingSeparator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 46,
    marginVertical: 2,
  },
  unitsHint: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 6,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  summaryCard: {
    width: '47%',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
  },
  summaryValue: {
    fontFamily: Fonts.bold,
    fontSize: 18,
    marginTop: 8,
    textAlign: 'center',
  },
  summaryLabel: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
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
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    marginBottom: 6,
  },
  modalSubtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: Fonts.medium,
    fontSize: 16,
    marginBottom: 20,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    marginBottom: 8,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  modalCancelText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalSaveText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
  },
  goalList: {
    gap: 10,
    marginBottom: 20,
  },
  goalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  goalText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
  },
  restTimerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  restTimerOption: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    minWidth: '28%',
    alignItems: 'center',
  },
  restTimerText: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
});
