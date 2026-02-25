import React from 'react';
import { ProjectManager } from './ProjectManager';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import { useProject } from '../context/ProjectContext';

export const Sidebar: React.FC = () => {
    const { currentProject } = useProject();

    return (
        <aside className="sidebar">
            <div className="p-4 border-b">
                <h1 className="text-xl font-bold">Starling Recorder</h1>
            </div>
            <div className="p-4 flex-1 overflow-y-auto">
                <ProjectManager />
                {currentProject ? (
                    <AudioSettingsPanel />
                ) : (
                    <p className="text-secondary text-sm text-center mt-8">
                        Select or create a project to see audio settings.
                    </p>
                )}
            </div>
        </aside>
    );
};
