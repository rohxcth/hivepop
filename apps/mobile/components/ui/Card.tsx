import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, shadows, spacing } from '@hivepop/shared';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'outlined';
}

export function Card({ children, style, variant = 'default' }: CardProps) {
  return (
    <View style={[styles.base, styles[variant], style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
  } as ViewStyle,
  default: {
    backgroundColor: colors.surface,
  } as ViewStyle,
  elevated: {
    backgroundColor: colors.white,
    ...shadows.md,
  } as ViewStyle,
  outlined: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
  } as ViewStyle,
});
