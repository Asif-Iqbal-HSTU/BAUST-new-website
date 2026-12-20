import { router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, ChevronDown, FileText, ImagePlus, Plus, Trash2, TriangleAlert, UserRound } from 'lucide-react';
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';

import { DEPT_ICONS, deptIcon } from '@/lib/dept-icons';

export interface AlumniAssociation {
    id: number;
    name?: string | null;
    slug?: string | null;
    description?: string | null;
    member_count?: string | null;
    established?: string | null;
    committee_pdf?: string | null;
    is_active?: boolean | number | null;
    activities?: unknown;
    committee?: unknown;
    president?: unknown;
    [k: string]: unknown;
}

interface Person {
    /** Stable key for React; not saved. */
    uid: number;
    role: string;
    name: string;
    designation: string;
    image: string;
    link: string;
    /** Shown only in the member's pop-up on the website. */
    batch: string;
    education: string;
    experience: string;
    message: string;
    file: File | null;
}

interface ActivityPhotoRow {
    uid: number;
    image: string;
    title: string;
    venue: string;
    date: string;
    file: File | null;
}

interface ActivityRow {
    uid: number;
    title: string;
    icon: string;
    description: string;
    photos: ActivityPhotoRow[];
}

const card = 'rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900';
const heading = 'text-lg font-bold text-emerald-800 dark:text-emerald-300';
const input = 'w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none';
const lbl = 'mb-1 block text-xs font-semibold text-neutral-600 dark:text-neutral-400';
const iconBtn = 'rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 disabled:opacity-30 dark:hover:bg-neutral-800';

let nextUid = 1;
const isImageAddress = (v: string) => /^(\/|https?:\/\/)/i.test(v.trim());

/** Stored activities ({title, icon, description}, or older "Title | Icon | Description" lines) as rows. */
const toActivities = (value: unknown): ActivityRow[] =>
    Array.isArray(value)
        ? value.map((a) => {
              const r = typeof a === 'string'
                  ? Object.fromEntries(a.split('|').map((x, i) => [['title', 'icon', 'description'][i] ?? `x${i}`, x.trim()]))
                  : ((a ?? {}) as Record<string, unknown>);
              const photos = Array.isArray(r.photos)
                  ? (r.photos as Record<string, unknown>[]).filter((x) => x && typeof x === 'object' && x.image).map((x) => ({ uid: nextUid++, image: String(x.image), title: String(x.title ?? ''), venue: String(x.venue ?? ''), date: String(x.date ?? ''), file: null }))
                  : [];
              return { uid: nextUid++, title: String(r.title ?? ''), icon: String(r.icon ?? ''), description: String(r.description ?? ''), photos };
          })
        : [];

/** Dropdown that shows the icons themselves; only icons the public pages can draw are offered. */
function IconPicker({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const Current = deptIcon(value);
    const known = value in DEPT_ICONS;

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
    }, [open]);

    return (
        <div ref={ref} className="relative">
            <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open}
                className={`${input} flex items-center justify-between gap-2 text-left`}>
                <span className="flex min-w-0 items-center gap-2">
                    <Current className="h-4 w-4 shrink-0 text-emerald-700" />
                    <span className="truncate">{known ? value : value ? `${value} (not available)` : 'Choose icon'}</span>
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400" />
            </button>
            {open && (
                <div role="listbox" aria-label="Icon" className="absolute left-0 z-30 mt-1 grid max-h-64 w-72 grid-cols-3 gap-1 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-700 dark:bg-neutral-900">
                    {Object.entries(DEPT_ICONS).map(([name, Icon]) => (
                        <button key={name} type="button" role="option" aria-selected={name === value} onClick={() => { onChange(name); setOpen(false); }}
                            className={`flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] leading-tight ${name === value ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200' : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'}`}>
                            <Icon className="h-5 w-5" />
                            <span className="w-full truncate text-center">{name}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

const toPeople = (value: unknown): Person[] =>
    Array.isArray(value)
        ? value.filter((p) => p && typeof p === 'object').map((p) => {
              const r = p as Record<string, unknown>;
              return { uid: nextUid++, role: String(r.role ?? ''), name: String(r.name ?? ''), designation: String(r.designation ?? ''), image: String(r.image ?? ''), link: String(r.link ?? ''), batch: String(r.batch ?? ''), education: String(r.education ?? ''), experience: String(r.experience ?? ''), message: String(r.message ?? ''), file: null };
          })
        : [];

/**
 * The department's alumni association, edited in place on the Alumni tab: its details,
 * and the executive committee as one row per person (role, name, designation, photo).
 * Stored as a department society of type "alumni".
 */
/** What the Alumni tab's Save button asks of each association editor. */
export interface AlumniAssociationHandle {
    /** Adds this association's fields and files to the tab's form under `prefix` (e.g. "associations[0]"). */
    appendTo: (form: FormData, prefix: string) => void;
    /** Why it can't be saved yet, in words for the admin; empty when fine. */
    problems: () => string[];
}

interface Props {
    slug: string;
    association?: AlumniAssociation;
    /** "Dept. of ..., BAUST Saidpur": the President's department unless changed. */
    defaultDepartment: string;
    done: (message: string) => void;
}

const AlumniAssociationEditor = forwardRef<AlumniAssociationHandle, Props>(function AlumniAssociationEditor({ slug, association, defaultDepartment, done }, ref) {
    const [name, setName] = useState(association?.name ?? '');
    const [urlSlug, setUrlSlug] = useState(association?.slug ?? '');
    const [memberCount, setMemberCount] = useState(association?.member_count ?? '');
    const [established, setEstablished] = useState(association?.established ?? '');
    const [description, setDescription] = useState(association?.description ?? '');
    const [activities, setActivities] = useState<ActivityRow[]>(() => toActivities(association?.activities));
    const [visible, setVisible] = useState(association ? association.is_active !== false && association.is_active !== 0 : true);
    const [people, setPeople] = useState<Person[]>(() => toPeople(association?.committee));
    const [president, setPresident] = useState(() => {
        const r = (association?.president && typeof association.president === 'object' ? association.president : {}) as Record<string, unknown>;
        const text = (k: string) => String(r[k] ?? '');
        return {
            name: text('name'),
            batch: text('batch'),
            department: text('department') || defaultDepartment,
            // Cards saved before "current / former" existed had a single designation.
            current_organization: text('current_organization'),
            current_designation: text('current_designation') || text('designation'),
            message: text('message'),
            image: text('image'),
            former: (Array.isArray(r.former) ? (r.former as Record<string, unknown>[]) : [])
                .filter((x) => x && typeof x === 'object')
                .map((x) => ({ uid: nextUid++, organization: String(x.organization ?? ''), designation: String(x.designation ?? '') })),
        };
    });
    const [presidentFile, setPresidentFile] = useState<File | null>(null);
    const presidentPreview = useMemo(() => (presidentFile ? URL.createObjectURL(presidentFile) : null), [presidentFile]);
    useEffect(() => () => { if (presidentPreview) URL.revokeObjectURL(presidentPreview); }, [presidentPreview]);
    const [pdf, setPdf] = useState<File | null>(null);

    const previews = useMemo(() => Object.fromEntries(people.filter((p) => p.file).map((p) => [p.uid, URL.createObjectURL(p.file as File)])), [people]);
    useEffect(() => () => Object.values(previews).forEach((u) => URL.revokeObjectURL(u)), [previews]);

    const patch = (uid: number, change: Partial<Person>) => setPeople((list) => list.map((p) => (p.uid === uid ? { ...p, ...change } : p)));
    const photoPreviews = useMemo(
        () => Object.fromEntries(activities.flatMap((a) => a.photos).filter((ph) => ph.file).map((ph) => [ph.uid, URL.createObjectURL(ph.file as File)])),
        [activities],
    );
    useEffect(() => () => Object.values(photoPreviews).forEach((u) => URL.revokeObjectURL(u)), [photoPreviews]);
    const patchPhotos = (activityUid: number, change: (photos: ActivityPhotoRow[]) => ActivityPhotoRow[]) =>
        setActivities((list) => list.map((a) => (a.uid === activityUid ? { ...a, photos: change(a.photos) } : a)));
    const addPhotos = (activityUid: number, files: FileList | null) => {
        if (!files?.length) return;
        const added = Array.from(files).filter((f) => f.type.startsWith('image/')).map((file) => ({ uid: nextUid++, image: '', title: '', venue: '', date: '', file }));
        patchPhotos(activityUid, (photos) => [...photos, ...added]);
    };

    const patchActivity = (uid: number, change: Partial<ActivityRow>) => setActivities((list) => list.map((a) => (a.uid === uid ? { ...a, ...change } : a)));
    const moveActivity = (i: number, dir: -1 | 1) => setActivities((list) => {
        const j = i + dir;
        if (j < 0 || j >= list.length) return list;
        const next = [...list];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
    });
    const move = (i: number, dir: -1 | 1) => setPeople((list) => {
        const j = i + dir;
        if (j < 0 || j >= list.length) return list;
        const next = [...list];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
    });

    useImperativeHandle(ref, () => ({
        problems: () => (name.trim() ? [] : ['The alumni association needs a name.']),
        appendTo: (form, prefix) => {
            const key = (k: string) => `${prefix}[${k}]`;
            const rows = people.filter((p) => p.name.trim() || p.role.trim());
            if (association) form.append(key('id'), String(association.id));
            form.append(key('type'), 'alumni');
            form.append(key('name'), name);
            form.append(key('slug'), urlSlug ?? '');
            form.append(key('member_count'), memberCount ?? '');
            form.append(key('established'), established ?? '');
            form.append(key('description'), description ?? '');
            form.append(key('is_active'), visible ? '1' : '0');

            const savedActivities = activities.filter((a) => a.title.trim());
            form.append(key('activities'), JSON.stringify(savedActivities.map((a) => ({
                title: a.title.trim(),
                icon: a.icon || null,
                description: a.description.trim() || null,
                photos: a.photos.map((ph) => ({ image: ph.image || null, title: ph.title.trim() || null, venue: ph.venue.trim() || null, date: ph.date || null })),
            }))));
            savedActivities.forEach((a, i) => a.photos.forEach((ph, j) => { if (ph.file) form.append(`${key('activities_photo')}[${i}][${j}]`, ph.file); }));

            // Sent as JSON so names and designations may contain any character.
            form.append(key('committee'), JSON.stringify(rows.map((p) => ({ role: p.role.trim() || null, name: p.name.trim() || null, designation: p.designation.trim() || null, image: p.image.trim() || null, link: /^https?:\/\//i.test(p.link.trim()) ? p.link.trim() : null, batch: p.batch.trim() || null, education: p.education.trim() || null, experience: p.experience.trim() || null, message: p.message.trim() || null }))));
            rows.forEach((p, i) => { if (p.file) form.append(`${key('committee_photo')}[${i}]`, p.file); });

            form.append(key('president'), JSON.stringify(presidentEmpty ? {} : {
                name: president.name.trim(),
                batch: president.batch.trim(),
                department: president.department.trim(),
                current_organization: president.current_organization.trim(),
                current_designation: president.current_designation.trim(),
                message: president.message.trim(),
                image: president.image.trim(),
                former: president.former.filter((f) => f.organization.trim() || f.designation.trim()).map((f) => ({ organization: f.organization.trim(), designation: f.designation.trim() })),
            }));
            if (presidentFile) form.append(key('president_photo'), presidentFile);
            if (pdf) form.append(key('committee_pdf_file'), pdf);
        },
    }));

    const remove = () => {
        if (association && confirm(`Delete “${association.name}” with its committee? This cannot be undone.`)) {
            router.delete(`/admin/departments/${slug}/collection/societies/${association.id}`, { preserveScroll: true, onSuccess: () => done('Alumni association deleted.') });
        }
    };

    const committeePresident = people.find((p) => /^president$/i.test(p.role.trim()) && p.name.trim());
    // The department line is pre-filled, so it doesn't count as "something entered".
    const presidentEmpty = !president.name && !president.batch && !president.current_organization && !president.current_designation
        && !president.message && !president.image && !presidentFile && president.former.every((f) => !f.organization && !f.designation);
    const presidentPhoto = presidentPreview ?? (isImageAddress(president.image) ? president.image : null);
    const clearPresident = () => {
        setPresident({ name: '', batch: '', department: defaultDepartment, current_organization: '', current_designation: '', message: '', image: '', former: [] });
        setPresidentFile(null);
    };
    const patchFormer = (uid: number, change: { organization?: string; designation?: string }) =>
        setPresident((x) => ({ ...x, former: x.former.map((f) => (f.uid === uid ? { ...f, ...change } : f)) }));

    const badPhotos = people.filter((p) => !p.file && p.image.trim() !== '' && !isImageAddress(p.image)).length;

    return (
        <div className="space-y-6">
            <section className={card}>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <h2 className={heading}>Alumni Association</h2>
                    <label className="flex items-center gap-2 text-sm font-medium text-neutral-700 dark:text-neutral-300">
                        <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="h-4 w-4 accent-emerald-600" />
                        Show on the website
                    </label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block sm:col-span-2">
                        <span className={lbl}>Association name *</span>
                        <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. CSE Alumni Association" />
                    </label>
                    <label className="block">
                        <span className={lbl}>Members (e.g. 500+ Members)</span>
                        <input className={input} value={memberCount ?? ''} onChange={(e) => setMemberCount(e.target.value)} />
                    </label>
                    <label className="block">
                        <span className={lbl}>Established (e.g. Est. 2019)</span>
                        <input className={input} value={established ?? ''} onChange={(e) => setEstablished(e.target.value)} />
                    </label>
                    <label className="block sm:col-span-2">
                        <span className={lbl}>About the association</span>
                        <textarea className={input} rows={4} value={description ?? ''} onChange={(e) => setDescription(e.target.value)} />
                    </label>
                    <label className="block">
                        <span className={lbl}>Address name (slug, optional)</span>
                        <input className={input} value={urlSlug ?? ''} onChange={(e) => setUrlSlug(e.target.value)} placeholder="e.g. cse-alumni-association" />
                    </label>
                    <div>
                        <span className={lbl}>Committee / constitution PDF</span>
                        <div className="flex flex-wrap items-center gap-3">
                            <input type="file" accept="application/pdf" onChange={(e) => setPdf(e.target.files?.[0] ?? null)} className="text-xs" />
                            {association?.committee_pdf && !pdf && (
                                <a href={association.committee_pdf} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 underline"><FileText className="h-3.5 w-3.5" /> Current PDF</a>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            <section className={card}>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
                    <h2 className={heading}>President</h2>
                    <div className="flex flex-wrap gap-2">
                        {presidentEmpty && committeePresident && (
                            <button type="button" onClick={() => setPresident((x) => ({ ...x, name: committeePresident.name, current_designation: committeePresident.designation, image: isImageAddress(committeePresident.image) ? committeePresident.image : '' }))} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                                <UserRound className="h-4 w-4" /> Use the committee’s President
                            </button>
                        )}
                        {!presidentEmpty && (
                            <button type="button" onClick={clearPresident} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30">
                                <Trash2 className="h-4 w-4" /> Remove card
                            </button>
                        )}
                    </div>
                </div>
                <p className="mb-4 text-xs text-neutral-500">The “Meet Our President” card beside the introduction at the top of the alumni page. Leave the name empty to show no card.</p>
                <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="flex w-36 shrink-0 flex-col items-center gap-2">
                        <div className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40">
                            {presidentPhoto ? <img src={presidentPhoto} alt="" className="h-full w-full object-cover" /> : <UserRound className="h-12 w-12" />}
                        </div>
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:bg-neutral-900 dark:text-emerald-300">
                            <ImagePlus className="h-4 w-4" /> {presidentPhoto ? 'Change photo' : 'Upload photo'}
                            <input type="file" accept="image/*" className="sr-only" data-field="president-photo" onChange={(e) => setPresidentFile(e.target.files?.[0] ?? null)} />
                        </label>
                        {presidentPhoto && (
                            <button type="button" onClick={() => { setPresidentFile(null); setPresident((x) => ({ ...x, image: '' })); }} className="text-[11px] font-semibold text-red-600 hover:underline">Remove photo</button>
                        )}
                    </div>
                    <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-6">
                        <label className="block sm:col-span-4">
                            <span className={lbl}>Name</span>
                            <input className={input} value={president.name} onChange={(e) => setPresident((x) => ({ ...x, name: e.target.value }))} placeholder="President’s full name" />
                        </label>
                        <label className="block sm:col-span-2">
                            <span className={lbl}>Batch</span>
                            <input className={input} value={president.batch} onChange={(e) => setPresident((x) => ({ ...x, batch: e.target.value }))} placeholder="e.g. 1st" list="president-batches" />
                            <datalist id="president-batches">
                                {['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th', '13th', '14th', '15th', '16th'].map((b) => <option key={b} value={b} />)}
                            </datalist>
                        </label>
                        <label className="block sm:col-span-6">
                            <span className={lbl}>Department</span>
                            <input className={input} value={president.department} onChange={(e) => setPresident((x) => ({ ...x, department: e.target.value }))} placeholder={defaultDepartment} />
                        </label>
                        <label className="block sm:col-span-3">
                            <span className={lbl}>Current designation</span>
                            <input className={input} value={president.current_designation} onChange={(e) => setPresident((x) => ({ ...x, current_designation: e.target.value }))} placeholder="e.g. Senior Software Engineer" />
                        </label>
                        <label className="block sm:col-span-3">
                            <span className={lbl}>Current organization</span>
                            <input className={input} value={president.current_organization} onChange={(e) => setPresident((x) => ({ ...x, current_organization: e.target.value }))} placeholder="e.g. Example Ltd" />
                        </label>
                        <div className="sm:col-span-6" data-block="president-former">
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <span className={`${lbl} mb-0`}>Former positions ({president.former.length})</span>
                                <button type="button" onClick={() => setPresident((x) => ({ ...x, former: [...x.former, { uid: nextUid++, organization: '', designation: '' }] }))} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:bg-neutral-900 dark:text-emerald-300">
                                    <Plus className="h-3.5 w-3.5" /> Add former position
                                </button>
                            </div>
                            {president.former.length > 0 && (
                                <ul className="space-y-2">
                                    {president.former.map((f) => (
                                        <li key={f.uid} className="flex items-center gap-2">
                                            <input className={input} value={f.designation} onChange={(e) => patchFormer(f.uid, { designation: e.target.value })} placeholder="Designation" aria-label="Former designation" />
                                            <input className={input} value={f.organization} onChange={(e) => patchFormer(f.uid, { organization: e.target.value })} placeholder="Organization" aria-label="Former organization" />
                                            <button type="button" className={`${iconBtn} text-red-600`} onClick={() => setPresident((x) => ({ ...x, former: x.former.filter((y) => y.uid !== f.uid) }))} aria-label="Remove former position"><Trash2 className="h-4 w-4" /></button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        <label className="block sm:col-span-6">
                            <span className={lbl}>Message (optional)</span>
                            <textarea className={input} rows={3} value={president.message} onChange={(e) => setPresident((x) => ({ ...x, message: e.target.value }))} placeholder="A few lines from the President to fellow alumni." />
                        </label>
                    </div>
                </div>
            </section>

            <section className={card}>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
                    <h2 className={heading}>Activities <span className="text-sm font-normal text-neutral-400">({activities.length})</span></h2>
                    <button type="button" onClick={() => setActivities((l) => [...l, { uid: nextUid++, title: '', icon: 'Sparkles', description: '', photos: [] }])} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <Plus className="h-4 w-4" /> Add activity
                    </button>
                </div>
                <p className="mb-4 text-xs text-neutral-500">What the association does, shown as cards on the alumni page in this order.</p>

                {activities.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700">No activities yet. Use “Add activity”.</p>
                ) : (
                    <ol className="space-y-3" data-list="activities">
                        {activities.map((a, i) => (
                            <li key={a.uid} className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                                <div className="flex gap-3">
                                    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-3">
                                        <div>
                                            <span className={lbl}>Icon</span>
                                            <IconPicker value={a.icon} onChange={(icon) => patchActivity(a.uid, { icon })} />
                                        </div>
                                        <label className="block sm:col-span-2">
                                            <span className={lbl}>Title</span>
                                            <input className={input} value={a.title} onChange={(e) => patchActivity(a.uid, { title: e.target.value })} placeholder="e.g. Annual Reunion" />
                                        </label>
                                        <label className="block sm:col-span-3">
                                            <span className={lbl}>Description</span>
                                            <input className={input} value={a.description} onChange={(e) => patchActivity(a.uid, { description: e.target.value })} placeholder="e.g. Alumni gather on campus every year." />
                                        </label>
                                        <div className="sm:col-span-3" data-block="activity-photos">
                                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                                <span className={`${lbl} mb-0`}>Photos ({a.photos.length}): shown when a visitor clicks this activity</span>
                                                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:bg-neutral-900 dark:text-emerald-300">
                                                    <ImagePlus className="h-3.5 w-3.5" /> Add photos
                                                    <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addPhotos(a.uid, e.target.files); e.target.value = ''; }} />
                                                </label>
                                            </div>
                                            {a.photos.length > 0 && (
                                                <ul className="space-y-2">
                                                    {a.photos.map((ph) => (
                                                        <li key={ph.uid} className="flex gap-3 rounded-lg bg-neutral-50 p-2 dark:bg-neutral-800/50">
                                                            <img src={photoPreviews[ph.uid] ?? ph.image} alt="" className="h-16 w-24 shrink-0 rounded-md bg-neutral-200 object-cover" />
                                                            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-4">
                                                                <input className={`${input} sm:col-span-4`} value={ph.title} onChange={(e) => patchPhotos(a.uid, (l) => l.map((x) => (x.uid === ph.uid ? { ...x, title: e.target.value } : x)))} placeholder="Photo title" aria-label="Photo title" />
                                                                <input className={`${input} sm:col-span-2`} value={ph.venue} onChange={(e) => patchPhotos(a.uid, (l) => l.map((x) => (x.uid === ph.uid ? { ...x, venue: e.target.value } : x)))} placeholder="Venue (optional)" aria-label="Venue" />
                                                                <input type="date" className={`${input} sm:col-span-2`} value={ph.date} onChange={(e) => patchPhotos(a.uid, (l) => l.map((x) => (x.uid === ph.uid ? { ...x, date: e.target.value } : x)))} aria-label="Date (optional)" />
                                                            </div>
                                                            <button type="button" className={`${iconBtn} self-start text-red-600`} onClick={() => patchPhotos(a.uid, (l) => l.filter((x) => x.uid !== ph.uid))} aria-label="Remove photo"><Trash2 className="h-4 w-4" /></button>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex shrink-0 flex-col items-center gap-1">
                                        <span className="text-xs font-semibold text-neutral-400">{i + 1}</span>
                                        <button type="button" className={iconBtn} disabled={i === 0} onClick={() => moveActivity(i, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
                                        <button type="button" className={iconBtn} disabled={i === activities.length - 1} onClick={() => moveActivity(i, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
                                        <button type="button" className={`${iconBtn} text-red-600`} onClick={() => setActivities((l) => l.filter((x) => x.uid !== a.uid))} aria-label="Remove activity"><Trash2 className="h-4 w-4" /></button>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ol>
                )}
            </section>

            <section className={card}>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
                    <h2 className={heading}>Executive Committee <span className="text-sm font-normal text-neutral-400">({people.length})</span></h2>
                    <button type="button" onClick={() => setPeople((l) => [...l, { uid: nextUid++, role: '', name: '', designation: '', image: '', link: '', batch: '', education: '', experience: '', message: '', file: null }])} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <Plus className="h-4 w-4" /> Add member
                    </button>
                </div>
                <p className="mb-4 text-xs text-neutral-500">One entry per person, shown on the alumni page in this order. Use the arrows to reorder.</p>

                {badPhotos > 1 && (
                    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                        <TriangleAlert className="h-4 w-4 shrink-0" />
                        <span className="min-w-0 flex-1">{badPhotos} members have text in place of a photo, which shows as a broken picture on the website.</span>
                        <button type="button" onClick={() => setPeople((l) => l.map((p) => (!p.file && p.image.trim() !== '' && !isImageAddress(p.image) ? { ...p, image: '' } : p)))} className="font-semibold underline">Clear all {badPhotos}</button>
                    </div>
                )}

                {people.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700">No committee members yet. Use “Add member”.</p>
                ) : (
                    <ol className="space-y-3" data-list="committee">
                        {people.map((p, i) => {
                            const preview = previews[p.uid] ?? (isImageAddress(p.image) ? p.image : null);
                            const badPhoto = !p.file && p.image.trim() !== '' && !isImageAddress(p.image);
                            return (
                                <li key={p.uid} className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                                    <div className="flex gap-3">
                                        <div className="flex w-20 shrink-0 flex-col items-center gap-1.5">
                                            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40">
                                                {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <UserRound className="h-8 w-8" />}
                                            </div>
                                            <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline">
                                                <ImagePlus className="h-3.5 w-3.5" /> {preview ? 'Change' : 'Photo'}
                                                <input type="file" accept="image/*" className="sr-only" onChange={(e) => patch(p.uid, { file: e.target.files?.[0] ?? null })} />
                                            </label>
                                        </div>
                                        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                                            <label className="block">
                                                <span className={lbl}>Role in the committee</span>
                                                <input className={input} value={p.role} onChange={(e) => patch(p.uid, { role: e.target.value })} placeholder="e.g. President" list="alumni-committee-roles" />
                                            </label>
                                            <label className="block">
                                                <span className={lbl}>Name</span>
                                                <input className={input} value={p.name} onChange={(e) => patch(p.uid, { name: e.target.value })} placeholder="Full name" />
                                            </label>
                                            <label className="block sm:col-span-2">
                                                <span className={lbl}>Current position</span>
                                                <input className={input} value={p.designation} onChange={(e) => patch(p.uid, { designation: e.target.value })} placeholder="e.g. Software Engineer, Example Ltd" />
                                            </label>
                                            <label className="block sm:col-span-2">
                                                <span className={lbl}>Profile link (optional)</span>
                                                <input type="url" className={input} value={p.link} onChange={(e) => patch(p.uid, { link: e.target.value })} placeholder="https://www.linkedin.com/in/…" />
                                                {p.link.trim() !== '' && !/^https?:\/\//i.test(p.link.trim()) && <span className="mt-1 block text-[11px] font-semibold text-amber-700">A link must start with https:// (or http://); otherwise it is not saved.</span>}
                                            </label>
                                            <div className="grid gap-3 rounded-lg bg-neutral-50 p-3 sm:col-span-2 sm:grid-cols-2 dark:bg-neutral-800/40" data-block="member-details">
                                                <p className="text-[11px] font-semibold text-neutral-500 sm:col-span-2">More about this member: shown when a visitor clicks them on the website.</p>
                                                <label className="block">
                                                    <span className={lbl}>Batch and year</span>
                                                    <input className={input} value={p.batch} onChange={(e) => patch(p.uid, { batch: e.target.value })} placeholder="e.g. BSc in CSE, BAUST, Batch 1 (2015)" />
                                                </label>
                                                <label className="block">
                                                    <span className={lbl}>Highest education (optional)</span>
                                                    <input className={input} value={p.education} onChange={(e) => patch(p.uid, { education: e.target.value })} placeholder="e.g. MSc in Cyber Security, University of …" />
                                                </label>
                                                <label className="block sm:col-span-2">
                                                    <span className={lbl}>Previous experience (optional, one per line)</span>
                                                    <textarea className={input} rows={2} value={p.experience} onChange={(e) => patch(p.uid, { experience: e.target.value })} placeholder={'e.g. Software Engineer, Example Ltd (2019–2022)'} />
                                                </label>
                                                <label className="block sm:col-span-2">
                                                    <span className={lbl}>Message</span>
                                                    <textarea className={input} rows={2} value={p.message} onChange={(e) => patch(p.uid, { message: e.target.value })} placeholder="A line or two for students and fellow alumni." />
                                                </label>
                                            </div>
                                            {badPhoto && (
                                                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 sm:col-span-2 dark:bg-amber-950/30 dark:text-amber-300">
                                                    <TriangleAlert className="h-4 w-4 shrink-0" />
                                                    <span className="min-w-0 flex-1">The photo is set to “{p.image}”, which is not an image address, so the website shows a broken picture.</span>
                                                    <button type="button" onClick={() => patch(p.uid, { image: '' })} className="font-semibold underline">Clear it</button>
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex shrink-0 flex-col items-center gap-1">
                                            <span className="text-xs font-semibold text-neutral-400">{i + 1}</span>
                                            <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
                                            <button type="button" className={iconBtn} disabled={i === people.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
                                            <button type="button" className={`${iconBtn} text-red-600`} onClick={() => setPeople((l) => l.filter((x) => x.uid !== p.uid))} aria-label="Remove member"><Trash2 className="h-4 w-4" /></button>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                )}
                <datalist id="alumni-committee-roles">
                    {['President', 'Vice President (VP)', 'General Secretary (GS)', 'Joint Secretary', 'Treasurer', 'Organizing Secretary', 'Publication Secretary', 'Executive Member', 'Adviser'].map((r) => <option key={r} value={r} />)}
                </datalist>

                {association && (
                    <div className="mt-5 flex justify-end border-t border-neutral-100 pt-4 dark:border-neutral-800">
                        <button type="button" onClick={remove} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30">
                            <Trash2 className="h-4 w-4" /> Delete this association
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
});

export default AlumniAssociationEditor;
