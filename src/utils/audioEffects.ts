export interface AudioSettings {
    gateEnabled: boolean;
    gateThreshold: number;
    gateMode: 'soft' | 'hard';

    compressorEnabled: boolean;
    compressorThreshold: number;
    compressorRatio: number;
    compressorAttack: number;
    compressorRelease: number;
    compressorMakeup: number;

    normalizationEnabled: boolean;
    normalizationLevel: number;

    fadeEnabled: boolean;
    fadeDuration: number;

    highPassEnabled: boolean;
    highPassFrequency: number;
}

export const defaultAudioSettings: AudioSettings = {
    gateEnabled: true,
    gateThreshold: -60,
    gateMode: 'soft',
    compressorEnabled: true,
    compressorThreshold: -20,
    compressorRatio: 3,
    compressorAttack: 10,
    compressorRelease: 100,
    compressorMakeup: 3,
    normalizationEnabled: true,
    normalizationLevel: -3,
    fadeEnabled: true,
    fadeDuration: 30,
    highPassEnabled: true,
    highPassFrequency: 80
};

export function applyAllEffects(audioBuffer: AudioBuffer, settings: AudioSettings): AudioBuffer {
    if (settings.highPassEnabled) {
        applyHighPassFilter(audioBuffer, settings.highPassFrequency);
    }
    if (settings.gateEnabled) {
        applyGate(audioBuffer, settings.gateThreshold, settings.gateMode);
    }
    if (settings.compressorEnabled) {
        applyCompressor(
            audioBuffer,
            settings.compressorThreshold,
            settings.compressorRatio,
            settings.compressorAttack,
            settings.compressorRelease,
            settings.compressorMakeup
        );
    }
    if (settings.normalizationEnabled) {
        normalizeAudioBuffer(audioBuffer, settings.normalizationLevel);
    }
    if (settings.fadeEnabled) {
        applyFadeInOut(audioBuffer, settings.fadeDuration);
    }
    return audioBuffer;
}

export function applyGate(buffer: AudioBuffer, gateDb: number, mode: 'soft' | 'hard') {
    const threshold = Math.pow(10, gateDb / 20);
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const data = buffer.getChannelData(ch);
        if (mode === 'soft') {
            for (let i = 0; i < data.length; i++) {
                const val = Math.abs(data[i]);
                if (val < threshold) {
                    data[i] *= val / threshold;
                }
            }
        } else {
            for (let i = 0; i < data.length; i++) {
                if (Math.abs(data[i]) < threshold) {
                    data[i] = 0;
                }
            }
        }
    }
}

export function applyCompressor(buffer: AudioBuffer, thresholdDb: number, ratio: number, attackMs: number, releaseMs: number, makeupDb: number) {
    const sampleRate = buffer.sampleRate;
    const threshold = Math.pow(10, thresholdDb / 20);
    const makeup = Math.pow(10, makeupDb / 20);
    const attackConst = Math.exp(-1.0 / (0.001 * attackMs * sampleRate));
    const releaseConst = Math.exp(-1.0 / (0.001 * releaseMs * sampleRate));

    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const data = buffer.getChannelData(ch);
        let env = 0.0;
        for (let i = 0; i < data.length; i++) {
            const input = Math.abs(data[i]);
            env = (input > env)
                ? attackConst * env + (1 - attackConst) * input
                : releaseConst * env + (1 - releaseConst) * input;
            let gain = 1.0;
            if (env > threshold) {
                const over = env / threshold;
                const compressed = Math.pow(over, 1.0 - 1 / ratio);
                gain = compressed / over;
            }
            data[i] *= (gain * makeup);
        }
    }
}

export function normalizeAudioBuffer(buffer: AudioBuffer, targetDb: number) {
    const targetAmp = Math.pow(10, targetDb / 20);
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const data = buffer.getChannelData(ch);
        const maxVal = data.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
        if (maxVal === 0) continue;
        const scale = targetAmp / maxVal;
        for (let i = 0; i < data.length; i++) {
            data[i] *= scale;
        }
    }
}

export function applyFadeInOut(buffer: AudioBuffer, fadeMs: number) {
    const sr = buffer.sampleRate;
    const fadeSamples = Math.floor((fadeMs / 1000) * sr);
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        let data = buffer.getChannelData(ch);
        let len = data.length;
        for (let i = 0; i < fadeSamples && i < len; i++) {
            data[i] *= (i / fadeSamples);
        }
        for (let i = len - fadeSamples; i < len; i++) {
            if (i >= 0) {
                data[i] *= (len - i) / fadeSamples;
            }
        }
    }
}

export function applyHighPassFilter(buffer: AudioBuffer, cutoffHz: number) {
    const sampleRate = buffer.sampleRate;
    const RC = 1.0 / (2 * Math.PI * cutoffHz);
    const dt = 1.0 / sampleRate;
    const alpha = RC / (RC + dt);
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const data = buffer.getChannelData(ch);
        let yPrev = data[0];
        let xPrev = data[0];
        data[0] = yPrev;
        for (let i = 1; i < data.length; i++) {
            let x = data[i];
            let y = alpha * (yPrev + x - xPrev);
            data[i] = y;
            yPrev = y;
            xPrev = x;
        }
    }
}
