import React, { useState } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity,
  ScrollView, KeyboardAvoidingView, Platform, Image
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/lib/supabase';
import { isValidUsername, colors, typography, spacing, radius } from '@hivepop/shared';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function ProfileSetupScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [university, setUniversity] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function pickPhoto() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setPhotoUri(result.assets[0].uri);
    }
  }

  function validate() {
    const e: Record<string, string> = {};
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
      const ext = photoUri.split('.').pop();
      const path = `${user.id}/avatar.${ext}`;
      const blob = await (await fetch(photoUri)).blob();
      await supabase.storage.from('avatars').upload(path, blob, { upsert: true });
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      photoUrl = data.publicUrl;
    }

    const { error } = await supabase.from('profiles').update({
      name: name.trim(),
      username: username.trim().toLowerCase(),
      university: university.trim() || null,
      photo_url: photoUrl,
      terms_accepted_at: new Date().toISOString(),
    }).eq('id', user.id);

    setLoading(false);

    if (error?.code === '23505') {
      setErrors({ username: 'Username already taken.' });
      return;
    }

    router.push('/(auth)/profile-details');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.replace('/(auth)/dob')} style={styles.back}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.step}>Step 1 of 5</Text>
          <Text style={styles.heading}>Set up your profile</Text>

          {/* Avatar picker */}
          <TouchableOpacity onPress={pickPhoto} style={styles.avatarContainer}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarPlaceholderText}>Add photo</Text>
              </View>
            )}
          </TouchableOpacity>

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
            <Input
              label="University (optional)"
              placeholder="e.g. UNSW, USyd"
              autoCapitalize="words"
              value={university}
              onChangeText={setUniversity}
            />

            <Button
              label="Continue"
              onPress={save}
              loading={loading}
              disabled={!name || !username}
              fullWidth
              size="lg"
              style={styles.cta}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  scroll: { padding: spacing[6], gap: spacing[4] },
  back: { paddingBottom: spacing[2] },
  backText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.base,
    color: colors.primary,
  },
  step: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.sm,
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  heading: {
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.size['3xl'],
    color: colors.textPrimary,
  },
  avatarContainer: { alignSelf: 'center', marginVertical: spacing[4] },
  avatar: { width: 96, height: 96, borderRadius: radius.full },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPlaceholderText: {
    fontFamily: typography.fontFamily.semiBold,
    fontSize: typography.size.xs,
    color: colors.primary,
    textAlign: 'center',
  },
  form: { gap: spacing[4] },
  cta: { marginTop: spacing[2] },
});
