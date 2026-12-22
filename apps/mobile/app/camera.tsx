import React, { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Image, ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { colors, typography, spacing } from '@hivepop/shared';

export default function CameraScreen() {
  const router = useRouter();
  const { type = 'photo', tc_id, team_id, hive_id } = useLocalSearchParams<{
    type: 'photo' | 'video';
    tc_id: string;
    team_id: string;
    hive_id: string;
  }>();

  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  if (!permission) return <View style={styles.safe} />;

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.permContainer}>
          <Text style={styles.permText}>Camera access is needed to submit challenges.</Text>
          <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
            <Text style={styles.permBtnText}>Allow camera</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.back()} style={styles.cancelLink}>
            <Text style={styles.cancelLinkText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  async function capture() {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    try {
      if (type === 'video') {
        if (recording) {
          cameraRef.current.stopRecording();
          setRecording(false);
        } else {
          setRecording(true);
          const video = await cameraRef.current.recordAsync({ maxDuration: 60 });
          setCapturedUri(video?.uri ?? null);
          setRecording(false);
        }
      } else {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.85 });
        setCapturedUri(photo?.uri ?? null);
      }
    } finally {
      setCapturing(false);
    }
  }

  function confirm() {
    if (!capturedUri) return;
    router.replace({
      pathname: '/challenge',
      params: { team_id, hive_id, tc_id, photo_uri: capturedUri, media_type: type },
    });
  }

  if (capturedUri) {
    return (
      <SafeAreaView style={styles.safe}>
        <Image source={{ uri: capturedUri }} style={styles.preview} resizeMode="cover" />
        <View style={styles.previewActions}>
          <TouchableOpacity style={styles.retakeBtn} onPress={() => setCapturedUri(null)}>
            <Text style={styles.retakeBtnText}>Retake</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.confirmBtn} onPress={confirm}>
            <Text style={styles.confirmBtnText}>Use this {type === 'video' ? 'video' : 'photo'}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.safe}>
      <CameraView style={styles.camera} facing={facing} ref={cameraRef} mode={type === 'video' ? 'video' : 'picture'}>
        {/* Top controls */}
        <SafeAreaView style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.topBtn}>
            <Text style={styles.topBtnText}>✕</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setFacing(f => f === 'back' ? 'front' : 'back')} style={styles.topBtn}>
            <Text style={styles.topBtnText}>⟳</Text>
          </TouchableOpacity>
        </SafeAreaView>

        {/* Capture button */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={capture}
            style={[styles.captureBtn, recording && styles.captureBtnRecording]}
            disabled={capturing && !recording}
          >
            {capturing && !recording
              ? <ActivityIndicator color={colors.white} />
              : <View style={[styles.captureInner, recording && styles.captureInnerRecording]} />}
          </TouchableOpacity>
          {type === 'video' && (
            <Text style={styles.recordHint}>{recording ? 'Tap to stop' : 'Tap to record'}</Text>
          )}
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  permContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing[4], padding: spacing[6] },
  permText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.base, color: colors.textPrimary, textAlign: 'center' },
  permBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing[6], paddingVertical: spacing[3], borderRadius: 12 },
  permBtnText: { fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.base, color: colors.white },
  cancelLink: { marginTop: spacing[2] },
  cancelLinkText: { fontFamily: typography.fontFamily.regular, fontSize: typography.size.base, color: colors.textSecondary },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[5],
    paddingTop: spacing[2],
  },
  topBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBtnText: { color: '#fff', fontSize: 18 },
  bottomBar: {
    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: spacing[2],
  },
  captureBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureBtnRecording: { borderColor: colors.error },
  captureInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff' },
  captureInnerRecording: { width: 28, height: 28, borderRadius: 6, backgroundColor: colors.error },
  recordHint: { color: 'rgba(255,255,255,0.8)', fontFamily: typography.fontFamily.regular, fontSize: typography.size.sm },
  preview: { flex: 1 },
  previewActions: {
    flexDirection: 'row',
    padding: spacing[5],
    gap: spacing[3],
    backgroundColor: '#000',
  },
  retakeBtn: {
    flex: 1,
    paddingVertical: spacing[4],
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
  },
  retakeBtnText: { color: '#fff', fontFamily: typography.fontFamily.semiBold, fontSize: typography.size.base },
  confirmBtn: {
    flex: 2,
    paddingVertical: spacing[4],
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  confirmBtnText: { color: '#fff', fontFamily: typography.fontFamily.bold, fontSize: typography.size.base },
});
