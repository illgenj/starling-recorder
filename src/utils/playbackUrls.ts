import { ProjectData } from '../types';
import { getAudioContext, resampleAudioBuffer, audioBufferToWav } from './audioProcessing';
import { applyAllEffects } from './audioEffects';

export async function getTakePlaybackBlobUrl(wavBlob: Blob, projectSettings: ProjectData): Promise<string> {
    const arrayBuf = await wavBlob.arrayBuffer();
    const audioCtx = getAudioContext();
    const buffer = await audioCtx.decodeAudioData(arrayBuf);
    const resampledBuffer = await resampleAudioBuffer(buffer, audioCtx.sampleRate);
    const processed = applyAllEffects(resampledBuffer, projectSettings);
    const outWav = audioBufferToWav(processed);
    const url = URL.createObjectURL(outWav);
    return url;
}
