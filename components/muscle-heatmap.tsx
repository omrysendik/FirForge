import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Rect, Ellipse } from 'react-native-svg';


interface MuscleHeatmapProps {
  muscleData: Record<string, number>;
}

function interpolateColor(intensity: number): string {
  // From gray (#444444) at 0 to electric lime (#E8FF47) at 1
  const clampedIntensity = Math.max(0, Math.min(1, intensity));
  const r = Math.round(0x44 + (0xe8 - 0x44) * clampedIntensity);
  const g = Math.round(0x44 + (0xff - 0x44) * clampedIntensity);
  const b = Math.round(0x44 + (0x47 - 0x44) * clampedIntensity);
  return `rgb(${r}, ${g}, ${b})`;
}

function getColor(muscleData: Record<string, number>, muscle: string): string {
  const intensity = muscleData[muscle] ?? 0;
  return interpolateColor(intensity);
}

export default function MuscleHeatmap({ muscleData }: MuscleHeatmapProps) {
  const colors = useMemo(() => ({
    chest: getColor(muscleData, 'chest'),
    leftShoulder: getColor(muscleData, 'shoulders'),
    rightShoulder: getColor(muscleData, 'shoulders'),
    leftBicep: getColor(muscleData, 'biceps'),
    rightBicep: getColor(muscleData, 'biceps'),
    leftForearm: getColor(muscleData, 'forearms'),
    rightForearm: getColor(muscleData, 'forearms'),
    abs: getColor(muscleData, 'abs'),
    leftQuad: getColor(muscleData, 'quads'),
    rightQuad: getColor(muscleData, 'quads'),
    leftCalf: getColor(muscleData, 'calves'),
    rightCalf: getColor(muscleData, 'calves'),
  }), [muscleData]);

  return (
    <View style={styles.container}>
      <Svg width={160} height={200} viewBox="0 0 160 200">
        {/* Head */}
        <Ellipse cx="80" cy="18" rx="10" ry="12" fill="#555555" />

        {/* Neck */}
        <Rect x="76" y="29" width="8" height="8" fill="#555555" />

        {/* Left Shoulder */}
        <Path
          d="M 56 37 Q 48 37 44 44 L 48 52 L 62 48 L 62 37 Z"
          fill={colors.leftShoulder}
        />

        {/* Right Shoulder */}
        <Path
          d="M 104 37 Q 112 37 116 44 L 112 52 L 98 48 L 98 37 Z"
          fill={colors.rightShoulder}
        />

        {/* Chest */}
        <Path
          d="M 62 37 L 62 60 L 80 64 L 98 60 L 98 37 Z"
          fill={colors.chest}
        />

        {/* Abs */}
        <Path
          d="M 66 64 L 66 100 L 80 104 L 94 100 L 94 64 L 80 68 Z"
          fill={colors.abs}
        />

        {/* Left Bicep */}
        <Path
          d="M 44 44 L 40 52 L 38 72 L 46 74 L 52 72 L 48 52 L 56 48 Z"
          fill={colors.leftBicep}
        />

        {/* Right Bicep */}
        <Path
          d="M 116 44 L 120 52 L 122 72 L 114 74 L 108 72 L 112 52 L 104 48 Z"
          fill={colors.rightBicep}
        />

        {/* Left Forearm */}
        <Path
          d="M 38 74 L 34 96 L 32 104 L 38 106 L 44 104 L 46 76 Z"
          fill={colors.leftForearm}
        />

        {/* Right Forearm */}
        <Path
          d="M 122 74 L 126 96 L 128 104 L 122 106 L 116 104 L 114 76 Z"
          fill={colors.rightForearm}
        />

        {/* Left Quad */}
        <Path
          d="M 66 102 L 62 140 L 64 150 L 72 150 L 78 140 L 80 106 Z"
          fill={colors.leftQuad}
        />

        {/* Right Quad */}
        <Path
          d="M 94 102 L 98 140 L 96 150 L 88 150 L 82 140 L 80 106 Z"
          fill={colors.rightQuad}
        />

        {/* Left Calf */}
        <Path
          d="M 62 152 L 60 174 L 62 192 L 70 192 L 72 174 L 72 152 Z"
          fill={colors.leftCalf}
        />

        {/* Right Calf */}
        <Path
          d="M 98 152 L 100 174 L 98 192 L 90 192 L 88 174 L 88 152 Z"
          fill={colors.rightCalf}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 160,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
