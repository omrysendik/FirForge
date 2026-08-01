import React, { useEffect, useCallback } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
  runOnJS,
  cancelAnimation,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface RestTimerProps {
  duration: number;
  isActive: boolean;
  onComplete: () => void;
  onDismiss: () => void;
}

const SIZE = 180;
const STROKE_WIDTH = 8;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function RestTimer({
  duration,
  isActive,
  onComplete,
  onDismiss,
}: RestTimerProps) {
  const progress = useSharedValue(1);
  const timeRemaining = useSharedValue(duration);

  const handleComplete = useCallback(() => {
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    if (isActive) {
      progress.value = 1;
      timeRemaining.value = duration;
      progress.value = withTiming(0, {
        duration: duration * 1000,
        easing: Easing.linear,
      }, (finished) => {
        if (finished) {
          runOnJS(handleComplete)();
        }
      });
    } else {
      cancelAnimation(progress);
    }
  }, [isActive, duration, progress, timeRemaining, handleComplete]);

  useEffect(() => {
    if (isActive) {
      const interval = setInterval(() => {
        timeRemaining.value = Math.max(0, timeRemaining.value - 1);
      }, 1000);
      return () => clearInterval(interval);
    }
    return undefined;
  }, [isActive, timeRemaining]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - progress.value),
  }));

  return (
    <View style={styles.container}>
      <View style={styles.timerContainer}>
        <Svg width={SIZE} height={SIZE}>
          {/* Background circle */}
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={Colors.border}
            strokeWidth={STROKE_WIDTH}
            fill="transparent"
          />
          {/* Animated progress circle */}
          <AnimatedCircle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={Colors.primary}
            strokeWidth={STROKE_WIDTH}
            fill="transparent"
            strokeDasharray={CIRCUMFERENCE}
            animatedProps={animatedProps}
            strokeLinecap="round"
            rotation="-90"
            origin={`${SIZE / 2}, ${SIZE / 2}`}
          />
        </Svg>
        <View style={styles.timeTextContainer}>
          <TimerDisplay duration={duration} isActive={isActive} />
        </View>
      </View>

      <View style={styles.controls}>
        <Pressable
          onPress={onDismiss}
          style={({ pressed }) => [
            styles.button,
            styles.dismissButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Ionicons name="close" size={20} color={Colors.text} />
          <Text style={styles.buttonText}>Dismiss</Text>
        </Pressable>
      </View>
    </View>
  );
}

interface TimerDisplayProps {
  duration: number;
  isActive: boolean;
}

function TimerDisplay({ duration, isActive }: TimerDisplayProps) {
  const [remaining, setRemaining] = React.useState(duration);

  useEffect(() => {
    if (isActive) {
      setRemaining(duration);
      const interval = setInterval(() => {
        setRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
    setRemaining(duration);
    return undefined;
  }, [isActive, duration]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const display = `${mins}:${secs.toString().padStart(2, '0')}`;

  return <Text style={styles.timeText}>{display}</Text>;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 24,
    gap: 24,
  },
  timerContainer: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeTextContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    fontSize: 42,
    fontWeight: '700',
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
  controls: {
    flexDirection: 'row',
    gap: 16,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  dismissButton: {
    backgroundColor: Colors.surfaceLight,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
});
