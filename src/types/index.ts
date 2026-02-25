import { AudioSettings } from '../utils/audioEffects';

export interface Take {
    filename: string;
    blob: Blob | null;
    duration: number;
}

export interface Section {
    id: number;
    sectionNumber: string;
    spokenText: string;
    gap: number;
    takes: Take[];
    bestTakeIndex: number | null;
}

export interface ProjectData extends AudioSettings {
    scriptTitle: string;
    sections: Section[];
    updatedAt: string;
}

export interface ProjectsMap {
    [projectName: string]: ProjectData;
}
