import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { colors } from '@hivepop/shared';

export function OnboardingProgress({ step, total = 8 }: { step: number; total?: number }) {
  const anim = useRef(new Animated.Value((step - 1) / total)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: step / total,
      useNativeDriver: false,
      tension: 80,
      friction: 10,
    }).start();
  }, [step]);

  return (
    <View style={styles.track}>
      <Animated.View
        style={[
          styles.fill,
          {
            width: anim.interpolate({
              inputRange: [0, 1],
              outputRange: ['0%', '100%'],
            }),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 4,
    backgroundColor: '#EEEEF5',
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
});
