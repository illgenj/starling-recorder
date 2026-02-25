import { useRef, useCallback } from 'react';

interface UseCadenceResult {
    startCadence: (textArea: HTMLTextAreaElement | null, text: string, wpm: number) => void;
    stopCadence: () => void;
}

export function useCadence(): UseCadenceResult {
    const timerRef = useRef<number | null>(null);

    const highlightWordInTextArea = (textArea: HTMLTextAreaElement, text: string, wordIndex: number) => {
        let re = /\S+/g;
        let match;
        let count = 0;
        while ((match = re.exec(text)) !== null) {
            if (count === wordIndex) {
                const startPos = match.index;
                const endPos = startPos + match[0].length;
                textArea.focus();
                textArea.setSelectionRange(startPos, endPos);
                return;
            }
            count++;
        }
        textArea.setSelectionRange(0, 0);
    };

    const startCadence = useCallback((textArea: HTMLTextAreaElement | null, text: string, wpm: number) => {
        if (!textArea || !text.trim()) return;

        if (timerRef.current) {
            clearInterval(timerRef.current);
        }

        const words = text.trim().split(/\s+/);
        if (!words.length) return;

        let currentIndex = 0;
        const delay = (60 / wpm) * 1000;

        highlightWordInTextArea(textArea, text, 0);

        timerRef.current = window.setInterval(() => {
            currentIndex++;
            if (currentIndex >= words.length) {
                if (timerRef.current) clearInterval(timerRef.current);
                textArea.setSelectionRange(0, 0);
                return;
            }
            highlightWordInTextArea(textArea, text, currentIndex);
        }, delay);
    }, []);

    const stopCadence = useCallback(() => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    return {
        startCadence,
        stopCadence
    };
}
