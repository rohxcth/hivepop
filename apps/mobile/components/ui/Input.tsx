import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TextInput,
  Text,
  Animated,
  StyleSheet,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import { colors, typography, radius, spacing } from '@hivepop/shared';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  rightElement?: React.ReactNode;
  containerStyle?: ViewStyle;
}

export function Input({
  label,
  error,
  hint,
  rightElement,
  containerStyle,
  ...rest
}: InputProps) {
  const [focused, setFocused] = useState(false);

  // Animated border glow (JS driver for color)
  const focusAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(focusAnim, {
      toValue: error ? -1 : focused ? 1 : 0,
      useNativeDriver: false,
      tension: 200,
      friction: 16,
    }).start();
  }, [focused, error]);

  const borderColor = focusAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [colors.error, colors.border, colors.primary],
  });

  const backgroundColor = focusAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [colors.errorLight, colors.surface, colors.primaryLight],
  });

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <Animated.View style={[styles.inputRow, { borderColor, backgroundColor }]}>
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.textDisabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
          autoCorrect={false}
          {...rest}
        />
        {rightElement && <View style={styles.right}>{rightElement}</View>}
      </Animated.View>
      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hintText}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing[2] },
  label: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.textPrimary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: radius.md,
    minHeight: 54,
    paddingHorizontal: spacing[4],
  },
  input: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textPrimary,
    paddingVertical: spacing[3],
  },
  right: { marginLeft: spacing[2] },
  errorText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.error,
  },
  hintText: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textSecondary,
  },
});
