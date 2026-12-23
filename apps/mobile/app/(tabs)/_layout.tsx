import { Tabs } from 'expo-router';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing } from '@hivepop/shared';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

function TabIcon({ name, nameActive, label, focused }: {
  name: IoniconName;
  nameActive: IoniconName;
  label: string;
  focused: boolean;
}) {
  return (
    <View style={styles.tab}>
      <Ionicons
        name={focused ? nameActive : name}
        size={22}
        color={focused ? colors.primary : colors.textDisabled}
      />
      <Text style={[styles.label, focused && styles.labelFocused]}>{label}</Text>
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
          tabBarIcon: ({ focused }) => (
            <TabIcon name="home-outline" nameActive="home" label="Home" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="hive"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon name="flash-outline" nameActive="flash" label="Hive" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="friends"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon name="people-outline" nameActive="people" label="Friends" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon name="person-outline" nameActive="person" label="Profile" focused={focused} />
          ),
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
    height: Platform.OS === 'ios' ? 84 : 70,
    paddingBottom: Platform.OS === 'ios' ? spacing[5] : spacing[2],
    paddingTop: spacing[2],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 8,
  },
  tab: { alignItems: 'center', gap: 3 },
  label: {
    fontFamily: typography.fontFamily.regular,
    fontSize: 10,
    color: colors.textDisabled,
  },
  labelFocused: {
    fontFamily: typography.fontFamily.semiBold,
    color: colors.primary,
  },
});
