import { analyzeAudioFile } from './audioAnalyzer';

export function isMediaRecorderSupported() {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read audio recording'));
    reader.readAsDataURL(blob);
  });
}

export async function buildVoiceSampleFromBlob(blob, fileName = 'voice-sample.webm') {
  const file = new File([blob], fileName, { type: blob.type || 'audio/webm' });
  const [dataUrl, baseline] = await Promise.all([
    blobToDataUrl(blob),
    analyzeAudioFile(file).catch(() => null),
  ]);

  return {
    dataUrl,
    recordedAt: new Date().toISOString(),
    durationSeconds: baseline?.durationSeconds ?? null,
    loudnessVariation: baseline?.loudnessVariation ?? null,
    silencePercent: baseline?.silencePercent ?? null,
  };
}
