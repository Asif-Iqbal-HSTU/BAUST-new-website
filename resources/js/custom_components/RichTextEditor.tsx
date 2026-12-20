import React, { useEffect, useRef, useState } from 'react';
import {
    Bold,
    Italic,
    Underline,
    Strikethrough,
    Heading2,
    Heading3,
    List,
    ListOrdered,
    Quote,
    Code,
    Link as LinkIcon,
    Unlink,
    RemoveFormatting,
    Undo,
    Redo,
    Eye,
    Code2,
    Table as TableIcon,
    Trash2,
    ImagePlus,
    Loader2
} from 'lucide-react';

const TABLE_MAX_ROWS = 8;
const TABLE_MAX_COLS = 8;

/** The table cell the caret is in, if any (and only inside this editor). */
function cellAtSelection(root: HTMLElement | null): HTMLTableCellElement | null {
    if (!root || typeof window === 'undefined') return null;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    let node: Node | null = sel.getRangeAt(0).startContainer;
    if (node && node.nodeType === Node.TEXT_NODE) node = node.parentNode;
    const cell = (node as HTMLElement | null)?.closest?.('td, th') as HTMLTableCellElement | null;
    return cell && root.contains(cell) ? cell : null;
}

function newCell(tag: 'td' | 'th'): HTMLTableCellElement {
    const c = document.createElement(tag);
    c.innerHTML = '<br>';
    return c;
}

interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    minHeight?: string;
    label?: string;
    helperText?: string;
    error?: string;
    /** Where the Insert image button uploads to (POST `image`, answers `{url}`); no button without it. */
    imageUploadUrl?: string;
}

export default function RichTextEditor({
    value = '',
    onChange,
    placeholder = 'Start typing...',
    minHeight = '180px',
    label,
    helperText,
    error,
    imageUploadUrl
}: RichTextEditorProps) {
    const editorRef = useRef<HTMLDivElement>(null);
    const [isSourceMode, setIsSourceMode] = useState(false);
    const [sourceHtml, setSourceHtml] = useState(value || '');
    const [activeFormats, setActiveFormats] = useState<Record<string, boolean>>({});
    // Tables: the size picker, the hovered size, the selection to insert at, and the current cell.
    const [tablePickerOpen, setTablePickerOpen] = useState(false);
    const [tableHover, setTableHover] = useState<[number, number]>([0, 0]);
    const savedRange = useRef<Range | null>(null);
    const [activeCell, setActiveCell] = useState<HTMLTableCellElement | null>(null);

    // Keep editor content in sync with external value without triggering re-render cursor jumps
    useEffect(() => {
        if (!isSourceMode && editorRef.current) {
            if (editorRef.current.innerHTML !== (value || '')) {
                editorRef.current.innerHTML = value || '';
            }
        }
        setSourceHtml(value || '');
    }, [value, isSourceMode]);

    const updateActiveFormats = () => {
        if (typeof document === 'undefined') return;
        setActiveFormats({
            bold: document.queryCommandState('bold'),
            italic: document.queryCommandState('italic'),
            underline: document.queryCommandState('underline'),
            strikeThrough: document.queryCommandState('strikeThrough'),
            insertUnorderedList: document.queryCommandState('insertUnorderedList'),
            insertOrderedList: document.queryCommandState('insertOrderedList'),
        });
        setActiveCell(cellAtSelection(editorRef.current));
    };

    const openTablePicker = () => {
        const sel = window.getSelection();
        savedRange.current = sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.getRangeAt(0).startContainer)
            ? sel.getRangeAt(0).cloneRange() : null;
        setTableHover([0, 0]);
        setTablePickerOpen((o) => !o);
    };

    const insertTable = (rows: number, cols: number) => {
        setTablePickerOpen(false);
        const editor = editorRef.current;
        if (!editor) return;
        editor.focus();
        const sel = window.getSelection();
        if (sel) {
            sel.removeAllRanges();
            if (savedRange.current) {
                sel.addRange(savedRange.current);
            } else {
                const r = document.createRange();
                r.selectNodeContents(editor);
                r.collapse(false);
                sel.addRange(r);
            }
        }
        const head = `<thead><tr>${Array.from({ length: cols }, (_, i) => `<th>Heading ${i + 1}</th>`).join('')}</tr></thead>`;
        const body = `<tbody>${Array.from({ length: Math.max(rows - 1, 1) }, () => `<tr>${'<td><br></td>'.repeat(cols)}</tr>`).join('')}</tbody>`;
        document.execCommand('insertHTML', false, `<table>${head}${body}</table><p><br></p>`);
        updateContent();
        updateActiveFormats();
    };

    /** Change the table around the current cell, then save. */
    const editTable = (action: 'rowAbove' | 'rowBelow' | 'colLeft' | 'colRight' | 'deleteRow' | 'deleteCol' | 'toggleHeader' | 'deleteTable') => {
        const cell = activeCell ?? cellAtSelection(editorRef.current);
        const row = cell?.parentElement as HTMLTableRowElement | null;
        const table = cell?.closest('table') as HTMLTableElement | null;
        if (!cell || !row || !table) return;
        const col = cell.cellIndex;
        const rows = Array.from(table.rows);

        switch (action) {
            case 'rowAbove':
            case 'rowBelow': {
                const tr = document.createElement('tr');
                // A new row next to the header row goes into the body.
                const inHead = row.parentElement?.tagName === 'THEAD';
                for (let i = 0; i < row.cells.length; i++) tr.appendChild(newCell('td'));
                if (inHead) {
                    const tbody = table.tBodies[0] ?? table.appendChild(document.createElement('tbody'));
                    if (action === 'rowBelow') tbody.insertBefore(tr, tbody.firstChild);
                    else { const thead = row.parentElement!; thead.insertBefore(tr, row); }
                } else {
                    row.parentElement!.insertBefore(tr, action === 'rowAbove' ? row : row.nextSibling);
                }
                break;
            }
            case 'colLeft':
            case 'colRight':
                rows.forEach((r) => {
                    const ref = r.cells[col] ?? null;
                    const c = newCell(r.parentElement?.tagName === 'THEAD' ? 'th' : 'td');
                    r.insertBefore(c, action === 'colLeft' ? ref : ref?.nextSibling ?? null);
                });
                break;
            case 'deleteRow':
                if (rows.length <= 1) { table.remove(); break; }
                row.remove();
                break;
            case 'deleteCol':
                if (row.cells.length <= 1) { table.remove(); break; }
                rows.forEach((r) => r.cells[col]?.remove());
                break;
            case 'toggleHeader': {
                const thead = table.tHead;
                if (thead) {
                    // Turn the header row back into a normal first row.
                    const tbody = table.tBodies[0] ?? table.appendChild(document.createElement('tbody'));
                    Array.from(thead.rows).reverse().forEach((r) => {
                        Array.from(r.cells).forEach((c) => {
                            const td = document.createElement('td');
                            td.innerHTML = c.innerHTML;
                            r.replaceChild(td, c);
                        });
                        tbody.insertBefore(r, tbody.firstChild);
                    });
                    thead.remove();
                } else {
                    const first = rows[0];
                    const newHead = table.createTHead();
                    Array.from(first.cells).forEach((c) => {
                        const th = document.createElement('th');
                        th.innerHTML = c.innerHTML;
                        first.replaceChild(th, c);
                    });
                    newHead.appendChild(first);
                }
                break;
            }
            case 'deleteTable':
                table.remove();
                break;
        }
        // Tidy up empty sections left behind.
        if (table.isConnected) {
            Array.from(table.querySelectorAll('thead, tbody')).forEach((sec) => { if (!sec.querySelector('tr')) sec.remove(); });
            if (!table.querySelector('tr')) table.remove();
        }
        updateContent();
        setActiveCell(cellAtSelection(editorRef.current));
    };

    const exec = (command: string, value: string | undefined = undefined) => {
        if (editorRef.current) {
            editorRef.current.focus();
        }
        document.execCommand(command, false, value);
        updateContent();
        updateActiveFormats();
    };

    const updateContent = () => {
        if (editorRef.current) {
            const html = editorRef.current.innerHTML;
            // Clean empty paragraphs or break tags
            const cleaned = html === '<p><br></p>' || html === '<br>' ? '' : html;
            setSourceHtml(cleaned);
            onChange(cleaned);
        }
    };

    const handleInput = () => {
        updateContent();
        updateActiveFormats();
    };

    const handleKeyUp = () => {
        updateActiveFormats();
    };

    const handleMouseUp = () => {
        updateActiveFormats();
    };

    const handleSourceChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        setSourceHtml(val);
        onChange(val);
    };

    const toggleSourceMode = () => {
        if (isSourceMode) {
            // Switching back to visual
            setIsSourceMode(false);
            setTimeout(() => {
                if (editorRef.current) {
                    editorRef.current.innerHTML = sourceHtml;
                }
            }, 0);
        } else {
            // Switching to source
            if (editorRef.current) {
                setSourceHtml(editorRef.current.innerHTML);
            }
            setIsSourceMode(true);
        }
    };

    // Images: remember where the caret was while the file picker is open, upload, insert there.
    const imageInputRef = useRef<HTMLInputElement>(null);
    const savedRangeRef = useRef<Range | null>(null);
    const [uploadingImage, setUploadingImage] = useState(false);

    const pickImage = () => {
        const sel = window.getSelection();
        savedRangeRef.current = sel && sel.rangeCount && editorRef.current?.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
        imageInputRef.current?.click();
    };

    const uploadImage = async (file: File | undefined) => {
        if (!file || !imageUploadUrl) return;
        setUploadingImage(true);
        try {
            const body = new FormData();
            body.append('image', file);
            const xsrf = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.split('=')[1];
            const res = await fetch(imageUploadUrl, {
                method: 'POST',
                body,
                credentials: 'same-origin',
                headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(xsrf ? { 'X-XSRF-TOKEN': decodeURIComponent(xsrf) } : {}) },
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok || !json.url) {
                alert(json?.errors?.image?.[0] || json?.message || 'The image could not be uploaded.');
                return;
            }
            const alt = (prompt('Short description of the image (for screen readers and search engines, optional):') || '').trim();
            const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
            editorRef.current?.focus();
            const sel = window.getSelection();
            if (savedRangeRef.current && sel) {
                sel.removeAllRanges();
                sel.addRange(savedRangeRef.current);
            }
            exec('insertHTML', `<img src="${esc(json.url)}" alt="${esc(alt)}"><p><br></p>`);
        } catch {
            alert('The image could not be uploaded. Please check your connection and try again.');
        } finally {
            setUploadingImage(false);
            if (imageInputRef.current) imageInputRef.current.value = '';
        }
    };

    const insertLink = () => {
        const url = prompt('Enter URL (e.g. https://example.com):');
        if (url) {
            const validUrl = url.startsWith('http://') || url.startsWith('https://') || url.startsWith('mailto:')
                ? url
                : `https://${url}`;
            exec('createLink', validUrl);
        }
    };

    // Calculate word & character counts
    const getStats = () => {
        const text = (sourceHtml || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        const chars = text.length;
        const words = text ? text.split(' ').length : 0;
        return { chars, words };
    };

    const { chars, words } = getStats();

    return (
        <div className="w-full flex flex-col space-y-1.5">
            {label && (
                <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                        {label}
                    </label>
                    <button
                        type="button"
                        onClick={toggleSourceMode}
                        className={`text-[11px] font-semibold flex items-center gap-1 px-2 py-0.5 rounded transition-colors ${
                            isSourceMode
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'text-gray-500 hover:text-emerald-600 hover:bg-gray-100 dark:hover:bg-neutral-800'
                        }`}
                        title={isSourceMode ? 'Switch to Visual WYSIWYG Editor' : 'Switch to HTML Code Mode'}
                    >
                        {isSourceMode ? (
                            <>
                                <Eye className="w-3 h-3" />
                                <span>Visual View</span>
                            </>
                        ) : (
                            <>
                                <Code2 className="w-3 h-3" />
                                <span>HTML Source</span>
                            </>
                        )}
                    </button>
                </div>
            )}

            <div
                className={`
                    w-full rounded-xl border overflow-visible transition-all duration-200 bg-white dark:bg-neutral-900 shadow-sm
                    ${error 
                        ? 'border-red-400 dark:border-red-600 ring-1 ring-red-400' 
                        : 'border-gray-300 dark:border-neutral-700 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20'
                    }
                `}
            >
                {/* Toolbar */}
                <div className="flex flex-wrap items-center gap-0.5 p-1.5 rounded-t-xl bg-gray-50/90 dark:bg-neutral-800/90 border-b border-gray-200 dark:border-neutral-700 select-none">
                    <button
                        type="button"
                        onClick={() => exec('bold')}
                        disabled={isSourceMode}
                        className={`p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                            activeFormats.bold ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shadow-xs' : ''
                        }`}
                        title="Bold (Ctrl+B)"
                    >
                        <Bold className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => exec('italic')}
                        disabled={isSourceMode}
                        className={`p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                            activeFormats.italic ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shadow-xs' : ''
                        }`}
                        title="Italic (Ctrl+I)"
                    >
                        <Italic className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => exec('underline')}
                        disabled={isSourceMode}
                        className={`p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                            activeFormats.underline ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shadow-xs' : ''
                        }`}
                        title="Underline (Ctrl+U)"
                    >
                        <Underline className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => exec('strikeThrough')}
                        disabled={isSourceMode}
                        className={`p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                            activeFormats.strikeThrough ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shadow-xs' : ''
                        }`}
                        title="Strikethrough"
                    >
                        <Strikethrough className="w-4 h-4" />
                    </button>

                    <div className="w-px h-5 bg-gray-300 dark:bg-neutral-700 mx-1" />

                    <button
                        type="button"
                        onClick={() => exec('formatBlock', '<h2>')}
                        disabled={isSourceMode}
                        className="p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        title="Heading 2"
                    >
                        <Heading2 className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => exec('formatBlock', '<h3>')}
                        disabled={isSourceMode}
                        className="p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        title="Heading 3"
                    >
                        <Heading3 className="w-4 h-4" />
                    </button>

                    <div className="w-px h-5 bg-gray-300 dark:bg-neutral-700 mx-1" />

                    <button
                        type="button"
                        onClick={() => exec('insertUnorderedList')}
                        disabled={isSourceMode}
                        className={`p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                            activeFormats.insertUnorderedList ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shadow-xs' : ''
                        }`}
                        title="Bullet List"
                    >
                        <List className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => exec('insertOrderedList')}
                        disabled={isSourceMode}
                        className={`p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                            activeFormats.insertOrderedList ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shadow-xs' : ''
                        }`}
                        title="Numbered List"
                    >
                        <ListOrdered className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => exec('formatBlock', '<blockquote>')}
                        disabled={isSourceMode}
                        className="p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        title="Blockquote"
                    >
                        <Quote className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => exec('formatBlock', '<pre>')}
                        disabled={isSourceMode}
                        className="p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        title="Code Block"
                    >
                        <Code className="w-4 h-4" />
                    </button>

                    {/* Table: pick a size from the grid */}
                    <div className="relative">
                        <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={openTablePicker}
                            disabled={isSourceMode}
                            aria-expanded={tablePickerOpen}
                            className={`p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none ${
                                tablePickerOpen || activeCell ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shadow-xs' : ''
                            }`}
                            title="Insert Table"
                        >
                            <TableIcon className="w-4 h-4" />
                        </button>
                        {tablePickerOpen && (
                            <div
                                className="absolute left-0 top-full mt-1 z-30 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 p-2.5 shadow-xl"
                                onMouseDown={(e) => e.preventDefault()}
                                onMouseLeave={() => setTableHover([0, 0])}
                            >
                                <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${TABLE_MAX_COLS}, 1.1rem)` }}>
                                    {Array.from({ length: TABLE_MAX_ROWS * TABLE_MAX_COLS }, (_, i) => {
                                        const r = Math.floor(i / TABLE_MAX_COLS) + 1;
                                        const c = (i % TABLE_MAX_COLS) + 1;
                                        const on = r <= tableHover[0] && c <= tableHover[1];
                                        return (
                                            <button
                                                key={i}
                                                type="button"
                                                onMouseEnter={() => setTableHover([r, c])}
                                                onFocus={() => setTableHover([r, c])}
                                                onClick={() => insertTable(r, c)}
                                                aria-label={`${r} by ${c} table`}
                                                className={`w-[1.1rem] h-[1.1rem] rounded-[3px] border ${on ? 'bg-emerald-500 border-emerald-600' : 'bg-gray-50 dark:bg-neutral-800 border-gray-300 dark:border-neutral-600'}`}
                                            />
                                        );
                                    })}
                                </div>
                                <p className="mt-1.5 text-center text-[11px] font-semibold text-gray-500">
                                    {tableHover[0] ? `${tableHover[0]} × ${tableHover[1]} table (first row = headings)` : 'Choose table size'}
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="w-px h-5 bg-gray-300 dark:bg-neutral-700 mx-1" />

                    {imageUploadUrl && (
                        <>
                            <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={pickImage}
                                disabled={isSourceMode || uploadingImage}
                                className="p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                                title={uploadingImage ? 'Uploading image…' : 'Insert Image'}
                            >
                                {uploadingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
                            </button>
                            <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadImage(e.target.files?.[0])} />
                        </>
                    )}
                    <button
                        type="button"
                        onClick={insertLink}
                        disabled={isSourceMode}
                        className="p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        title="Insert Link"
                    >
                        <LinkIcon className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => exec('unlink')}
                        disabled={isSourceMode}
                        className="p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        title="Remove Link"
                    >
                        <Unlink className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => exec('removeFormat')}
                        disabled={isSourceMode}
                        className="p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        title="Clear Formatting"
                    >
                        <RemoveFormatting className="w-4 h-4" />
                    </button>

                    <div className="w-px h-5 bg-gray-300 dark:bg-neutral-700 mx-1" />

                    <button
                        type="button"
                        onClick={() => exec('undo')}
                        disabled={isSourceMode}
                        className="p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        title="Undo (Ctrl+Z)"
                    >
                        <Undo className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => exec('redo')}
                        disabled={isSourceMode}
                        className="p-1.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        title="Redo (Ctrl+Y)"
                    >
                        <Redo className="w-4 h-4" />
                    </button>
                </div>

                {/* Table tools: shown while the caret is inside a table */}
                {!isSourceMode && activeCell && (
                    <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 bg-emerald-50/80 dark:bg-emerald-950/30 border-b border-emerald-100 dark:border-emerald-900 text-[11.5px] select-none" onMouseDown={(e) => e.preventDefault()}>
                        <span className="font-bold text-emerald-800 dark:text-emerald-300 mr-1 inline-flex items-center gap-1"><TableIcon className="w-3.5 h-3.5" /> Table:</span>
                        {([
                            ['rowAbove', '+ Row above'],
                            ['rowBelow', '+ Row below'],
                            ['colLeft', '+ Column left'],
                            ['colRight', '+ Column right'],
                            ['deleteRow', '− Row'],
                            ['deleteCol', '− Column'],
                            ['toggleHeader', 'Heading row on/off'],
                        ] as const).map(([action, label]) => (
                            <button key={action} type="button" onClick={() => editTable(action)}
                                className="rounded-md border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-neutral-900 px-2 py-1 font-semibold text-gray-700 dark:text-gray-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50">
                                {label}
                            </button>
                        ))}
                        <button type="button" onClick={() => editTable('deleteTable')}
                            className="ml-auto inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white dark:bg-neutral-900 px-2 py-1 font-semibold text-rose-700 hover:bg-rose-50">
                            <Trash2 className="w-3.5 h-3.5" /> Delete table
                        </button>
                    </div>
                )}

                {/* Editor Content Area */}
                {isSourceMode ? (
                    <textarea
                        value={sourceHtml}
                        onChange={handleSourceChange}
                        style={{ minHeight }}
                        className="w-full p-4 font-mono text-xs text-gray-800 dark:text-gray-200 bg-gray-50/50 dark:bg-neutral-950 focus:outline-none resize-y"
                        placeholder="Enter or paste raw HTML code here..."
                    />
                ) : (
                    <div
                        ref={editorRef}
                        contentEditable
                        onInput={handleInput}
                        onKeyUp={handleKeyUp}
                        onMouseUp={handleMouseUp}
                        style={{ minHeight }}
                        data-placeholder={placeholder}
                        className="rich-content p-4 text-sm text-gray-800 dark:text-gray-100 focus:outline-none overflow-y-auto font-sans leading-relaxed
                            [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-gray-900 dark:[&_h2]:text-white [&_h2]:my-2
                            [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-gray-900 dark:[&_h3]:text-white [&_h3]:my-2
                            [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2
                            [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2
                            [&_li]:my-0.5
                            [&_blockquote]:border-l-4 [&_blockquote]:border-emerald-500 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:my-2 [&_blockquote]:text-gray-600 dark:[&_blockquote]:text-gray-300
                            [&_pre]:bg-gray-100 dark:[&_pre]:bg-neutral-800 [&_pre]:p-2.5 [&_pre]:rounded-lg [&_pre]:font-mono [&_pre]:text-xs [&_pre]:my-2
                            [&_a]:text-emerald-600 [&_a]:underline
                            [&_table]:w-full [&_table]:border-collapse [&_table]:my-3
                            [&_th]:border [&_th]:border-gray-300 [&_th]:bg-emerald-50 [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold
                            [&_td]:border [&_td]:border-gray-300 [&_td]:px-2.5 [&_td]:py-1.5 [&_td]:align-top
                            dark:[&_th]:border-neutral-600 dark:[&_td]:border-neutral-600 dark:[&_th]:bg-emerald-950/40
                            empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 empty:before:pointer-events-none"
                    />
                )}

                {/* Footer Bar with Stats */}
                <div className="flex items-center justify-between px-3 py-1.5 rounded-b-xl text-[11px] text-gray-400 border-t border-gray-100 dark:border-neutral-800 bg-gray-50/40 dark:bg-neutral-950/40">
                    <span className="font-medium">
                        {isSourceMode ? 'HTML Source Mode' : 'WYSIWYG Rich Editor'}
                    </span>
                    <span className="space-x-2 font-mono">
                        <span>{words} words</span>
                        <span>•</span>
                        <span>{chars} chars</span>
                    </span>
                </div>
            </div>

            {helperText && !error && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{helperText}</p>
            )}
            {error && (
                <p className="text-xs text-red-500 font-semibold">{error}</p>
            )}
        </div>
    );
}
