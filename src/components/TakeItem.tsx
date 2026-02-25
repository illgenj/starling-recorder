import React, { useState, useEffect } from 'react';
import { Take } from '../types';
import { useProject } from '../context/ProjectContext';
import { getTakePlaybackBlobUrl } from '../utils/playbackUrls';

interface TakeItemProps {
    take: Take;
    cueId: number;
    takeIndex: number;
    isBest: boolean;
}

export const TakeItem: React.FC<TakeItemProps> = ({ take, cueId, takeIndex, isBest }) => {
    const { setBestTake, deleteTake, currentProject } = useProject();
    const [audioUrl, setAudioUrl] = useState<string>('');

    useEffect(() => {
        let active = true;
        if (take.blob && currentProject) {
            getTakePlaybackBlobUrl(take.blob, currentProject).then((url: string) => {
                if (active) setAudioUrl(url);
            });
        }
        return () => { active = false; };
    }, [take.blob, currentProject]);

    return (
        <div className={`take-item ${isBest ? 'best' : ''}`}>
            <div className="flex-1 text-sm truncate" title={take.filename}>
                {take.filename} ({take.duration || 0}s)
            </div>

            {audioUrl && (
                <audio controls src={audioUrl} className="h-8 max-w-40" />
            )}

            <div className="flex gap-2 align-center ml-2">
                <button
                    className="btn text-xs"
                    onClick={() => setBestTake(cueId, takeIndex)}
                    disabled={isBest}
                >
                    {isBest ? '✓ Best' : 'Mark Best'}
                </button>
                <button
                    className="btn text-xs text-danger"
                    onClick={() => deleteTake(cueId, takeIndex)}
                >
                    Delete
                </button>
            </div>
        </div>
    );
};
