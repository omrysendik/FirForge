import React, { useState, useCallback, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  Modal,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fonts } from '@/constants/Typography';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/store/useAppStore';
import { importWorkoutData, type ImportProgress, type ImportResult } from '@/store/import-service';
import { IMPORTED_PROFILE } from '@/store/import-data';
import type { ThemeColors } from '@/constants/Theme';

interface ImportDataModalProps {
  visible: boolean;
  onClose: () => void;
}

type ImportState = 'idle' | 'importing' | 'success' | 'error';

export function ImportDataModal({ visible, onClose }: ImportDataModalProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const exercises = useAppStore((s) => s.exercises);
  const actions = useAppStore((s) => s.actions);

  const [importState, setImportState] = useState<ImportState>('idle');
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const progressAnim = useRef(new Animated.Value(0)).current;

  const handleImport = useCallback(async () => {
    setImportState('importing');
    setProgress(null);
    setResult(null);
    setErrorMessage('');
    progressAnim.setValue(0);

    try {
      const importResult = await importWorkoutData(exercises, (prog) => {
        setProgress(prog);

        // Animate progress bar
        const phases = ['exercises', 'programs', 'sessions', 'records', 'bodyStats', 'complete'];
        const phaseIndex = phases.indexOf(prog.phase);
        const phaseProgress = prog.total > 0 ? prog.current / prog.total : 0;
        const overallProgress = (phaseIndex + phaseProgress) / phases.length;

        Animated.timing(progressAnim, {
          toValue: overallProgress,
          duration: 200,
          useNativeDriver: false,
        }).start();
      });

      // Apply to store
      actions.bulkImport({
        exercises: importResult.exercises,
        programs: importResult.programs,
        workoutLogs: importResult.workoutLogs,
        personalRecords: importResult.personalRecords,
        bodyStats: importResult.bodyStats,
        userProfile: {
          name: 'Athlete',
          units: IMPORTED_PROFILE.units,
          trainingGoal: 'Calisthenics',
          trainingAge: Math.floor(
            (Date.now() - new Date('2023-05-01').getTime()) / (365.25 * 24 * 60 * 60 * 1000)
          ),
        },
      });

      setResult(importResult.result);
      setImportState('success');

      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      }).start();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'An unexpected error occurred during import.');
      setImportState('error');
    }
  }, [exercises, actions, progressAnim]);

  const handleClose = useCallback(() => {
    if (importState !== 'importing') {
      setImportState('idle');
      setProgress(null);
      setResult(null);
      setErrorMessage('');
      progressAnim.setValue(0);
      onClose();
    }
  }, [importState, onClose, progressAnim]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const renderPhaseIcon = (phase: string) => {
    const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
      exercises: 'barbell-outline',
      programs: 'document-text-outline',
      sessions: 'calendar-outline',
      records: 'trophy-outline',
      bodyStats: 'body-outline',
      profile: 'person-outline',
      complete: 'checkmark-circle-outline',
    };
    return icons[phase] ?? 'ellipsis-horizontal';
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={handleClose} />
        <View
          style={[
            styles.content,
            { backgroundColor: colors.surface, paddingBottom: insets.bottom + 20 },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.textSecondary }]} />

          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.headerIcon, { backgroundColor: colors.surfaceLight }]}>
              <Ionicons
                name={importState === 'success' ? 'checkmark-circle' : 'cloud-download-outline'}
                size={28}
                color={importState === 'success' ? colors.success : colors.primary}
              />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>
              {importState === 'idle' && 'Import Workout Data'}
              {importState === 'importing' && 'Importing...'}
              {importState === 'success' && 'Import Complete'}
              {importState === 'error' && 'Import Failed'}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {importState === 'idle' &&
                'Import your complete workout history from your previous fitness app. This includes programs, sessions, exercise logs, and personal records.'}
              {importState === 'importing' && (progress?.message ?? 'Processing data...')}
              {importState === 'success' && 'Your workout history has been successfully imported.'}
              {importState === 'error' && errorMessage}
            </Text>
          </View>

          {/* Progress Section */}
          {importState === 'importing' && (
            <View style={styles.progressSection}>
              <View style={[styles.progressBar, { backgroundColor: colors.background }]}>
                <Animated.View
                  style={[
                    styles.progressFill,
                    { backgroundColor: colors.primary, width: progressWidth },
                  ]}
                />
              </View>
              {progress && (
                <View style={styles.phaseInfo}>
                  <Ionicons
                    name={renderPhaseIcon(progress.phase)}
                    size={18}
                    color={colors.primary}
                  />
                  <Text style={[styles.phaseText, { color: colors.textSecondary }]}>
                    {progress.message}
                  </Text>
                </View>
              )}
              <ActivityIndicator
                size="small"
                color={colors.primary}
                style={styles.spinner}
              />
            </View>
          )}

          {/* Data Preview (idle state) */}
          {importState === 'idle' && (
            <View style={styles.previewSection}>
              <Text style={[styles.previewTitle, { color: colors.text }]}>
                Data to import:
              </Text>
              <View style={styles.previewGrid}>
                <PreviewItem
                  icon="calendar-outline"
                  label="Workout Sessions"
                  value="242"
                  colors={colors}
                />
                <PreviewItem
                  icon="barbell-outline"
                  label="Exercise Logs"
                  value="2,600+"
                  colors={colors}
                />
                <PreviewItem
                  icon="document-text-outline"
                  label="Programs"
                  value="5"
                  colors={colors}
                />
                <PreviewItem
                  icon="trophy-outline"
                  label="Personal Records"
                  value="54"
                  colors={colors}
                />
                <PreviewItem
                  icon="body-outline"
                  label="Body Measurements"
                  value="5"
                  colors={colors}
                />
                <PreviewItem
                  icon="fitness-outline"
                  label="Custom Exercises"
                  value="60+"
                  colors={colors}
                />
              </View>
              <View style={[styles.warningBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
                <Text style={[styles.warningText, { color: colors.textSecondary }]}>
                  This will add imported data alongside existing data. It will not overwrite current workouts.
                </Text>
              </View>
            </View>
          )}

          {/* Results (success state) */}
          {importState === 'success' && result && (
            <View style={styles.resultSection}>
              <View style={styles.resultGrid}>
                <ResultItem
                  icon="fitness-outline"
                  label="Exercises"
                  value={result.exercisesImported}
                  colors={colors}
                />
                <ResultItem
                  icon="document-text-outline"
                  label="Programs"
                  value={result.programsImported}
                  colors={colors}
                />
                <ResultItem
                  icon="calendar-outline"
                  label="Sessions"
                  value={result.sessionsImported}
                  colors={colors}
                />
                <ResultItem
                  icon="barbell-outline"
                  label="Exercise Logs"
                  value={result.logsImported}
                  colors={colors}
                />
                <ResultItem
                  icon="trophy-outline"
                  label="Records"
                  value={result.recordsImported}
                  colors={colors}
                />
                <ResultItem
                  icon="body-outline"
                  label="Body Stats"
                  value={result.bodyStatsImported}
                  colors={colors}
                />
              </View>
              {result.errors.length > 0 && (
                <View style={[styles.warningBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <Ionicons name="warning-outline" size={18} color={colors.accent} />
                  <Text style={[styles.warningText, { color: colors.textSecondary }]}>
                    {result.errors.length} items had issues and were skipped.
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Actions */}
          <View style={styles.actions}>
            {importState === 'idle' && (
              <>
                <Pressable
                  style={[styles.cancelButton, { backgroundColor: colors.background, borderColor: colors.border }]}
                  onPress={handleClose}
                >
                  <Text style={[styles.cancelText, { color: colors.text }]}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.importButton, { backgroundColor: colors.primary }]}
                  onPress={handleImport}
                >
                  <Ionicons name="cloud-download-outline" size={18} color={colors.background} />
                  <Text style={[styles.importText, { color: colors.background }]}>
                    Start Import
                  </Text>
                </Pressable>
              </>
            )}
            {importState === 'success' && (
              <Pressable
                style={[styles.doneButton, { backgroundColor: colors.primary }]}
                onPress={handleClose}
              >
                <Text style={[styles.importText, { color: colors.background }]}>Done</Text>
              </Pressable>
            )}
            {importState === 'error' && (
              <>
                <Pressable
                  style={[styles.cancelButton, { backgroundColor: colors.background, borderColor: colors.border }]}
                  onPress={handleClose}
                >
                  <Text style={[styles.cancelText, { color: colors.text }]}>Close</Text>
                </Pressable>
                <Pressable
                  style={[styles.importButton, { backgroundColor: colors.primary }]}
                  onPress={handleImport}
                >
                  <Ionicons name="refresh-outline" size={18} color={colors.background} />
                  <Text style={[styles.importText, { color: colors.background }]}>Retry</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

interface PreviewItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  colors: ThemeColors;
}

function PreviewItem({ icon, label, value, colors }: PreviewItemProps) {
  return (
    <View style={[previewStyles.item, { backgroundColor: colors.background, borderColor: colors.border }]}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={[previewStyles.value, { color: colors.text }]}>{value}</Text>
      <Text style={[previewStyles.label, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

interface ResultItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: number;
  colors: ThemeColors;
}

function ResultItem({ icon, label, value, colors }: ResultItemProps) {
  return (
    <View style={[previewStyles.item, { backgroundColor: colors.background, borderColor: colors.border }]}>
      <Ionicons name={icon} size={20} color={colors.success} />
      <Text style={[previewStyles.value, { color: colors.text, fontVariant: ['tabular-nums'] }]}>
        {value.toLocaleString()}
      </Text>
      <Text style={[previewStyles.label, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const previewStyles = StyleSheet.create({
  item: {
    width: '30%',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
    borderCurve: 'continuous',
  },
  value: {
    fontFamily: Fonts.bold,
    fontSize: 16,
  },
  label: {
    fontFamily: Fonts.regular,
    fontSize: 11,
    textAlign: 'center',
  },
});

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
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    maxHeight: '85%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  progressSection: {
    marginBottom: 24,
    gap: 12,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  phaseInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center',
  },
  phaseText: {
    fontFamily: Fonts.medium,
    fontSize: 13,
  },
  spinner: {
    marginTop: 4,
  },
  previewSection: {
    marginBottom: 24,
  },
  previewTitle: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
    marginBottom: 12,
  },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 16,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  warningText: {
    fontFamily: Fonts.regular,
    fontSize: 12,
    flex: 1,
    lineHeight: 17,
  },
  resultSection: {
    marginBottom: 24,
  },
  resultGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderCurve: 'continuous',
  },
  cancelText: {
    fontFamily: Fonts.semiBold,
    fontSize: 15,
  },
  importButton: {
    flex: 1.5,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    borderCurve: 'continuous',
  },
  importText: {
    fontFamily: Fonts.bold,
    fontSize: 15,
  },
  doneButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    borderCurve: 'continuous',
  },
});
