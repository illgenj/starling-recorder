import React, { useRef, useEffect } from 'react';
import { Section } from '../types';
import { useProject } from '../context/ProjectContext';
import { useRecorder } from '../hooks/useRecorder';
import { useCadence } from '../hooks/useCadence';
import { TakeItem } from './TakeItem';

interface SectionCardProps {
    section: Section;
}

export const SectionCard: React.FC<SectionCardProps> = ({ section }) => {
    const { updateCue, duplicateCue, deleteCue, addTake, cadenceWPM } = useProject();
    const textAreaRef = useRef<HTMLTextAreaElement>(null);
    const { startCadence, stopCadence } = useCadence();

    const { isRecording, duration, startRecording, stopRecording, cancelRecording } = useRecorder((blob, dur) => {
        addTake(section.id, {
            filename: "", // Name generated automatically in context
            blob,
            duration: dur
        });
        stopCadence();
    });

    const handleRecordClick = async () => {
        if (isRecording) {
            stopRecording();
        } else {
            if (textAreaRef.current && section.spokenText) {
                startCadence(textAreaRef.current, section.spokenText, cadenceWPM);
            }
            await startRecording();
        }
    };

    // If section deleted while recording, cancel it
    useEffect(() => {
        return () => {
            if (isRecording) cancelRecording();
        };
    }, [isRecording, cancelRecording]);

    return (
        <div className={`section-card ${section.bestTakeIndex !== null ? 'border-l-4 border-success' : ''}`} data-id={section.id}>
            <div className="flex justify-between align-center mb-2">
                <div className="flex align-center gap-2">
                    <span className="drag-handle text-secondary cursor-grab" title="Drag to reorder">☰</span>
                    <span className="font-semibold cursor-pointer">Cue</span>
                </div>
                <div className="flex gap-2">
                    <button className="text-sm text-secondary hover-text-primary" onClick={() => duplicateCue(section.id)}>Duplicate</button>
                    <button className="text-sm text-danger hover-text-danger" onClick={() => deleteCue(section.id)}>Delete</button>
                </div>
            </div>

            <div className="flex gap-4 mb-3 align-center flex-wrap">
                <div className="flex align-center gap-2">
                    <label className="text-sm">Section #:</label>
                    <input
                        type="text"
                        className="w-20"
                        value={section.sectionNumber}
                        onChange={e => updateCue(section.id, { sectionNumber: e.target.value })}
                    />
                </div>

                <div className="flex align-center gap-2">
                    <label className="text-sm">Gap (sec):</label>
                    <input
                        type="number"
                        className="w-20"
                        value={section.gap}
                        step="0.1"
                        onChange={e => updateCue(section.id, { gap: parseFloat(e.target.value) || 0 })}
                    />
                </div>

                <div className="flex align-center gap-2 ml-auto">
                    {isRecording && <span className="text-danger font-bold animate-pulse">{duration}s</span>}
                    <button
                        className={`btn ${isRecording ? 'btn-danger animate-pulse' : 'btn-primary'}`}
                        onClick={handleRecordClick}
                    >
                        {isRecording ? 'Stop' : 'Record'}
                    </button>
                </div>
            </div>

            <textarea
                ref={textAreaRef}
                className="w-full mb-3 resize-y"
                rows={3}
                placeholder="Spoken Text"
                value={section.spokenText}
                onChange={e => updateCue(section.id, { spokenText: e.target.value })}
            />

            {section.takes.length > 0 && (
                <div className="takes-container p-3 bg-color rounded-sm border border-color">
                    <div className="text-sm text-secondary mb-2">Recorded Takes ({section.takes.length})</div>
                    {section.takes.map((take, index) => (
                        <TakeItem
                            key={index}
                            take={take}
                            cueId={section.id}
                            takeIndex={index}
                            isBest={section.bestTakeIndex === index}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};
