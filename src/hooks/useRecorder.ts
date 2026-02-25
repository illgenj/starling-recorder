import { useState, useRef, useCallback } from 'react';
import { convertWebMToMonoWave } from '../utils/audioProcessing';

interface UseRecorderResult {
    isRecording: boolean;
    duration: number;
    startRecording: () => Promise<void>;
    stopRecording: () => void;
    cancelRecording: () => void;
}

export function useRecorder(onStop: (blob: Blob, duration: number) => void): UseRecorderResult {
    const [isRecording, setIsRecording] = useState(false);
    const [duration, setDuration] = useState(0);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const startTimeRef = useRef<number>(0);
    const timerRef = useRef<number | null>(null);
    const isCancelledRef = useRef<boolean>(false);
    const chunksRef = useRef<Blob[]>([]);

    const updateTimer = useCallback(() => {
        if (!isRecording) return;
        setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
        timerRef.current = requestAnimationFrame(updateTimer);
    }, [isRecording]);

    const startRecording = async () => {
        if (isRecording) return;

        try {
            if (!streamRef.current) {
                streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
            }

            const mediaRecorder = new MediaRecorder(streamRef.current);
            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];
            isCancelledRef.current = false;
            startTimeRef.current = Date.now();

            mediaRecorder.ondataavailable = (e) => {
                chunksRef.current.push(e.data);
            };

            mediaRecorder.onstop = async () => {
                setIsRecording(false);
                if (timerRef.current) cancelAnimationFrame(timerRef.current);

                if (isCancelledRef.current) {
                    return;
                }

                const currentDuration = Math.floor((Date.now() - startTimeRef.current) / 1000);
                const rawBlob = new Blob(chunksRef.current, { type: 'audio/webm' });

                try {
                    const waveBlob = await convertWebMToMonoWave(rawBlob);
                    onStop(waveBlob, currentDuration);
                } catch (err) {
                    console.error("Error converting WebM to Mono Wave:", err);
                }
            };

            mediaRecorder.start();
            setIsRecording(true);
            setDuration(0);
            timerRef.current = requestAnimationFrame(updateTimer);
        } catch (err) {
            console.error("Error accessing microphone:", err);
            alert("Error accessing microphone: " + err);
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
        }
    };

    const cancelRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            isCancelledRef.current = true;
            mediaRecorderRef.current.stop();
        }
    };

    return {
        isRecording,
        duration,
        startRecording,
        stopRecording,
        cancelRecording
    };
}
