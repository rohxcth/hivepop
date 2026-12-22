import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  TouchableOpacity, Image, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { colors, typography, spacing, radius } from '@hivepop/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

type SubmitState = 'idle' | 'uploading' | 'reviewing' | 'passed' | 'failed';

export default function ChallengeScreen() {
  const router = useRouter();
  const { team_id, hive_id, tc_id: paramTcId, photo_uri, media_type } = useLocalSearchParams<{
    team_id: string;
    hive_id: string;
    tc_id?: string;
    photo_uri?: string;
    media_type?: string;
  }>();

  const [challenge, setChallenge] = useState<any>(null);
  const [tcId, setTcId] = useState<string | null>(paramTcId ?? null);
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [aiReason, setAiReason] = useState('');
  const [points, setPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [elapsedMins, setElapsedMins] = useState(0);

  useEffect(() => { load(); }, [team_id]);

  // If we returned from camera with a photo, go straight to submit
  useEffect(() => {
    if (photo_uri && tcId) submit();
  }, [photo_uri]);

  async function load() {
    // Find active challenge for this team
    const { data } = await supabase
      .from('team_challenges')
      .select('*, challenges(*)')
      .eq('team_id', team_id)
      .in('status', ['active', 'submitted', 'failed'])
      .order('unlocked_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data) {
      setChallenge(data.challenges);
      setTcId(data.id);
      if (data.unlocked_at) {
        const mins = Math.floor((Date.now() - new Date(data.unlocked_at).getTime()) / 60000);
        setElapsedMins(mins);
      }
      if (data.status === 'submitted') setSubmitState('reviewing');
    }
    setLoading(false);
  }

  const submit = useCallback(async () => {
    if (!photo_uri || !tcId) return;
    setSubmitState('uploading');

    try {
      const user = (await supabase.auth.getUser()).data.user!;

      // Upload photo to Supabase storage
      const ext = media_type === 'video' ? 'mp4' : 'jpg';
      const path = `submissions/${team_id}/${tcId}/${Date.now()}.${ext}`;
      const blob = await (await fetch(photo_uri)).blob();
      const { error: uploadErr } = await supabase.storage
        .from('challenge-submissions')
        .upload(path, blob, { contentType: media_type === 'video' ? 'video/mp4' : 'image/jpeg' });

      if (uploadErr) throw uploadErr;

      setSubmitState('reviewing');

      // Call submit-challenge edge function
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/submit-challenge`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session!.access_token}`,
          },
          body: JSON.stringify({ tc_id: tcId, photo_path: path, team_id }),
        }
      );

      const result = await res.json();

      if (result.decision === 'pass') {
        setPoints(result.total_points ?? 0);
        setSubmitState('passed');
      } else if (result.decision === 'fail') {
        setAiReason(result.reason ?? '');
        setSubmitState('failed');
      } else {
        // unsure — under admin review
        setSubmitState('reviewing');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Submission failed', 'Could not submit your photo. Please try again.');
      setSubmitState('idle');
    }
  }, [photo_uri, tcId, team_id, media_type]);

  function openCamera(type: 'photo' | 'video') {
    router.push({
      pathname: '/camera',
      params: { type, tc_id: tcId ?? '', team_id, hive_id },
    });
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Nav */}
      <View style={styles.nav}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push({ pathname: '/safety-help', params: { team_id } })}
          style={styles.safetyBtn}
        >
          <Text style={styles.safetyBtnText}>Help</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>

        {/* No active challenge */}
        {!challenge && (
          <View style={styles.waitingContainer}>
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.waitingTitle}>Waiting for your challenge...</Text>
            <Text style={styles.waitingSub}>Hang tight — it'll appear here as soon as it's unlocked.</Text>
          </View>
        )}

        {/* Challenge card */}
        {challenge && (
          <>
            <View style={styles.metaRow}>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>{challenge.category}</Text>
              </View>
              <Text style={styles.elapsed}>{elapsedMins}m elapsed</Text>
            </View>

            <Card variant="elevated" style={styles.challengeCard}>
              <Text style={styles.challengeTitle}>{challenge.title}</Text>
              <Text style={styles.challengeInstructions}>{challenge.instructions}</Text>

              {challenge.location_name && (
                <View style={styles.locationRow}>
                  <Text style={styles.locationIcon}>📍</Text>
                  <Text style={styles.locationText}>{challenge.location_name}</Text>
                </View>
              )}

              <View style={styles.pointsRow}>
                <Text style={styles.pointsLabel}>Base points</Text>
                <Text style={styles.pointsValue}>{challenge.base_points}</Text>
              </View>
              {challenge.target_time_minutes && (
                <Text style={styles.speedHint}>
                  Complete within {challenge.target_time_minutes} min for speed bonus points
                </Text>
              )}
            </Card>

            {/* Warnings */}
            {challenge.involves_strangers && (
              <Card variant="outlined" style={styles.hintCard}>
                <Text style={styles.hintText}>This challenge involves a stranger — always be respectful and get their verbal consent before including them in a photo.</Text>
              </Card>
            )}
            {challenge.involves_spending && (
              <Card variant="outlined" style={styles.hintCard}>
                <Text style={styles.hintText}>This challenge may involve purchasing something.</Text>
              </Card>
            )}

            {/* Submission area */}
            {submitState === 'idle' && !photo_uri && (
              <View style={styles.submitArea}>
                <Button
                  label="Take a photo"
                  onPress={() => openCamera('photo')}
                  fullWidth
                  size="lg"
                />
                <Button
                  label="Record a video"
                  onPress={() => openCamera('video')}
                  variant="secondary"
                  fullWidth
                  size="lg"
                />
              </View>
            )}

            {/* Photo preview ready to submit */}
            {submitState === 'idle' && photo_uri && (
              <View style={styles.submitArea}>
                <Image source={{ uri: photo_uri }} style={styles.photoPreview} resizeMode="cover" />
                <Button
                  label="Submit for review"
                  onPress={submit}
                  fullWidth
                  size="lg"
                />
                <Button
                  label="Retake"
                  onPress={() => openCamera(media_type === 'video' ? 'video' : 'photo')}
                  variant="ghost"
                  fullWidth
                  size="lg"
                />
              </View>
            )}

            {/* Uploading */}
            {submitState === 'uploading' && (
              <Card variant="outlined" style={styles.statusCard}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.statusText}>Uploading your submission...</Text>
              </Card>
            )}

            {/* Under AI review */}
            {submitState === 'reviewing' && (
              <Card variant="outlined" style={[styles.statusCard, styles.reviewingCard]}>
                <ActivityIndicator color={colors.accent} />
                <Text style={styles.statusTitle}>Under review</Text>
                <Text style={styles.statusText}>Our AI is checking your submission. This usually takes a few seconds.</Text>
              </Card>
            )}

            {/* Passed */}
            {submitState === 'passed' && (
              <View style={styles.submitArea}>
                <Card variant="elevated" style={[styles.statusCard, styles.passedCard]}>
                  <Text style={styles.statusIcon}>✓</Text>
                  <Text style={styles.passedTitle}>Challenge complete!</Text>
                  <Text style={styles.passedPoints}>+{points} points</Text>
                </Card>
                <Button
                  label="See next challenge"
                  onPress={() => {
                    router.replace({ pathname: '/challenge', params: { team_id, hive_id } });
                  }}
                  fullWidth
                  size="lg"
                />
                <Button
                  label="View leaderboard"
                  onPress={() => router.push({ pathname: '/leaderboard', params: { hive_id, team_id } })}
                  variant="secondary"
                  fullWidth
                  size="lg"
                />
              </View>
            )}

            {/* Failed */}
            {submitState === 'failed' && (
              <View style={styles.submitArea}>
                <Card variant="outlined" style={[styles.statusCard, styles.failedCard]}>
                  <Text style={styles.statusIcon}>✕</Text>
                  <Text style={styles.failedTitle}>Not quite right</Text>
                  {aiReason ? <Text style={styles.statusText}>{aiReason}</Text> : null}
                </Card>
                <Button
                  label="Try again"
                  onPress={() => { setSubmitState('idle'); openCamera('photo'); }}
                  fullWidth
                  size="lg"
                />
              </View>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  loader: { flex: 1, marginTop: 100 },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  back: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.base, color: colors.primary },
  safetyBtn: {
    backgroundColor: colors.errorLight,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
  },
  safetyBtnText: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.sm, color: colors.error },
  scroll: { padding: spacing[5], gap: spacing[4], paddingBottom: spacing[12] },
  waitingContainer: { alignItems: 'center', paddingTop: spacing[12], gap: spacing[3] },
  waitingTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xl, color: colors.textPrimary },
  waitingSub: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.base, color: colors.textSecondary, textAlign: 'center' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  categoryBadge: { backgroundColor: colors.accentLight, paddingHorizontal: spacing[3], paddingVertical: spacing[1], borderRadius: radius.full },
  categoryText: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xs, color: colors.accent, textTransform: 'uppercase', letterSpacing: 0.5 },
  elapsed: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textDisabled },
  challengeCard: { gap: spacing[3] },
  challengeTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size['2xl'], color: colors.textPrimary },
  challengeInstructions: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.base, color: colors.textSecondary, lineHeight: 24 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  locationIcon: { fontSize: 16 },
  locationText: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.sm, color: colors.primary },
  pointsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: spacing[2], borderTopWidth: 1, borderTopColor: colors.border },
  pointsLabel: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textSecondary },
  pointsValue: { fontFamily: typography.fontFamily.bold, fontSize: typography.size['2xl'], color: colors.pop },
  speedHint: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.xs, color: colors.textDisabled },
  hintCard: { backgroundColor: colors.accentLight },
  hintText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm, color: colors.textPrimary, lineHeight: 20 },
  submitArea: { gap: spacing[3] },
  photoPreview: { width: '100%', height: 240, borderRadius: radius.lg },
  statusCard: { alignItems: 'center', gap: spacing[3], paddingVertical: spacing[6] },
  reviewingCard: { backgroundColor: colors.accentLight },
  passedCard: { backgroundColor: colors.successLight },
  failedCard: { backgroundColor: colors.errorLight },
  statusIcon: { fontSize: 40 },
  statusTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xl, color: colors.textPrimary },
  statusText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.base, color: colors.textSecondary, textAlign: 'center' },
  passedTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size['2xl'], color: colors.success },
  passedPoints: { fontFamily: typography.fontFamily.bold, fontSize: typography.size['3xl'], color: colors.success },
  failedTitle: { fontFamily: typography.fontFamily.bold, fontSize: typography.size.xl, color: colors.error },
});
