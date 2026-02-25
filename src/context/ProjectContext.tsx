import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ProjectData, ProjectsMap, Section, Take } from '../types';
import { defaultAudioSettings, AudioSettings } from '../utils/audioEffects';
import {
    saveTakeBlobInIndexedDB,
    loadTakeBlobFromIndexedDB,
    renameProjectInIndexedDB
} from '../utils/db';

interface ProjectContextType {
    projects: ProjectsMap;
    currentProjectName: string | null;
    currentProject: ProjectData | null;
    cadenceWPM: number;
    mp3Quality: number;
    defaultSectionGap: number;
    setCadenceWPM: (val: number) => void;
    setMp3Quality: (val: number) => void;
    setDefaultSectionGap: (val: number) => void;
    createNewProject: (name: string) => void;
    openProject: (name: string) => Promise<void>;
    closeProject: () => void;
    renameProject: (oldName: string, newName: string) => Promise<void>;
    deleteProject: (name: string) => void;
    saveProject: () => Promise<void>;
    updateProjectTitle: (title: string) => void;
    updateAudioSettings: (settings: Partial<AudioSettings>) => void;
    addCue: (cueData?: Partial<Section>, index?: number) => void;
    updateCue: (id: number, data: Partial<Section>) => void;
    deleteCue: (id: number) => void;
    duplicateCue: (id: number) => void;
    reorderCues: (startIndex: number, endIndex: number) => void;
    addTake: (cueId: number, take: Take) => void;
    deleteTake: (cueId: number, takeIndex: number) => void;
    setBestTake: (cueId: number, takeIndex: number) => void;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [projects, setProjects] = useState<ProjectsMap>({});
    const [currentProjectName, setCurrentProjectName] = useState<string | null>(null);
    const [currentProject, setCurrentProject] = useState<ProjectData | null>(null);

    // UI Settings
    const [cadenceWPM, setCadenceWPM] = useState(135);
    const [mp3Quality, setMp3Quality] = useState(320);
    const [defaultSectionGap, setDefaultSectionGap] = useState(2);

    useEffect(() => {
        const stored = localStorage.getItem("audioScriptProjects");
        if (stored) {
            try {
                setProjects(JSON.parse(stored));
            } catch (e) {
                console.error("Error loading projects", e);
            }
        }
    }, []);

    const saveToLocalStorage = useCallback((newProjects: ProjectsMap) => {
        localStorage.setItem("audioScriptProjects", JSON.stringify(newProjects));
        setProjects(newProjects);
    }, []);

    const createNewProject = (name: string) => {
        if (projects[name]) return; // Handle exist logic later
        const newProj: ProjectData = {
            scriptTitle: "",
            sections: [],
            updatedAt: new Date().toISOString(),
            ...defaultAudioSettings
        };
        const updated = { ...projects, [name]: newProj };
        saveToLocalStorage(updated);
        setCurrentProjectName(name);
        setCurrentProject(newProj);
    };

    const openProject = async (name: string) => {
        if (!projects[name]) return;
        const proj = { ...projects[name] };

        // Load blobs
        for (const sec of proj.sections) {
            for (let t = 0; t < sec.takes.length; t++) {
                sec.takes[t].blob = await loadTakeBlobFromIndexedDB(name, sec.id, t);
            }
        }

        setCurrentProjectName(name);
        setCurrentProject(proj);
    };

    const closeProject = () => {
        setCurrentProjectName(null);
        setCurrentProject(null);
    };

    const renameProject = async (oldName: string, newName: string) => {
        if (!projects[oldName] || projects[newName]) return;

        await saveProject(); // Save current state first
        await renameProjectInIndexedDB(oldName, newName);

        const updated = { ...projects };
        updated[newName] = updated[oldName];
        delete updated[oldName];

        saveToLocalStorage(updated);
        setCurrentProjectName(newName);
    };

    const deleteProject = (name: string) => {
        const updated = { ...projects };
        delete updated[name];
        saveToLocalStorage(updated);
        if (currentProjectName === name) {
            closeProject();
        }
    };

    const saveProject = async () => {
        if (!currentProjectName || !currentProject) return;

        // Save blobs to DB first
        for (const sec of currentProject.sections) {
            for (let i = 0; i < sec.takes.length; i++) {
                if (sec.takes[i].blob) {
                    await saveTakeBlobInIndexedDB(sec.takes[i].blob!, currentProjectName, sec.id, i);
                }
            }
        }

        const projectWithoutBlobs = {
            ...currentProject,
            updatedAt: new Date().toISOString(),
            sections: currentProject.sections.map(s => ({
                ...s,
                takes: s.takes.map(t => ({ filename: t.filename, duration: t.duration, blob: null }))
            }))
        };

        const updated = { ...projects, [currentProjectName]: projectWithoutBlobs };
        saveToLocalStorage(updated);
    };

    const updateProjectTitle = (title: string) => {
        if (!currentProject) return;
        setCurrentProject({ ...currentProject, scriptTitle: title });
    };

    const updateAudioSettings = (settings: Partial<AudioSettings>) => {
        if (!currentProject) return;
        setCurrentProject({ ...currentProject, ...settings } as ProjectData);
    };

    const updateTakeNames = (section: Section, title: string) => {
        const firstWords = section.spokenText.trim().split(/\s+/).slice(0, 3).join('_') || "NoText";
        section.takes.forEach((take, idx) => {
            const letter = String.fromCharCode(97 + idx);
            take.filename = `${section.sectionNumber || "Cue"}-${title.replace(/[^a-z0-9]/gi, '_')}-${letter}-${firstWords.replace(/[^a-z0-9_]/gi, '')}.wav`;
        });
    };

    const addCue = (cueData: Partial<Section> = {}, index?: number) => {
        if (!currentProject) return;
        const newId = Date.now() + Math.floor(Math.random() * 1000); // Simple ID generation
        const newSection: Section = {
            id: newId,
            sectionNumber: cueData.sectionNumber || "",
            spokenText: cueData.spokenText || "",
            gap: cueData.gap !== undefined ? cueData.gap : defaultSectionGap,
            takes: [],
            bestTakeIndex: null
        };
        const updatedSections = [...currentProject.sections];
        if (index === undefined) {
            updatedSections.push(newSection);
        } else {
            updatedSections.splice(index, 0, newSection);
        }
        setCurrentProject({ ...currentProject, sections: updatedSections });
    };

    const updateCue = (id: number, data: Partial<Section>) => {
        if (!currentProject) return;
        const sections = currentProject.sections.map(sec => {
            if (sec.id === id) {
                const updated = { ...sec, ...data };
                updateTakeNames(updated, currentProject.scriptTitle || "UntitledScript");
                return updated;
            }
            return sec;
        });
        setCurrentProject({ ...currentProject, sections });
    };

    const deleteCue = (id: number) => {
        if (!currentProject) return;
        setCurrentProject({ ...currentProject, sections: currentProject.sections.filter(s => s.id !== id) });
    };

    const duplicateCue = (id: number) => {
        if (!currentProject) return;
        const index = currentProject.sections.findIndex(s => s.id === id);
        if (index === -1) return;
        const secToDup = currentProject.sections[index];
        addCue({ sectionNumber: secToDup.sectionNumber, spokenText: secToDup.spokenText, gap: secToDup.gap }, index + 1);
    };

    const reorderCues = (startIndex: number, endIndex: number) => {
        if (!currentProject) return;
        const sections = Array.from(currentProject.sections);
        const [removed] = sections.splice(startIndex, 1);
        sections.splice(endIndex, 0, removed);
        setCurrentProject({ ...currentProject, sections });
    };

    const addTake = (cueId: number, take: Take) => {
        if (!currentProject) return;
        const sections = currentProject.sections.map(sec => {
            if (sec.id === cueId) {
                const takes = [...sec.takes, take];
                const best = takes.length === 1 ? 0 : sec.bestTakeIndex;
                const updated = { ...sec, takes, bestTakeIndex: best };
                updateTakeNames(updated, currentProject.scriptTitle || "UntitledScript");
                return updated;
            }
            return sec;
        });
        setCurrentProject({ ...currentProject, sections });
    };

    const deleteTake = (cueId: number, takeIndex: number) => {
        if (!currentProject) return;
        const sections = currentProject.sections.map(sec => {
            if (sec.id === cueId) {
                const takes = [...sec.takes];
                takes.splice(takeIndex, 1);
                let best = sec.bestTakeIndex;
                if (best === takeIndex) best = null;
                else if (best !== null && best > takeIndex) best--;
                return { ...sec, takes, bestTakeIndex: best };
            }
            return sec;
        });
        setCurrentProject({ ...currentProject, sections });
    };

    const setBestTake = (cueId: number, takeIndex: number) => {
        if (!currentProject) return;
        const sections = currentProject.sections.map(sec => {
            if (sec.id === cueId) {
                return { ...sec, bestTakeIndex: takeIndex };
            }
            return sec;
        });
        setCurrentProject({ ...currentProject, sections });
    };

    return (
        <ProjectContext.Provider value={{
            projects, currentProjectName, currentProject,
            cadenceWPM, setCadenceWPM, mp3Quality, setMp3Quality, defaultSectionGap, setDefaultSectionGap,
            createNewProject, openProject, closeProject, renameProject, deleteProject, saveProject,
            updateProjectTitle, updateAudioSettings,
            addCue, updateCue, deleteCue, duplicateCue, reorderCues,
            addTake, deleteTake, setBestTake
        }}>
            {children}
        </ProjectContext.Provider>
    );
};

export const useProject = () => {
    const context = useContext(ProjectContext);
    if (!context) throw new Error("useProject must be used within ProjectProvider");
    return context;
};
