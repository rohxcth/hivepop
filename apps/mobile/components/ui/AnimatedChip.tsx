import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing, radius } from '@hivepop/shared';

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  selectedColor?: string;
  selectedBg?: string;
}

export function AnimatedChip({
  label,
  selected,
  onPress,
  disabled = false,
  size = 'md',
  selectedColor = colors.primary,
  selectedBg = colors.primaryLight,
}: Props) {
  // scale uses native driver — transform only
  const scale = useRef(new Animated.Value(1)).current;
  // color fill uses JS driver — backgroundColor / borderColor
  const fill = useRef(new Animated.Value(selected ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(fill, {
      toValue: selected ? 1 : 0,
      useNativeDriver: false,
      tension: 200,
      friction: 14,
    }).start();
  }, [selected]);

  function handlePress() {
    Animated.sequence([
      Animated.spring(scale, { toValue: 0.86, useNativeDriver: true, tension: 400, friction: 10 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 200, friction: 8 }),
    ]).start();
    onPress();
  }

  const bg = fill.interpolate({ inputRange: [0, 1], outputRange: [colors.white, selectedBg] });
  const border = fill.interpolate({ inputRange: [0, 1], outputRange: [colors.border, selectedColor] });

  const pH = size === 'sm' ? spacing[3] : size === 'lg' ? spacing[5] : spacing[4];
  const pV = size === 'sm' ? spacing[1] : size === 'lg' ? spacing[3] : spacing[2];
  const fSize = size === 'sm' ? typography.size.sm : typography.size.base;

  return (
    <Pressable onPress={disabled ? undefined : handlePress} disabled={disabled}>
      {({ hovered }: { hovered?: boolean }) => (
        // Outer: scale transform (native driver)
        <Animated.View style={{ transform: [{ scale }] }}>
          {/* Inner: color animation (JS driver) */}
          <Animated.View
            style={[
              styles.chip,
              {
                paddingHorizontal: pH,
                paddingVertical: pV,
                backgroundColor: bg,
                borderColor: border,
              },
              selected && {
                shadowColor: selectedColor,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.28,
                shadowRadius: 8,
                elevation: 4,
              },
              hovered && !selected && styles.hoveredShadow,
              disabled && styles.disabled,
            ]}
          >
            <Text
              style={[
                styles.text,
                { fontSize: fSize },
                selected ? { color: selectedColor, fontFamily: typography.fontFamily.bold } : styles.textDefault,
              ]}
            >
              {label}
            </Text>
          </Animated.View>
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: radius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hoveredShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  disabled: { opacity: 0.4 },
  text: {
    fontFamily: typography.fontFamily.semiBold,
  },
  textDefault: { color: colors.textPrimary },
});
