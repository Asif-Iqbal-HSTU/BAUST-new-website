import { ArrowDown, ArrowUp, FileText, ImagePlus, Images, Paperclip, Trash2, Undo2 } from 'lucide-react';
import { useEffect, useMemo } from 'react';

/** A file already saved on the notice, as edited in the form. */
export interface ExistingNoticeFile {
    id: number;
    kind: 'document' | 'photo';
    path: string;
    name: string | null;
    caption: string | null;
    extension: string | null;
    size: number | null;
    remove: boolean;
}
export interface NewDocument { file: File; name: string }
export interface NewPhoto { file: File; caption: string }

/** PHP's max_file_uploads on the server (Dockerfile); more in one save would be dropped. */
export const MAX_NEW_FILES = 50;

const card = 'bg-white dark:bg-neutral-900 rounded-2xl border border-gray-300 dark:border-neutral-800 shadow-sm overflow-hidden';
const header = 'px-6 py-4 bg-gray-50/70 dark:bg-neutral-800/60 border-b border-gray-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2';
const input = 'w-full rounded-xl border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-gray-900 dark:text-white px-3 py-2 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20';
const pickBtn = 'inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300';
const iconBtn = 'rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30 dark:hover:bg-neutral-800';

const fmtSize = (b: number | null | undefined) => (!b ? '' : b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

interface Props {
    existing: ExistingNoticeFile[];
    newDocuments: NewDocument[];
    newPhotos: NewPhoto[];
    onExisting: (files: ExistingNoticeFile[]) => void;
    onNewDocuments: (docs: NewDocument[]) => void;
    onNewPhotos: (photos: NewPhoto[]) => void;
    /** News, events and the like: the photo gallery is the main content. */
    isNews: boolean;
    errors: Record<string, string | undefined>;
}

/** "Additional documents" and "Photos" sections of the notice form. */
export default function NoticeFilesEditor({ existing, newDocuments, newPhotos, onExisting, onNewDocuments, onNewPhotos, isNews, errors }: Props) {
    const photoUrls = useMemo(() => newPhotos.map((p) => URL.createObjectURL(p.file)), [newPhotos]);
    useEffect(() => () => photoUrls.forEach((u) => URL.revokeObjectURL(u)), [photoUrls]);

    const existingPhotos = existing.filter((f) => f.kind === 'photo');
    const existingDocs = existing.filter((f) => f.kind === 'document');
    const newCount = newDocuments.length + newPhotos.length;
    const fileErrors = Object.entries(errors).filter(([k, v]) => v && /^(new_documents|new_photos|files)\./.test(k));

    const patch = (id: number, change: Partial<ExistingNoticeFile>) => onExisting(existing.map((f) => (f.id === id ? { ...f, ...change } : f)));
    const movePhoto = (id: number, dir: -1 | 1) => {
        const photos = [...existingPhotos];
        const i = photos.findIndex((p) => p.id === id);
        const j = i + dir;
        if (j < 0 || j >= photos.length) return;
        [photos[i], photos[j]] = [photos[j], photos[i]];
        onExisting([...existingDocs, ...photos]);
    };
    const moveNewPhoto = (i: number, dir: -1 | 1) => {
        const j = i + dir;
        if (j < 0 || j >= newPhotos.length) return;
        const next = [...newPhotos];
        [next[i], next[j]] = [next[j], next[i]];
        onNewPhotos(next);
    };

    const addPhotos = (list: FileList | null) => {
        if (!list?.length) return;
        onNewPhotos([...newPhotos, ...Array.from(list).filter((f) => f.type.startsWith('image/')).map((file) => ({ file, caption: '' }))]);
    };
    const addDocuments = (list: FileList | null) => {
        if (!list?.length) return;
        onNewDocuments([...newDocuments, ...Array.from(list).map((file) => ({ file, name: file.name.replace(/\.[^.]+$/, '') }))]);
    };

    const photosSection = (
        <div className={card}>
            <div className={header}>
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400"><Images className="w-4 h-4" /></div>
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">{isNews ? 'Photo Gallery with Captions' : 'Photos'}</h2>
                </div>
                <span className="text-xs text-gray-400 font-medium">{existingPhotos.filter((p) => !p.remove).length + newPhotos.length} photo(s)</span>
            </div>
            <div className="p-6 space-y-4">
                <p className="text-xs text-gray-500">
                    {isNews
                        ? 'Add the event’s photos and write a short caption for each; they appear as a gallery under the story, in this order.'
                        : 'Photos appear as a gallery under the notice text, each with its caption.'}{' '}
                    Large photos are resized automatically.
                </p>

                {(existingPhotos.length > 0 || newPhotos.length > 0) && (
                    <ul className="space-y-3">
                        {existingPhotos.map((p, i) => (
                            <li key={`e${p.id}`} className={`flex gap-3 rounded-xl border p-3 ${p.remove ? 'border-red-200 bg-red-50/50 opacity-60 dark:border-red-900 dark:bg-red-950/20' : 'border-gray-200 dark:border-neutral-800'}`}>
                                <img src={p.path} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover bg-gray-100" />
                                <div className="min-w-0 flex-1">
                                    <textarea rows={2} value={p.caption ?? ''} disabled={p.remove} onChange={(e) => patch(p.id, { caption: e.target.value })} placeholder="Caption (optional)" className={input} />
                                    {p.remove && <p className="mt-1 text-xs font-semibold text-red-600">Will be removed when you save.</p>}
                                </div>
                                <div className="flex shrink-0 flex-col items-center gap-1">
                                    <button type="button" className={iconBtn} disabled={i === 0 || p.remove} onClick={() => movePhoto(p.id, -1)} aria-label="Move earlier"><ArrowUp className="h-4 w-4" /></button>
                                    <button type="button" className={iconBtn} disabled={i === existingPhotos.length - 1 || p.remove} onClick={() => movePhoto(p.id, 1)} aria-label="Move later"><ArrowDown className="h-4 w-4" /></button>
                                    <button type="button" className={`${iconBtn} ${p.remove ? 'text-emerald-700' : 'text-red-600'}`} onClick={() => patch(p.id, { remove: !p.remove })} aria-label={p.remove ? 'Keep photo' : 'Remove photo'}>
                                        {p.remove ? <Undo2 className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                                    </button>
                                </div>
                            </li>
                        ))}
                        {newPhotos.map((p, i) => (
                            <li key={`n${i}-${p.file.name}`} className="flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-900 dark:bg-emerald-950/20">
                                <img src={photoUrls[i]} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover bg-gray-100" />
                                <div className="min-w-0 flex-1">
                                    <textarea rows={2} value={p.caption} onChange={(e) => onNewPhotos(newPhotos.map((x, k) => (k === i ? { ...x, caption: e.target.value } : x)))} placeholder="Caption (optional)" className={input} />
                                    <p className="mt-1 truncate text-[11px] text-gray-500">New · {p.file.name} · {fmtSize(p.file.size)}</p>
                                    {errors[`new_photos.${i}.file`] && <p className="text-xs font-semibold text-red-500">{errors[`new_photos.${i}.file`]}</p>}
                                </div>
                                <div className="flex shrink-0 flex-col items-center gap-1">
                                    <button type="button" className={iconBtn} disabled={i === 0} onClick={() => moveNewPhoto(i, -1)} aria-label="Move earlier"><ArrowUp className="h-4 w-4" /></button>
                                    <button type="button" className={iconBtn} disabled={i === newPhotos.length - 1} onClick={() => moveNewPhoto(i, 1)} aria-label="Move later"><ArrowDown className="h-4 w-4" /></button>
                                    <button type="button" className={`${iconBtn} text-red-600`} onClick={() => onNewPhotos(newPhotos.filter((_, k) => k !== i))} aria-label="Remove photo"><Trash2 className="h-4 w-4" /></button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <label className={pickBtn}>
                    <ImagePlus className="h-4 w-4" /> Add photos
                    <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addPhotos(e.target.files); e.target.value = ''; }} />
                </label>
            </div>
        </div>
    );

    const documentsSection = (
        <div className={card}>
            <div className={header}>
                <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400"><Paperclip className="w-4 h-4" /></div>
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">Additional Documents</h2>
                </div>
                <span className="text-xs text-gray-400 font-medium">{existingDocs.filter((d) => !d.remove).length + newDocuments.length} document(s)</span>
            </div>
            <div className="p-6 space-y-4">
                <p className="text-xs text-gray-500">More files besides the main attachment: PDF, Word, Excel, PowerPoint, ZIP or images, up to 20 MB each. Give each a clear name; visitors see it in the download list.</p>
                {(existingDocs.length > 0 || newDocuments.length > 0) && (
                    <ul className="space-y-2">
                        {existingDocs.map((d) => (
                            <li key={`e${d.id}`} className={`flex items-center gap-3 rounded-xl border p-3 ${d.remove ? 'border-red-200 bg-red-50/50 opacity-60 dark:border-red-900' : 'border-gray-200 dark:border-neutral-800'}`}>
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[10px] font-bold uppercase text-emerald-700">{d.extension || <FileText className="h-4 w-4" />}</span>
                                <input value={d.name ?? ''} disabled={d.remove} onChange={(e) => patch(d.id, { name: e.target.value })} className={input} aria-label="Document name" />
                                <a href={d.path} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs font-semibold text-emerald-700 hover:underline">Open</a>
                                <button type="button" className={`${iconBtn} ${d.remove ? 'text-emerald-700' : 'text-red-600'}`} onClick={() => patch(d.id, { remove: !d.remove })} aria-label={d.remove ? 'Keep document' : 'Remove document'}>
                                    {d.remove ? <Undo2 className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                                </button>
                            </li>
                        ))}
                        {newDocuments.map((d, i) => (
                            <li key={`n${i}-${d.file.name}`} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 dark:border-emerald-900">
                                <div className="flex items-center gap-3">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[10px] font-bold uppercase text-emerald-700">{d.file.name.split('.').pop()}</span>
                                    <input value={d.name} onChange={(e) => onNewDocuments(newDocuments.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} className={input} aria-label="Document name" />
                                    <button type="button" className={`${iconBtn} text-red-600`} onClick={() => onNewDocuments(newDocuments.filter((_, k) => k !== i))} aria-label="Remove document"><Trash2 className="h-4 w-4" /></button>
                                </div>
                                <p className="mt-1 pl-12 text-[11px] text-gray-500">New · {d.file.name} · {fmtSize(d.file.size)}</p>
                                {errors[`new_documents.${i}.file`] && <p className="pl-12 text-xs font-semibold text-red-500">{errors[`new_documents.${i}.file`]}</p>}
                            </li>
                        ))}
                    </ul>
                )}
                <label className={pickBtn}>
                    <Paperclip className="h-4 w-4" /> Add documents
                    <input type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.csv,.txt,.rtf,.zip,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => { addDocuments(e.target.files); e.target.value = ''; }} />
                </label>
            </div>
        </div>
    );

    return (
        <>
            {/* For news and events the gallery comes first; for notices the documents do. */}
            {isNews ? photosSection : documentsSection}
            {isNews ? documentsSection : photosSection}
            {newCount > MAX_NEW_FILES && (
                <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
                    {newCount} new files selected. Up to {MAX_NEW_FILES} can be uploaded in one save. Please save, then add the rest.
                </p>
            )}
            {fileErrors.length > 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
                    {fileErrors.map(([k, v]) => <p key={k}>{v}</p>)}
                </div>
            )}
        </>
    );
}
