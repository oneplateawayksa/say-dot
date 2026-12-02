import {
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  type AudioRecorder,
} from 'expo-audio';

export async function startMicRecording(recorder: AudioRecorder): Promise<void> {
  if (recorder.isRecording) {
    try {
      await recorder.stop();
    } catch {
      // ignore stale recorder cleanup
    }
  }

  const permission = await requestRecordingPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Microphone permission is required to record.');
  }

  await setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true,
  });

  await recorder.prepareToRecordAsync();
  recorder.record();
}

export async function stopMicRecording(
  recorder: AudioRecorder
): Promise<string | null> {
  try {
    await recorder.stop();
  } catch {
    // still try to read uri if stop partially failed
  }

  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true,
  });

  return recorder.uri;
}

export async function cancelMicRecording(recorder: AudioRecorder): Promise<void> {
  try {
    if (recorder.isRecording) {
      await recorder.stop();
    }
  } catch {
    // ignore
  }
  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true,
  });
}
