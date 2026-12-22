import React from 'react';
import {
  TouchableOpacity,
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

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      style={[
        styles.base,
        styles[variant],
        styles[`size_${size}`],
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.white : colors.primary} />
      ) : (
        <Text style={[styles.label, styles[`label_${variant}`], styles[`labelSize_${size}`]]}>
          {label}
        </Text>
      )}
    </TouchableOpacity>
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
  primary: { backgroundColor: colors.primary } as ViewStyle,
  secondary: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.primary,
  } as ViewStyle,
  ghost: { backgroundColor: 'transparent' } as ViewStyle,
  danger: { backgroundColor: colors.error } as ViewStyle,

  // Sizes
  size_sm: { paddingHorizontal: spacing[4], paddingVertical: spacing[2] } as ViewStyle,
  size_md: { paddingHorizontal: spacing[6], paddingVertical: spacing[3] } as ViewStyle,
  size_lg: { paddingHorizontal: spacing[8], paddingVertical: spacing[4] } as ViewStyle,

  // Labels
  label: {
    fontFamily: typography.fontFamily.bold,
  } as TextStyle,
  label_primary: { color: colors.white } as TextStyle,
  label_secondary: { color: colors.primary } as TextStyle,
  label_ghost: { color: colors.primary } as TextStyle,
  label_danger: { color: colors.white } as TextStyle,

  labelSize_sm: { fontSize: typography.size.sm } as TextStyle,
  labelSize_md: { fontSize: typography.size.md } as TextStyle,
  labelSize_lg: { fontSize: typography.size.lg } as TextStyle,
});
