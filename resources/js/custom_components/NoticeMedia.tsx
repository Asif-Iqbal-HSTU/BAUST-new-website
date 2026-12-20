import { ChevronLeft, ChevronRight, Download, FileText, Images, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface NoticeFileItem {
    id: number;
    kind: 'document' | 'photo';
    path: string;
    name: string | null;
    caption: string | null;
    extension: string | null;
    size: number | null;
}

const fmtSize = (bytes: number | null) =>
    !bytes ? '' : bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/**
 * The photo gallery (with captions and a full-screen viewer) and the extra documents
 * of a notice or news/event item. Renders nothing when it has neither.
 */
export default function NoticeMedia({ files = [] }: { files?: NoticeFileItem[] }) {
    const photos = files.filter((f) => f.kind === 'photo');
    const documents = files.filter((f) => f.kind === 'document');
    const [open, setOpen] = useState<number | null>(null);
    const touchX = useRef<number | null>(null);

    const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + photos.length) % photos.length)), [photos.length]);

    useEffect(() => {
        if (open === null) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(null);
            if (e.key === 'ArrowRight') step(1);
            if (e.key === 'ArrowLeft') step(-1);
        };
        document.addEventListener('keydown', onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
        };
    }, [open, step]);

    if (!photos.length && !documents.length) return null;

    const current = open !== null ? photos[open] : null;

    return (
        <div className="not-prose mt-8 space-y-8">
            {photos.length > 0 && (
                <section aria-label="Photos">
                    <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-gray-900">
                        <Images size={18} className="text-emerald-600" /> Photos <span className="text-sm font-normal text-gray-400">({photos.length})</span>
                    </h3>
                    <div className={`grid gap-3 ${photos.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
                        {photos.map((p, i) => (
                            <figure key={p.id} className="group overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
                                <button type="button" onClick={() => setOpen(i)} className="block w-full overflow-hidden bg-gray-100" aria-label={`Open photo ${i + 1}${p.caption ? `: ${p.caption}` : ''}`}>
                                    <img
                                        src={p.path}
                                        alt={p.caption || `Photo ${i + 1}`}
                                        loading="lazy"
                                        decoding="async"
                                        className={`w-full object-cover transition-transform duration-500 group-hover:scale-105 ${photos.length === 1 ? 'max-h-[520px]' : 'aspect-[4/3]'}`}
                                    />
                                </button>
                                {p.caption && <figcaption className="px-3 py-2.5 text-sm leading-relaxed text-gray-700 whitespace-pre-line">{p.caption}</figcaption>}
                            </figure>
                        ))}
                    </div>
                </section>
            )}

            {documents.length > 0 && (
                <section aria-label="Documents">
                    <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-gray-900">
                        <FileText size={18} className="text-emerald-600" /> Documents <span className="text-sm font-normal text-gray-400">({documents.length})</span>
                    </h3>
                    <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-100 bg-white">
                        {documents.map((d) => (
                            <li key={d.id}>
                                <a href={d.path} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-3 hover:bg-emerald-50/50 transition-colors">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[10px] font-bold uppercase text-emerald-700">{d.extension || 'file'}</span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-medium text-gray-900">{d.name || 'Document'}</span>
                                        {d.size ? <span className="text-xs text-gray-500">{fmtSize(d.size)}</span> : null}
                                    </span>
                                    <Download size={18} className="shrink-0 text-emerald-700" />
                                </a>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {current && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Photo viewer"
                    className="fixed inset-0 z-[100] flex flex-col bg-black/95"
                    onClick={() => setOpen(null)}
                    onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
                    onTouchEnd={(e) => {
                        if (touchX.current === null) return;
                        const dx = e.changedTouches[0].clientX - touchX.current;
                        if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
                        touchX.current = null;
                    }}
                >
                    <div className="flex items-center justify-between p-3 text-sm text-white/80">
                        <span>{open! + 1} / {photos.length}</span>
                        <button type="button" onClick={() => setOpen(null)} className="rounded-full p-2 hover:bg-white/10" aria-label="Close"><X size={24} /></button>
                    </div>
                    <div className="relative flex min-h-0 flex-1 items-center justify-center px-2" onClick={(e) => e.stopPropagation()}>
                        {photos.length > 1 && (
                            <button type="button" onClick={() => step(-1)} className="absolute left-2 z-10 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Previous photo"><ChevronLeft size={28} /></button>
                        )}
                        <img src={current.path} alt={current.caption || ''} className="max-h-full max-w-full object-contain" />
                        {photos.length > 1 && (
                            <button type="button" onClick={() => step(1)} className="absolute right-2 z-10 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Next photo"><ChevronRight size={28} /></button>
                        )}
                    </div>
                    {current.caption && (
                        <p className="mx-auto max-w-3xl px-4 pb-5 pt-3 text-center text-sm leading-relaxed text-white/90 whitespace-pre-line" onClick={(e) => e.stopPropagation()}>{current.caption}</p>
                    )}
                </div>
            )}
        </div>
    );
}
