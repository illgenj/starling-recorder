import React, { useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { SectionCard } from './components/SectionCard';
import { useProject } from './context/ProjectContext';
import { exportCombinedMp3, exportSeparateFiles, exportSeparateAsZip, exportScriptTxt } from './utils/export';

function App() {
  const { currentProjectName, currentProject, addCue, mp3Quality } = useProject();
  const [theme, setTheme] = React.useState<'dark' | 'light'>('dark');
  const [projectPreviewAudio, setProjectPreviewAudio] = React.useState<string>('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Combine preview audio dynamically
  useEffect(() => {
    let active = true;
    if (currentProject && currentProject.sections.length > 0) {
      const bestTakes = currentProject.sections.filter(s =>
        (s.takes.length === 1 && s.takes[0].blob) ||
        (s.takes.length > 1 && s.bestTakeIndex !== null && s.takes[s.bestTakeIndex].blob)
      );

      if (bestTakes.length === 0) {
        setProjectPreviewAudio('');
        return;
      }

      // We just need a simple URL. `getTakePlaybackBlobUrl` returns a preview string, but we want all together.
      // Easiest is to import `combineBestTakes` from export logic and generate a wav object URL.
      import('./utils/export').then(({ combineBestTakes }) => {
        combineBestTakes(currentProject.sections, currentProject, false, mp3Quality).then(blob => {
          if (active && blob) {
            setProjectPreviewAudio(URL.createObjectURL(blob));
          }
        });
      });
    } else {
      setProjectPreviewAudio('');
    }

    return () => { active = false; };
  }, [currentProject, mp3Quality]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const handleExportCombined = () => {
    if (currentProject) exportCombinedMp3(currentProject.sections, currentProject, currentProject.scriptTitle, mp3Quality);
  };

  const handleExportSeparate = () => {
    if (currentProject) exportSeparateFiles(currentProject.sections, currentProject, mp3Quality);
  };

  const handleExportZip = () => {
    if (currentProject) exportSeparateAsZip(currentProject.sections, currentProject, currentProject.scriptTitle, mp3Quality);
  };

  const handleExportScript = () => {
    if (currentProject) exportScriptTxt(currentProject.sections, currentProject.scriptTitle);
  };

  return (
    <div className="app-container">
      <Sidebar />

      <main className="main-content">
        <header className="header">
          <div className="flex align-center gap-4">
            <h2 className="text-lg font-semibold truncate max-w-sm">
              {currentProjectName || "No Project Selected"}
            </h2>
            {projectPreviewAudio && (
              <audio controls src={projectPreviewAudio} className="h-8 max-w-[200px]" title="Project Preview" />
            )}
          </div>

          <div className="top-bar-controls">
            <button onClick={toggleTheme} className="btn" title="Toggle Light/Dark Mode">
              {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
            </button>

            {currentProject && (
              <div className="flex gap-2">
                <button className="btn btn-primary" onClick={handleExportCombined} title="Export Combined MP3">Combined MP3</button>
                <button className="btn btn-primary" onClick={handleExportSeparate} title="Export Separate Files">Separate MP3</button>
                <button className="btn btn-primary" onClick={handleExportZip} title="Export ZIP">ZIP</button>
                <button className="btn" onClick={handleExportScript} title="Export Script .txt">.txt</button>
              </div>
            )}
          </div>
        </header>

        <div className="content-inner pb-24">
          {!currentProject ? (
            <div className="flex align-center justify-center h-full">
              <p className="text-secondary">Please create or select a project to begin.</p>
            </div>
          ) : (
            <>
              <div className="mb-4 text-center">
                <button className="text-primary hover-underline font-semibold" onClick={() => addCue({}, 0)}>+ Insert Cue 1</button>
              </div>

              {currentProject.sections.map((sec, index) => (
                <React.Fragment key={sec.id}>
                  <SectionCard section={sec} />
                  <div className="mb-4 text-center">
                    <button className="text-primary hover-underline font-semibold" onClick={() => addCue({}, index + 1)}>+ Add Cue {index + 2}</button>
                  </div>
                </React.Fragment>
              ))}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
