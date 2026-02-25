import * as lamejs from 'lamejs';

let globalAudioContext: AudioContext | null = null;

export function getAudioContext() {
    if (!globalAudioContext) {
        globalAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return globalAudioContext;
}

export function convertFloat32ToInt16(buffer: Float32Array): Int16Array {
    let l = buffer.length;
    let result = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        let s = Math.max(-1, Math.min(1, buffer[i]));
        result[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return result;
}

export async function convertWebMToMonoWave(rawBlob: Blob): Promise<Blob> {
    const audioCtx = getAudioContext();
    const arrayBuf = await rawBlob.arrayBuffer();
    const inputBuffer = await audioCtx.decodeAudioData(arrayBuf);

    const mono = audioCtx.createBuffer(1, inputBuffer.length, inputBuffer.sampleRate);
    if (inputBuffer.numberOfChannels > 1) {
        const outData = mono.getChannelData(0);
        for (let i = 0; i < inputBuffer.length; i++) {
            let sum = 0;
            for (let ch = 0; ch < inputBuffer.numberOfChannels; ch++) {
                sum += inputBuffer.getChannelData(ch)[i];
            }
            outData[i] = sum / inputBuffer.numberOfChannels;
        }
    } else {
        mono.copyToChannel(inputBuffer.getChannelData(0), 0);
    }
    return audioBufferToWav(mono);
}

export async function resampleAudioBuffer(buffer: AudioBuffer, targetSampleRate: number): Promise<AudioBuffer> {
    if (buffer.sampleRate === targetSampleRate) return buffer;
    const numberOfChannels = buffer.numberOfChannels;
    const duration = buffer.duration;
    const offlineCtx = new OfflineAudioContext(numberOfChannels, targetSampleRate * duration, targetSampleRate);
    const source = offlineCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(offlineCtx.destination);
    source.start(0);
    return await offlineCtx.startRendering();
}

export function encodeWAV(samples: Float32Array, numChannels: number, sampleRate: number, bitDepth: number): ArrayBuffer {
    const bytesPerSample = bitDepth / 8;
    const blockAlign = numChannels * bytesPerSample;
    const buffer = new ArrayBuffer(44 + samples.length * bytesPerSample);
    const view = new DataView(buffer);

    function writeString(view: DataView, offset: number, string: string) {
        for (let i = 0; i < string.length; i++) {
            view.setUint8(offset + i, string.charCodeAt(i));
        }
    }
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + samples.length * bytesPerSample, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeString(view, 36, 'data');
    view.setUint32(40, samples.length * bytesPerSample, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++, offset += 2) {
        let s = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    return buffer;
}

export function audioBufferToWav(buffer: AudioBuffer): Blob {
    const samples = buffer.getChannelData(0);
    return new Blob([encodeWAV(samples, 1, buffer.sampleRate, 16)], { type: 'audio/wav' });
}

export function audioBufferToMp3(buffer: AudioBuffer, kbps: number = 320): Blob {
    const sampleRate = buffer.sampleRate;
    const leftData = buffer.getChannelData(0);
    // @ts-ignore
    const encoder = new lamejs.Mp3Encoder(1, sampleRate, kbps);
    const sampleBlockSize = 1152;
    let mp3Data = [];

    for (let i = 0; i < leftData.length; i += sampleBlockSize) {
        const chunk = leftData.subarray(i, i + sampleBlockSize);
        const mp3buf = encoder.encodeBuffer(convertFloat32ToInt16(chunk));
        if (mp3buf.length > 0) mp3Data.push(new Int8Array(mp3buf));
    }
    const endbuf = encoder.flush();
    if (endbuf.length > 0) mp3Data.push(new Int8Array(endbuf));
    return new Blob(mp3Data, { type: 'audio/mp3' });
}
