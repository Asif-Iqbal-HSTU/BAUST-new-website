import { Head, router, useForm } from '@inertiajs/react';
import { Eye, EyeOff, ImagePlus, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import ReorderHandle, { reorderRowClass } from '@/components/reorder-handle';
import { BADGE_CLASSES } from '@/custom_components/VCMessage';
import { useDragReorder } from '@/hooks/use-drag-reorder';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';

interface Slide {
    id: number;
    image: string;
    title: string;
    date_label: string | null;
    category: string | null;
    badge_color: string;
    description: string | null;
    link: string | null;
    order: number;
    is_active: boolean;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Home Page Events', href: '/admin/home-events' },
];

const input = 'w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white';
const label = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-neutral-600 dark:text-neutral-400';

/** How the slide looks on the home page (same styling as VCMessage). */
function Preview({ image, title, date, category, color, description }: { image: string | null; title: string; date: string; category: string; color: string; description: string }) {
    return (
        <div className="relative h-44 w-full overflow-hidden rounded-xl bg-slate-900">
            {image ? <img src={image} alt="" className="h-full w-full object-cover brightness-[0.85]" /> : <div className="flex h-full items-center justify-center text-xs text-slate-400">No image yet</div>}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/40 to-transparent" />
            <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                {category ? <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${BADGE_CLASSES[color] ?? BADGE_CLASSES.emerald}`}>{category}</span> : <span />}
                {date && <span className="rounded-md border border-white/20 bg-black/50 px-2 py-0.5 text-[11px] text-white">{date}</span>}
            </div>
            <div className="absolute bottom-2.5 left-3 right-3 text-white">
                <div className="font-poppins text-base font-bold leading-tight">{title || 'Slide title'}</div>
                {description && <div className="line-clamp-1 text-[11px] text-slate-200">{description}</div>}
            </div>
        </div>
    );
}

function SlideForm({ slide, colors, onDone }: { slide?: Slide; colors: string[]; onDone: () => void }) {
    const { data, setData, post, processing, errors } = useForm({
        title: slide?.title ?? '',
        date_label: slide?.date_label ?? '',
        category: slide?.category ?? '',
        badge_color: slide?.badge_color ?? 'emerald',
        description: slide?.description ?? '',
        link: slide?.link ?? '',
        is_active: slide?.is_active ?? true,
        image_file: null as File | null,
    });
    const preview = useMemo(() => (data.image_file ? URL.createObjectURL(data.image_file) : slide?.image ?? null), [data.image_file, slide?.image]);
    useEffect(() => () => { if (data.image_file && preview) URL.revokeObjectURL(preview); }, [data.image_file, preview]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(slide ? `/admin/home-events/${slide.id}` : '/admin/home-events', { preserveScroll: true, forceFormData: true, onSuccess: onDone });
    };

    return (
        <form onSubmit={submit} className="grid gap-5 rounded-xl border border-emerald-300 bg-emerald-50/40 p-4 md:grid-cols-2 dark:border-emerald-900 dark:bg-emerald-950/20">
            <div className="space-y-3">
                <Preview image={preview} title={data.title} date={data.date_label} category={data.category} color={data.badge_color} description={data.description} />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 dark:bg-neutral-900 dark:text-emerald-300">
                    <ImagePlus className="h-4 w-4" /> {slide ? 'Replace image' : 'Choose image'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setData('image_file', e.target.files?.[0] ?? null)} />
                </label>
                <p className="text-[11px] text-neutral-500">A wide (landscape) photo works best; large images are resized automatically.</p>
                {errors.image_file && <p className="text-xs font-semibold text-red-600">{errors.image_file}</p>}
            </div>
            <div className="space-y-3">
                <div>
                    <label className={label}>Title *</label>
                    <input className={input} value={data.title} onChange={(e) => setData('title', e.target.value)} placeholder="e.g. 19th Academic Council Meeting" />
                    {errors.title && <p className="mt-1 text-xs font-semibold text-red-600">{errors.title}</p>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className={label}>Date</label>
                        <input className={input} value={data.date_label} onChange={(e) => setData('date_label', e.target.value)} placeholder="e.g. August 2026" />
                    </div>
                    <div>
                        <label className={label}>Category</label>
                        <input className={input} value={data.category} onChange={(e) => setData('category', e.target.value)} placeholder="e.g. Academic Council" />
                    </div>
                </div>
                <div>
                    <label className={label}>Category colour</label>
                    <div className="flex flex-wrap gap-2">
                        {colors.map((c) => (
                            <button key={c} type="button" onClick={() => setData('badge_color', c)} aria-label={c} aria-pressed={data.badge_color === c}
                                className={`h-7 w-7 rounded-full ${BADGE_CLASSES[c]} ${data.badge_color === c ? 'ring-2 ring-offset-2 ring-emerald-600 dark:ring-offset-neutral-900' : ''}`} />
                        ))}
                    </div>
                </div>
                <div>
                    <label className={label}>Short description</label>
                    <textarea className={input} rows={2} maxLength={500} value={data.description} onChange={(e) => setData('description', e.target.value)} placeholder="One line shown under the title" />
                </div>
                <div>
                    <label className={label}>Link (optional)</label>
                    <input className={input} value={data.link} onChange={(e) => setData('link', e.target.value)} placeholder="/archive/notices/… or https://…" />
                    {errors.link && <p className="mt-1 text-xs font-semibold text-red-600">{errors.link}</p>}
                </div>
                <label className="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
                    <input type="checkbox" checked={data.is_active} onChange={(e) => setData('is_active', e.target.checked)} className="rounded border-neutral-300 text-emerald-600" />
                    Show on the home page
                </label>
                <div className="flex gap-2 pt-1">
                    <button type="submit" disabled={processing} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">
                        <Save className="h-4 w-4" /> {processing ? 'Saving…' : slide ? 'Save slide' : 'Add slide'}
                    </button>
                    <button type="button" onClick={onDone} className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800">
                        <X className="h-4 w-4" /> Cancel
                    </button>
                </div>
            </div>
        </form>
    );
}

export default function HomeEvents({ slides, colors }: { slides: Slide[]; colors: string[] }) {
    const [adding, setAdding] = useState(false);
    const [editing, setEditing] = useState<number | null>(null);
    const [toast, setToast] = useState<string | null>(null);
    const done = (m?: string) => { setAdding(false); setEditing(null); if (m) { setToast(m); window.setTimeout(() => setToast(null), 2000); } };
    const reorder = useDragReorder(slides, '/admin/home-events/reorder', (m) => done(m));
    const shown = slides.filter((s) => s.is_active).length;

    const toggle = (s: Slide) => router.post(`/admin/home-events/${s.id}/toggle`, {}, { preserveScroll: true, onSuccess: () => done(s.is_active ? 'Hidden.' : 'Shown.') });
    const remove = (s: Slide) => { if (confirm(`Delete the slide “${s.title}”?`)) router.delete(`/admin/home-events/${s.id}`, { preserveScroll: true, onSuccess: () => done('Deleted.') }); };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Home Page Events" />
            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-emerald-800 dark:text-emerald-300">Home Page Events</h1>
                        <p className="mt-1 text-sm text-neutral-500">The “Important Events” slider on the home page. {shown} of {slides.length} slides shown, in this order; drag or use the arrows to reorder. Changes go live immediately.</p>
                    </div>
                    {!adding && (
                        <button onClick={() => { setAdding(true); setEditing(null); }} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
                            <Plus className="h-4 w-4" /> Add slide
                        </button>
                    )}
                </div>
                {toast && <div className="rounded-lg bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">{toast}</div>}

                {adding && <SlideForm colors={colors} onDone={() => done('Slide added.')} />}

                <div className="space-y-3">
                    {reorder.items.map((s, idx) => editing === s.id ? (
                        <SlideForm key={s.id} slide={s} colors={colors} onDone={() => done('Saved.')} />
                    ) : (
                        <div key={s.id} {...reorder.rowProps(idx)}
                            className={`flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-3 sm:flex-row sm:items-center dark:border-neutral-800 dark:bg-neutral-900 ${s.is_active ? '' : 'opacity-60'} ${reorderRowClass(reorder.isDragging(idx), reorder.isOver(idx))}`}>
                            <div className="flex items-center gap-3">
                                <ReorderHandle index={idx} count={reorder.items.length} onUp={() => reorder.moveUp(idx)} onDown={() => reorder.moveDown(idx)} />
                                <img src={s.image} alt="" className="h-16 w-28 shrink-0 rounded-lg object-cover bg-neutral-100" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="truncate font-semibold text-gray-900 dark:text-white">{s.title}</span>
                                    {!s.is_active && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-800">Hidden</span>}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                                    {s.category && <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${BADGE_CLASSES[s.badge_color] ?? BADGE_CLASSES.emerald}`}>{s.category}</span>}
                                    {s.date_label && <span>{s.date_label}</span>}
                                    {s.link && <span className="truncate">→ {s.link}</span>}
                                </div>
                            </div>
                            <div className="flex shrink-0 gap-1.5">
                                <button onClick={() => { setEditing(s.id); setAdding(false); }} className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-semibold hover:bg-neutral-200 dark:bg-neutral-800"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                                <button onClick={() => toggle(s)} title={s.is_active ? 'Hide from the home page' : 'Show on the home page'} className="inline-flex items-center gap-1 rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-semibold hover:bg-neutral-200 dark:bg-neutral-800">
                                    {s.is_active ? <><EyeOff className="h-3.5 w-3.5" /> Hide</> : <><Eye className="h-3.5 w-3.5" /> Show</>}
                                </button>
                                <button onClick={() => remove(s)} className="rounded-lg px-2 py-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30" aria-label="Delete slide"><Trash2 className="h-4 w-4" /></button>
                            </div>
                        </div>
                    ))}
                    {slides.length === 0 && !adding && <p className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500">No slides yet. The home page shows “No events to show right now”.</p>}
                </div>
            </div>
        </AppLayout>
    );
}
