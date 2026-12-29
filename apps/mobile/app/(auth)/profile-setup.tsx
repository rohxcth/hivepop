import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  ScrollView, KeyboardAvoidingView, Platform, Image, Animated, Pressable,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/lib/supabase';
import { isValidUsername, colors, typography, spacing, radius } from '@hivepop/shared';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { OnboardingProgress } from '@/components/ui/OnboardingProgress';

export default function ProfileSetupScreen() {
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isEdit = mode === 'edit';
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Entrance animation
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;

  // Avatar pulse — draws attention when no photo
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 100, friction: 14, useNativeDriver: true }),
    ]).start();

    if (isEdit) {
      supabase.auth.getUser().then(({ data }) => {
        if (!data.user) return;
        supabase.from('profiles').select('name, username, photo_url').eq('id', data.user.id).single()
          .then(({ data: p }) => {
            if (!p) return;
            if (p.name) setName(p.name);
            if (p.username) setUsername(p.username);
            if (p.photo_url) setPhotoUri(p.photo_url);
          });
      });
    }
  }, []);

  useEffect(() => {
    if (!photoUri) {
      pulseLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.07, duration: 750, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 0.96, duration: 750, useNativeDriver: true }),
        ])
      );
      pulseLoop.current.start();
    } else {
      pulseLoop.current?.stop();
      Animated.spring(pulseAnim, { toValue: 1, useNativeDriver: true, tension: 200 }).start();
    }
    return () => pulseLoop.current?.stop();
  }, [photoUri]);

  async function pickPhoto() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) setPhotoUri(result.assets[0].uri);
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!photoUri && !isEdit) e.photo = 'Add a photo so your team knows who you are.';
    if (!name.trim()) e.name = 'Name is required.';
    if (!isValidUsername(username)) e.username = 'Username must be 3–20 chars, lowercase letters, numbers or underscores.';
    return e;
  }

  async function save() {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }

    setLoading(true);
    const user = (await supabase.auth.getUser()).data.user!;

    let photoUrl: string | null = null;
    if (photoUri) {
      const rawExt = (photoUri.split('.').pop() ?? 'jpg').toLowerCase();
      const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
      const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
      const path = `${user.id}/avatar.${ext}`;
      const blob = await (await fetch(photoUri)).blob();
      await supabase.storage.from('avatars').upload(path, blob, { upsert: true, contentType });
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      photoUrl = data.publicUrl;
    }

    const { error } = await supabase.from('profiles').update({
      name: name.trim(),
      username: username.trim().toLowerCase(),
      photo_url: photoUrl,
    }).eq('id', user.id);

    setLoading(false);

    if (error?.code === '23505') {
      setErrors({ username: 'Username already taken.' });
      return;
    }

    if (isEdit) {
      router.back();
    } else {
      router.push('/(auth)/occupation');
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.progressContainer}>
        <OnboardingProgress step={1} />
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
            <Text style={styles.heading}>Set up your profile</Text>
            <Text style={styles.sub}>This is what your team will see on Hive night.</Text>

            {/* Avatar picker */}
            <Pressable onPress={pickPhoto}>
              {({ pressed }) => (
                <Animated.View
                  style={[
                    styles.avatarWrapper,
                    { transform: [{ scale: photoUri ? (pressed ? 0.95 : 1) : pulseAnim }] },
                  ]}
                >
                  {photoUri ? (
                    <Image source={{ uri: photoUri }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatarPlaceholder, errors.photo && styles.avatarPlaceholderError]}>
                      <Text style={styles.avatarIcon}>📷</Text>
                      <Text style={styles.avatarPlaceholderText}>Add photo</Text>
                      <Text style={styles.avatarRequired}>Required</Text>
                    </View>
                  )}
                  {photoUri && (
                    <View style={styles.editBadge}>
                      <Text style={styles.editBadgeText}>Edit</Text>
                    </View>
                  )}
                </Animated.View>
              )}
            </Pressable>
            {errors.photo && <Text style={styles.photoError}>{errors.photo}</Text>}

            <View style={styles.form}>
              <Input
                label="Name"
                placeholder="Your full name"
                textContentType="name"
                autoCapitalize="words"
                value={name}
                onChangeText={setName}
                error={errors.name}
              />
              <Input
                label="Username"
                placeholder="e.g. alex_sydney"
                value={username}
                onChangeText={(t) => setUsername(t.toLowerCase())}
                error={errors.username}
                hint="Letters, numbers and underscores only."
              />

              <Button
                label={isEdit ? 'Save' : 'Continue'}
                onPress={save}
                loading={loading}
                disabled={!name || !username || (!photoUri && !isEdit)}
                fullWidth
                size="lg"
                style={styles.cta}
              />
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  progressContainer: { paddingHorizontal: spacing[6], paddingTop: spacing[3] },
  flex: { flex: 1 },
  scroll: { padding: spacing[6], gap: spacing[4], paddingBottom: spacing[10] },
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['3xl'],
    color: colors.textPrimary,
  },
  sub: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.base,
    color: colors.textSecondary,
    marginTop: spacing[1],
  },
  avatarWrapper: {
    alignSelf: 'center',
    marginVertical: spacing[5],
    position: 'relative',
  },
  avatar: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: 3,
    borderColor: colors.primary,
  },
  avatarPlaceholder: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: colors.primaryLight,
    borderWidth: 2.5,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  avatarPlaceholderError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  avatarIcon: { fontSize: 28 },
  avatarPlaceholderText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.sm,
    color: colors.primary,
  },
  avatarRequired: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.xs,
    color: colors.textDisabled,
  },
  editBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.white,
  },
  editBadgeText: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size.xs,
    color: colors.white,
  },
  photoError: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.size.sm,
    color: '#EF4444',
    textAlign: 'center',
    marginTop: -spacing[3],
  },
  form: { gap: spacing[4] },
  cta: { marginTop: spacing[2] },
});
