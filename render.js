document.addEventListener('DOMContentLoaded', async() => {

 

    const textarea =
        document.getElementById('note');

    const titleInput =
        document.getElementById('note-title');

    const saveBtn =
        document.getElementById('save');

    const saveAsBtn =
        document.getElementById('save-as');

    const openFileBtn =
        document.getElementById('open-file');

    const newNoteBtn =
        document.getElementById('new-note');

    const noteList =
        document.getElementById('note-list');

    const statusEl =
        document.getElementById('status');



    let notes = [];

    let currentNoteId = null;

    let lastSavedContent = '';

    let debounceTimer = null;

   
    function renderNoteList() {

        noteList.innerHTML = '';

        // SORT NEWEST FIRST

        notes.sort(
            (a, b) =>
            new Date(b.updatedAt) -
            new Date(a.updatedAt)
        );

        notes.forEach(note => {

            const item =
                document.createElement('div');

            item.className =
                'note-item' +
                (
                    note.id === currentNoteId ?
                    ' active' :
                    ''
                );

            item.innerHTML = `
                <button class="note-item-delete">
                    🗑
                </button>

                <div class="note-item-title">
                    ${note.title || 'Untitled'}
                </div>

                <div class="note-item-date">
                    ${new Date(
                        note.updatedAt
                    ).toLocaleDateString()}
                </div>
            `;

           
            item.addEventListener(
                'click',
                async(e) => {

                    if (
                        e.target.classList.contains(
                            'note-item-delete'
                        )
                    ) return;

                    await switchNote(note.id);

                }
            );

            
            item.querySelector(
                '.note-item-delete'
            ).addEventListener(
                'click',
                async(e) => {

                    e.stopPropagation();

                    await deleteNote(note.id);

                }
            );

            noteList.appendChild(item);

        });

    }


    async function switchNote(id) {

        if (
            textarea.value !== lastSavedContent
        ) {

            const result =
                await window.electronAPI.newNote();

            if (!result.confirmed) return;

        }

        const note =
            notes.find(n => n.id === id);

        if (!note) return;

        currentNoteId = note.id;

        titleInput.value =
            note.title || '';

        textarea.value =
            note.content || '';

        lastSavedContent =
            note.content || '';

        renderNoteList();

    }

    
    async function saveCurrentNote() {

        if (!currentNoteId) return;

        const note = {

            id: currentNoteId,

            title: titleInput.value || 'Untitled',

            content: textarea.value

        };

        await window.electronAPI
            .saveNoteJson(note);

        lastSavedContent =
            textarea.value;

        const index =
            notes.findIndex(
                n => n.id === currentNoteId
            );

        if (index !== -1) {

            notes[index] = {

                ...notes[index],

                ...note,

                updatedAt: new Date().toISOString()

            };

        }

        renderNoteList();

        statusEl.textContent =
            'Saved';

    }

   
    async function deleteNote(id) {

        const confirmed =
            confirm(
                'Are you sure you want to delete this note?'
            );

        if (!confirmed) return;

        await window.electronAPI
            .deleteNote(id);

        notes =
            notes.filter(
                n => n.id !== id
            );

      

        if (currentNoteId === id) {

            currentNoteId = null;

            titleInput.value = '';

            textarea.value = '';

            lastSavedContent = '';

            

            if (notes.length > 0) {

                await switchNote(
                    notes[0].id
                );

            }

        }

        renderNoteList();

        statusEl.textContent =
            'Note deleted';

    }

    

    newNoteBtn.addEventListener(
        'click',
        async() => {

            if (
                textarea.value !==
                lastSavedContent
            ) {

                const result =
                    await window.electronAPI
                    .newNote();

                if (!result.confirmed)
                    return;

            }

            const newNote = {

                id: Date.now().toString(),

                title: 'Untitled',

                content: '',

                createdAt: new Date().toISOString(),

                updatedAt: new Date().toISOString()

            };

            await window.electronAPI
                .saveNoteJson(newNote);

            notes.unshift(newNote);

            currentNoteId =
                newNote.id;

            titleInput.value = '';

            textarea.value = '';

            lastSavedContent = '';

            renderNoteList();

            titleInput.focus();

            statusEl.textContent =
                'New note created';

        }
    );


    saveBtn.addEventListener(
        'click',
        async() => {

            await saveCurrentNote();

            statusEl.textContent =
                'Note saved';

        }
    );

   

    saveAsBtn.addEventListener(
        'click',
        async() => {

            const result =
                await window.electronAPI
                .saveAs(
                    textarea.value
                );

            if (result.success) {

                statusEl.textContent =
                    'Saved As: ' +
                    result.filePath;

            }

        }
    );

   

    openFileBtn.addEventListener(
        'click',
        async() => {

            const result =
                await window.electronAPI
                .openFile();

            if (result.success) {

                textarea.value =
                    result.content;

                statusEl.textContent =
                    'Opened: ' +
                    result.filePath;

            }

        }
    );

  
    textarea.addEventListener(
        'input',
        () => {

            statusEl.textContent =
                'Unsaved changes...';

            clearTimeout(
                debounceTimer
            );

            debounceTimer =
                setTimeout(
                    saveCurrentNote,
                    5000
                );

        }
    );

    titleInput.addEventListener(
        'input',
        () => {

            clearTimeout(
                debounceTimer
            );

            debounceTimer =
                setTimeout(
                    saveCurrentNote,
                    5000
                );

        }
    );

 
    notes =
        await window.electronAPI
        .getNotes();

    if (notes.length > 0) {

        const mostRecent =
            notes.reduce((a, b) =>

                new Date(a.updatedAt) >
                new Date(b.updatedAt)

                ?
                a :
                b

            );

        await switchNote(
            mostRecent.id
        );

    } else {

        newNoteBtn.click();

    }

    renderNoteList();

    
    window.electronAPI.onNewNote(
        async() => {

            newNoteBtn.click();

        }
    );

  

    window.electronAPI.onOpenFile(
        async() => {

            openFileBtn.click();

        }
    );

  

    window.electronAPI.onSave(
        async() => {

            saveBtn.click();

        }
    );



    window.electronAPI.onSaveAs(
        async() => {

            saveAsBtn.click();

        }
    );

});