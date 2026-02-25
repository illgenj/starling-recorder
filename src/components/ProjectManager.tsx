import React, { useState } from 'react';
import { useProject } from '../context/ProjectContext';
import { exportProject } from '../utils/export';

export const ProjectManager: React.FC = () => {
    const {
        projects,
        currentProjectName,
        currentProject,
        createNewProject,
        openProject,
        closeProject,
        renameProject,
        deleteProject,
        saveProject
    } = useProject();

    const [isSaving, setIsSaving] = useState(false);

    const handleProjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const val = e.target.value;
        if (!val) {
            closeProject();
        } else {
            openProject(val);
        }
    };

    const handleNewProject = () => {
        const name = prompt("Enter new project name:");
        if (name) createNewProject(name);
    };

    const handleRename = async () => {
        if (!currentProjectName) return;
        const newName = prompt("Enter new name:", currentProjectName);
        if (newName && newName !== currentProjectName) {
            await renameProject(currentProjectName, newName);
        }
    };

    const handleDelete = () => {
        if (!currentProjectName) return;
        if (confirm(`Are you sure you want to delete "${currentProjectName}"? This action cannot be undone.`)) {
            deleteProject(currentProjectName);
        }
    };

    const handleSave = async () => {
        setIsSaving(true);
        await saveProject();
        setTimeout(() => setIsSaving(false), 1000);
    };

    const handleExportProject = async () => {
        if (!currentProject || !currentProjectName) return;
        await exportProject(currentProject, currentProjectName);
    };

    return (
        <div className="project-manager mb-8">
            <h3 className="font-semibold mb-2">Project Management</h3>

            <select
                className="w-full mb-3"
                value={currentProjectName || ""}
                onChange={handleProjectChange}
            >
                <option value="">-- Select Project --</option>
                {Object.keys(projects).map(p => (
                    <option key={p} value={p}>{p}</option>
                ))}
            </select>

            <div className="flex gap-2 flex-wrap mb-3">
                <button className="btn text-sm flex-1" onClick={handleNewProject}>New</button>
                {currentProjectName && (
                    <>
                        <button className="btn text-sm flex-1" onClick={handleSave}>
                            {isSaving ? "Saved!" : "Save"}
                        </button>
                        <button className="btn text-sm flex-1" onClick={handleRename}>Rename</button>
                    </>
                )}
            </div>

            {currentProjectName && (
                <div className="flex gap-2 flex-wrap">
                    <button className="btn text-sm flex-1 text-danger" onClick={handleDelete}>Delete</button>
                    <button className="btn text-sm flex-1" onClick={handleExportProject}>Export .zip</button>
                </div>
            )}

            {/* Import functionality could go here later if needed */}
        </div>
    );
};
