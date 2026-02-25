import React, { useState } from 'react';
import { useProject } from '../context/ProjectContext';
import { defaultAudioSettings } from '../utils/audioEffects';

export const AudioSettingsPanel: React.FC = () => {
    const {
        currentProject,
        updateAudioSettings,
        cadenceWPM, setCadenceWPM,
        mp3Quality, setMp3Quality,
        defaultSectionGap, setDefaultSectionGap
    } = useProject();

    const [showEffects, setShowEffects] = useState(false);

    if (!currentProject) return null;

    const s = currentProject; // audio settings are part of project data

    const handleSettingChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, type, value } = e.target;

        let parsedValue: any = value;
        if (type === 'checkbox') {
            parsedValue = (e.target as HTMLInputElement).checked;
        } else if (type === 'number' || type === 'range') {
            parsedValue = parseFloat(value);
        }

        updateAudioSettings({ [name]: parsedValue });
    };

    return (
        <div className="audio-settings-panel">
            <h3 className="font-semibold mb-2">Audio & Script Settings</h3>

            <div className="flex gap-4 mb-4">
                <div className="flex-1">
                    <label className="text-sm block mb-1">MP3 Quality (kbps)</label>
                    <select
                        className="w-full"
                        value={mp3Quality}
                        onChange={(e) => setMp3Quality(parseInt(e.target.value))}
                    >
                        {[64, 96, 128, 192, 256, 320].map(v => (
                            <option key={v} value={v}>{v}</option>
                        ))}
                    </select>
                </div>
                <div className="flex-1">
                    <label className="text-sm block mb-1">Gap (sec)</label>
                    <input
                        type="number"
                        className="w-full"
                        value={defaultSectionGap}
                        step="0.1"
                        onChange={(e) => setDefaultSectionGap(parseFloat(e.target.value))}
                    />
                </div>
            </div>

            <div className="mb-4">
                <label className="text-sm block mb-1">Cadence (WPM): {cadenceWPM}</label>
                <input
                    type="range"
                    className="w-full"
                    min="60" max="300"
                    value={cadenceWPM}
                    onChange={(e) => setCadenceWPM(parseInt(e.target.value))}
                />
            </div>

            <button
                className="btn w-full mb-4"
                onClick={() => setShowEffects(!showEffects)}
            >
                {showEffects ? "Hide Audio Effects" : "Show Audio Effects"}
            </button>

            {showEffects && (
                <div className="effects-container p-3 rounded-sm border border-color bg-color">
                    <button
                        className="btn text-xs mb-3 w-full"
                        onClick={() => updateAudioSettings(defaultAudioSettings)}
                    >
                        Restore Defaults
                    </button>

                    {/* High-Pass Filter */}
                    <div className="effect-group mb-4 pb-2 border-b">
                        <div className="flex justify-between align-center mb-1">
                            <label className="text-sm font-semibold">High-Pass Filter</label>
                            <input type="checkbox" name="highPassEnabled" checked={s.highPassEnabled} onChange={handleSettingChange} />
                        </div>
                        {s.highPassEnabled && (
                            <div className="text-xs">
                                <label className="block mb-1">Freq: {s.highPassFrequency} Hz</label>
                                <input type="range" className="w-full" name="highPassFrequency" min="20" max="300" step="10" value={s.highPassFrequency} onChange={handleSettingChange} />
                            </div>
                        )}
                    </div>

                    {/* Gate */}
                    <div className="effect-group mb-4 pb-2 border-b">
                        <div className="flex justify-between align-center mb-1">
                            <label className="text-sm font-semibold">Noise Gate</label>
                            <input type="checkbox" name="gateEnabled" checked={s.gateEnabled} onChange={handleSettingChange} />
                        </div>
                        {s.gateEnabled && (
                            <div className="text-xs">
                                <label className="block mb-1">Threshold: {s.gateThreshold} dB</label>
                                <input type="range" className="w-full mb-2" name="gateThreshold" min="-80" max="0" step="1" value={s.gateThreshold} onChange={handleSettingChange} />
                                <select className="w-full" name="gateMode" value={s.gateMode} onChange={handleSettingChange}>
                                    <option value="soft">Soft</option>
                                    <option value="hard">Hard</option>
                                </select>
                            </div>
                        )}
                    </div>

                    {/* Compressor */}
                    <div className="effect-group mb-4 pb-2 border-b">
                        <div className="flex justify-between align-center mb-1">
                            <label className="text-sm font-semibold">Compressor</label>
                            <input type="checkbox" name="compressorEnabled" checked={s.compressorEnabled} onChange={handleSettingChange} />
                        </div>
                        {s.compressorEnabled && (
                            <div className="text-xs">
                                <label className="block mb-1">Thr: {s.compressorThreshold} dB</label>
                                <input type="range" className="w-full mb-1" name="compressorThreshold" min="-60" max="0" value={s.compressorThreshold} onChange={handleSettingChange} />

                                <label className="block mb-1 mt-2">Ratio: {s.compressorRatio}</label>
                                <input type="range" className="w-full mb-1" name="compressorRatio" min="1" max="10" step="0.1" value={s.compressorRatio} onChange={handleSettingChange} />

                                <label className="block mb-1 mt-2">Attack: {s.compressorAttack} ms</label>
                                <input type="range" className="w-full mb-1" name="compressorAttack" min="0" max="100" value={s.compressorAttack} onChange={handleSettingChange} />

                                <label className="block mb-1 mt-2">Release: {s.compressorRelease} ms</label>
                                <input type="range" className="w-full mb-1" name="compressorRelease" min="0" max="2000" step="10" value={s.compressorRelease} onChange={handleSettingChange} />

                                <label className="block mb-1 mt-2">Gain: {s.compressorMakeup} dB</label>
                                <input type="range" className="w-full" name="compressorMakeup" min="0" max="24" value={s.compressorMakeup} onChange={handleSettingChange} />
                            </div>
                        )}
                    </div>

                    {/* Normalization */}
                    <div className="effect-group mb-4 pb-2 border-b">
                        <div className="flex justify-between align-center mb-1">
                            <label className="text-sm font-semibold">Normalization</label>
                            <input type="checkbox" name="normalizationEnabled" checked={s.normalizationEnabled} onChange={handleSettingChange} />
                        </div>
                        {s.normalizationEnabled && (
                            <div className="text-xs">
                                <label className="block mb-1">Level: {s.normalizationLevel} dB</label>
                                <input type="range" className="w-full" name="normalizationLevel" min="-20" max="0" step="0.5" value={s.normalizationLevel} onChange={handleSettingChange} />
                            </div>
                        )}
                    </div>

                    {/* Fade */}
                    <div className="effect-group">
                        <div className="flex justify-between align-center mb-1">
                            <label className="text-sm font-semibold">Fade in/out</label>
                            <input type="checkbox" name="fadeEnabled" checked={s.fadeEnabled} onChange={handleSettingChange} />
                        </div>
                        {s.fadeEnabled && (
                            <div className="text-xs">
                                <label className="block mb-1">Duration: {s.fadeDuration} ms</label>
                                <input type="range" className="w-full" name="fadeDuration" min="1" max="2000" value={s.fadeDuration} onChange={handleSettingChange} />
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
