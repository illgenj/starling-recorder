import JSZip from 'jszip';
import { Section, ProjectData } from '../types';
import {
    getAudioContext,
    resampleAudioBuffer,
    audioBufferToMp3,
    audioBufferToWav
} from './audioProcessing';
import { applyAllEffects, AudioSettings } from './audioEffects';

function formatTimestamp(date: Date): string {
    const pad = (num: number) => num.toString().padStart(2, '0');
    return (
        date.getFullYear() +
        pad(date.getMonth() + 1) +
        pad(date.getDate()) + "_" +
        pad(date.getHours()) +
        pad(date.getMinutes()) +
        pad(date.getSeconds())
    );
}

function sanitizeFileName(name: string): string {
    return name.replace(/[\/\\?%*:|"<>]/g, '-');
}

export function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 100);
}

export async function combineBestTakes(
    sections: Section[],
    settings: AudioSettings,
    forExportMp3: boolean = false,
    kbps: number = 320
): Promise<Blob | null> {
    const bestTakes = [];
    for (const section of sections) {
        let take = null;
        if (section.takes.length === 1) {
            take = section.takes[0];
        } else if (section.takes.length > 1 && section.bestTakeIndex != null) {
            take = section.takes[section.bestTakeIndex];
        }
        if (take && take.blob) {
            bestTakes.push({ blob: take.blob, gap: section.gap });
        }
    }
    if (!bestTakes.length) return null;

    const audioCtx = getAudioContext();
    const buffers = [];
    let totalDuration = 0;

    for (let i = 0; i < bestTakes.length; i++) {
        const arrayBuffer = await bestTakes[i].blob!.arrayBuffer();
        const buf = await audioCtx.decodeAudioData(arrayBuffer);
        const resampledBuf = await resampleAudioBuffer(buf, audioCtx.sampleRate);
        const processed = applyAllEffects(resampledBuf, settings);
        buffers.push({ buffer: processed, gap: bestTakes[i].gap });
        totalDuration += processed.duration + (bestTakes[i].gap || 0);
    }

    const sr = audioCtx.sampleRate;
    const offCtx = new OfflineAudioContext(1, totalDuration * sr, sr);
    let offset = 0;
    buffers.forEach(b => {
        const src = offCtx.createBufferSource();
        src.buffer = b.buffer;
        src.connect(offCtx.destination);
        src.start(offset);
        offset += b.buffer.duration + (b.gap || 0);
    });
    const rendered = await offCtx.startRendering();

    if (forExportMp3) {
        return audioBufferToMp3(rendered, kbps);
    } else {
        return audioBufferToWav(rendered);
    }
}

export async function exportCombinedMp3(sections: Section[], settings: AudioSettings, scriptTitle: string, kbps: number) {
    const mp3Blob = await combineBestTakes(sections, settings, true, kbps);
    if (!mp3Blob) return false;
    const ts = formatTimestamp(new Date());
    downloadBlob(mp3Blob, `${scriptTitle || "UntitledScript"}_combined_${ts}.mp3`);
    return true;
}

export async function exportSeparateFiles(sections: Section[], settings: AudioSettings, kbps: number) {
    let exported = 0;
    for (const section of sections) {
        let take = null;
        if (section.takes.length === 1) {
            take = section.takes[0];
        } else if (section.takes.length > 1 && section.bestTakeIndex != null) {
            take = section.takes[section.bestTakeIndex];
        }
        if (take && take.blob) {
            const audioCtx = getAudioContext();
            const arrayBuf = await take.blob.arrayBuffer();
            const rawBuf = await audioCtx.decodeAudioData(arrayBuf);
            const resampledBuf = await resampleAudioBuffer(rawBuf, audioCtx.sampleRate);
            const processed = applyAllEffects(resampledBuf, settings);
            const mp3Blob = audioBufferToMp3(processed, kbps);
            downloadBlob(mp3Blob, take.filename.replace(/\.wav$/, ".mp3"));
            exported++;
        }
    }
    return exported > 0;
}

export async function exportSeparateAsZip(sections: Section[], settings: AudioSettings, scriptTitle: string, kbps: number) {
    if (!sections.length) return false;
    const zip = new JSZip();
    const folder = zip.folder("Audio") || zip;
    let added = 0;

    for (const section of sections) {
        let take = null;
        if (section.takes.length === 1) {
            take = section.takes[0];
        } else if (section.takes.length > 1 && section.bestTakeIndex != null) {
            take = section.takes[section.bestTakeIndex];
        }
        if (take && take.blob) {
            const audioCtx = getAudioContext();
            const arrayBuf = await take.blob.arrayBuffer();
            const rawBuf = await audioCtx.decodeAudioData(arrayBuf);
            const resampledBuf = await resampleAudioBuffer(rawBuf, audioCtx.sampleRate);
            const processed = applyAllEffects(resampledBuf, settings);
            const mp3Blob = audioBufferToMp3(processed, kbps);
            const mp3Name = take.filename.replace(/\.wav$/, ".mp3");
            folder.file(mp3Name, mp3Blob);
            added++;
        }
    }

    if (added === 0) return false;

    const ts = formatTimestamp(new Date());
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, `${scriptTitle || "UntitledScript"}_separate_${ts}.zip`);
    return true;
}

export async function exportProject(projectData: ProjectData, projectName: string) {
    const zip = new JSZip();
    const safeTitle = sanitizeFileName(projectData.scriptTitle || "UntitledScript");

    // We export the project data without the blobs.
    const projectToSave = { ...projectData, name: projectName };

    // Convert blob to JSON safely by omission
    const cleanProjectJSON = JSON.stringify(projectToSave, (key, value) => {
        if (key === 'blob') return undefined;
        return value;
    }, 2);

    zip.file(`${safeTitle}.json`, cleanProjectJSON);

    const audioFolder = zip.folder("Audio");
    for (const sec of projectData.sections) {
        for (const tk of sec.takes) {
            if (tk.blob) {
                audioFolder!.file(tk.filename, tk.blob);
            }
        }
    }
    const ts = formatTimestamp(new Date());
    const content = await zip.generateAsync({ type: "blob" });
    downloadBlob(content, `${safeTitle}_project_${ts}.zip`);
}

export function exportScriptTxt(sections: Section[], scriptTitle: string) {
    let scriptContent = "";
    for (const sec of sections) {
        scriptContent += sec.spokenText + "\n";
    }
    const blob = new Blob([scriptContent], { type: "text/plain" });
    const ts = formatTimestamp(new Date());
    downloadBlob(blob, `${sanitizeFileName(scriptTitle || "UntitledScript")}_script_${ts}.txt`);
}
