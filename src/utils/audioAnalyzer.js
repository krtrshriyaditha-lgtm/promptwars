/**
 * Browser-native Web Audio API acoustic analyzer for uploaded voice notes / call clips.
 * Measures silence gating, dynamic loudness variance, and zero-crossing stability
 * to surface potential synthetic TTS / spliced audio anomalies alongside linguistic checks.
 */

export async function analyzeAudioFile(file) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is not supported in this browser.');
  }

  const arrayBuffer = await file.arrayBuffer();
  const audioCtx = new AudioCtx();

  try {
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;
    const duration = audioBuffer.duration;

    // Analyze in 50ms windows
    const windowSize = Math.max(1, Math.floor(sampleRate * 0.05));
    const windowRms = [];
    let silentWindows = 0;
    let nearZeroDigitalSilence = 0;

    for (let i = 0; i < channelData.length; i += windowSize) {
      const end = Math.min(i + windowSize, channelData.length);
      let sumSq = 0;
      let peak = 0;
      for (let j = i; j < end; j++) {
        const v = Math.abs(channelData[j]);
        sumSq += v * v;
        if (v > peak) peak = v;
      }
      const rms = Math.sqrt(sumSq / (end - i));
      windowRms.push(rms);

      if (rms < 0.008) silentWindows += 1;
      if (peak < 0.0005) nearZeroDigitalSilence += 1;
    }

    const totalWindows = Math.max(1, windowRms.length);
    const silenceRatio = silentWindows / totalWindows;
    const digitalDeadAirRatio = nearZeroDigitalSilence / totalWindows;

    // Calculate dynamic variance across active speech windows
    const activeRms = windowRms.filter((r) => r >= 0.008);
    let rmsStdDev = 0;
    let meanActiveRms = 0;

    if (activeRms.length > 0) {
      meanActiveRms = activeRms.reduce((a, b) => a + b, 0) / activeRms.length;
      const variance =
        activeRms.reduce((acc, r) => acc + (r - meanActiveRms) ** 2, 0) /
        activeRms.length;
      rmsStdDev = Math.sqrt(variance);
    }

    // Coefficient of variation of loudness (low CV can indicate normalized/synthetic TTS)
    const loudnessCV = meanActiveRms > 0 ? rmsStdDev / meanActiveRms : 0;

    const flags = [];
    let anomalyScore = 0;

    if (digitalDeadAirRatio > 0.12) {
      anomalyScore += 30;
      flags.push('Unnaturally clean digital silence gaps (possible spliced/TTS audio)');
    }

    if (activeRms.length > 8 && loudnessCV < 0.35) {
      anomalyScore += 28;
      flags.push('Uniform vocal volume (low natural breath/emotion variance)');
    }

    if (silenceRatio > 0.55 && duration > 3) {
      anomalyScore += 15;
      flags.push('Long robotic pauses between phrases');
    }

    if (duration < 6 && flags.length > 0) {
      anomalyScore += 12;
      flags.push('Very short urgent clip (common in cloned voice notes)');
    }

    return {
      fileName: file.name,
      durationSeconds: Number(duration.toFixed(1)),
      sampleRate,
      silencePercent: Math.round(silenceRatio * 100),
      loudnessVariation: Number(loudnessCV.toFixed(2)),
      anomalyScore: Math.min(100, anomalyScore),
      flags,
      verdict:
        anomalyScore >= 45
          ? 'Acoustic anomalies found—treat voice as unverified until safe-word check.'
          : anomalyScore >= 20
            ? 'Mild audio compression/gating signals—verify identity with a safe-word.'
            : 'Audio cadence looks natural, but always trust safe-words over voice alone.',
    };
  } finally {
    await audioCtx.close().catch(() => {});
  }
}
