let db: IDBDatabase | null = null;

export async function openAudioDatabase(): Promise<void> {
    if (db) return;
    return new Promise((resolve, reject) => {
        const request = indexedDB.open("starlingRecorderAudio", 1);
        request.onupgradeneeded = (e: IDBVersionChangeEvent) => {
            const target = e.target as IDBOpenDBRequest;
            db = target.result;
            if (!db.objectStoreNames.contains("audioTakes")) {
                db.createObjectStore("audioTakes", { keyPath: "key" });
            }
        };
        request.onsuccess = (e: Event) => {
            const target = e.target as IDBOpenDBRequest;
            db = target.result;
            resolve();
        };
        request.onerror = (e: Event) => {
            reject((e.target as IDBOpenDBRequest).error);
        };
    });
}

export async function saveTakeBlobInIndexedDB(blob: Blob, projectName: string, sectionId: number, takeIndex: number): Promise<void> {
    if (!db) await openAudioDatabase();
    if (!db) throw new Error("Database not initialized");
    return new Promise((resolve, reject) => {
        const key = `${projectName}||${sectionId}||${takeIndex}`;
        const tx = db!.transaction(["audioTakes"], "readwrite");
        const store = tx.objectStore("audioTakes");
        const data = { key, blob };
        const req = store.put(data);
        req.onsuccess = () => resolve();
        req.onerror = (ev: Event) => reject((ev.target as IDBRequest).error);
    });
}

export async function loadTakeBlobFromIndexedDB(projectName: string, sectionId: number, takeIndex: number): Promise<Blob | null> {
    if (!db) await openAudioDatabase();
    if (!db) return null;
    return new Promise((resolve, reject) => {
        const key = `${projectName}||${sectionId}||${takeIndex}`;
        const tx = db!.transaction(["audioTakes"], "readonly");
        const store = tx.objectStore("audioTakes");
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result ? req.result.blob : null);
        req.onerror = (ev: Event) => reject((ev.target as IDBRequest).error);
    });
}

export async function renameProjectInIndexedDB(oldName: string, newName: string): Promise<void> {
    if (!db) await openAudioDatabase();
    if (!db) return;
    return new Promise((resolve, reject) => {
        const tx = db!.transaction(["audioTakes"], "readwrite");
        const store = tx.objectStore("audioTakes");
        const request = store.openCursor();

        request.onsuccess = (event: Event) => {
            const cursor = (event.target as IDBRequest).result as IDBCursorWithValue;
            if (cursor) {
                const record = cursor.value;
                if (record.key.startsWith(oldName + "||")) {
                    const newKey = record.key.replace(oldName + "||", newName + "||");
                    const newRecord = { key: newKey, blob: record.blob };
                    store.delete(record.key);
                    store.put(newRecord);
                }
                cursor.continue();
            }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = (ev: Event) => reject((ev.target as IDBRequest).error);
        tx.onabort = (ev: Event) => reject((ev.target as IDBRequest).error);
    });
}
