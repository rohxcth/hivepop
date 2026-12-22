import { Tabs } from 'expo-router';
import { View, Text, Image, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '@hivepop/shared';

const logo = require('@/assets/logo.png');

function TabIcon({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) {
  return (
    <View style={[styles.tab, focused && styles.tabFocused]}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={[styles.label, focused && styles.labelFocused]}>{label}</Text>
    </View>
  );
}

function HiveTabIcon({ focused }: { focused: boolean }) {
  return (
    <View style={[styles.tab, focused && styles.tabFocused]}>
      <Image source={logo} style={styles.hiveLogo} resizeMode="cover" />
      <Text style={[styles.label, focused && styles.labelFocused]}>Hive</Text>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" label="Home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="hive"
        options={{
          tabBarIcon: ({ focused }) => <HiveTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="friends"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon emoji="👥" label="Friends" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon emoji="👤" label="Profile" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    height: 80,
    paddingBottom: spacing[3],
    paddingTop: spacing[2],
  },
  tab: {
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: spacing[3],
  },
  tabFocused: {
    backgroundColor: colors.primaryLight,
  },
  hiveLogo: { width: 24, height: 24, borderRadius: 6 },
  emoji: { fontSize: 20 },
  label: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 10,
    color: colors.textSecondary,
  },
  labelFocused: {
    fontFamily: typography.fontFamily.semiBold,
    color: colors.primary,
  },
});
