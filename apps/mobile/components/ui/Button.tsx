import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { colors, typography, radius, spacing, minTapTarget } from '@hivepop/shared';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const scale = useRef(new Animated.Value(1)).current;

  function handlePressIn() {
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
      tension: 300,
      friction: 10,
    }).start();
  }

  function handlePressOut() {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      tension: 200,
      friction: 8,
    }).start();
  }

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isDisabled}
      style={fullWidth ? { width: '100%' } : undefined}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {({ hovered }: any) => (
        <Animated.View
          style={[
            styles.base,
            styles[variant],
            styles[`size_${size}` as keyof typeof styles],
            fullWidth && styles.fullWidth,
            isDisabled && styles.disabled,
            hovered && !isDisabled && styles[`${variant}_hover` as keyof typeof styles],
            { transform: [{ scale }] },
            style,
          ]}
        >
          {loading ? (
            <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? colors.white : colors.primary} />
          ) : (
            <Text style={[
              styles.label,
              styles[`label_${variant}` as keyof typeof styles],
              styles[`labelSize_${size}` as keyof typeof styles],
            ]}>
              {label}
            </Text>
          )}
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: minTapTarget,
    borderRadius: radius.full,
  } as ViewStyle,
  fullWidth: { width: '100%' } as ViewStyle,
  disabled: { opacity: 0.45 } as ViewStyle,

  // Variants
  primary: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  } as ViewStyle,
  primary_hover: { backgroundColor: colors.primaryMid } as ViewStyle,

  secondary: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.primary,
  } as ViewStyle,
  secondary_hover: { backgroundColor: colors.primaryLight } as ViewStyle,

  ghost: { backgroundColor: 'transparent' } as ViewStyle,
  ghost_hover: { backgroundColor: colors.overlayLight } as ViewStyle,

  danger: {
    backgroundColor: colors.error,
    shadowColor: colors.error,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  } as ViewStyle,
  danger_hover: { opacity: 0.9 } as ViewStyle,

  // Sizes
  size_sm: { paddingHorizontal: spacing[4], paddingVertical: spacing[2] } as ViewStyle,
  size_md: { paddingHorizontal: spacing[6], paddingVertical: spacing[3] } as ViewStyle,
  size_lg: { paddingHorizontal: spacing[8], paddingVertical: spacing[4] } as ViewStyle,

  // Labels
  label: { fontFamily: typography.fontFamily.bold } as TextStyle,
  label_primary: { color: colors.white } as TextStyle,
  label_secondary: { color: colors.primary } as TextStyle,
  label_ghost: { color: colors.primary } as TextStyle,
  label_danger: { color: colors.white } as TextStyle,

  labelSize_sm: { fontSize: typography.size.sm } as TextStyle,
  labelSize_md: { fontSize: typography.size.md } as TextStyle,
  labelSize_lg: { fontSize: typography.size.lg } as TextStyle,
});
