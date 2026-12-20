import { router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, CircleCheck, ImagePlus, Loader2, Plus, Save, Trash2, TriangleAlert, UserRound } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import AlumniAssociationEditor, { type AlumniAssociation, type AlumniAssociationHandle } from '@/components/admin/alumni-association-editor';

interface Item { id: number; [k: string]: unknown }

interface AlumnusRow {
    uid: number;
    id: number | null;
    type: string;
    name: string;
    batch: string;
    passing_year: string;
    designation: string;
    organization: string;
    image: string;
    is_active: boolean;
    file: File | null;
}

interface Props {
    dept: { slug: string; name: string; page_texts?: Record<string, string> | null };
    /** This tab's page-text keys, with each one's default text and label. */
    textKeys: string[];
    textDefaults: Record<string, string>;
    textLabels: Record<string, string>;
    associations: Item[];
    alumni: Item[];
}

type Result = { ok: true } | { ok: false; title: string; messages: string[] };

const card = 'rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900';
const heading = 'text-lg font-bold text-emerald-800 dark:text-emerald-300';
const input = 'w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none';
const lbl = 'mb-1 block text-xs font-semibold text-neutral-600 dark:text-neutral-400';
const iconBtn = 'rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 disabled:opacity-30 dark:hover:bg-neutral-800';
const addBtn = 'inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300';

let nextUid = 1;
const isImageAddress = (v: string) => /^(\/|https?:\/\/)/i.test(v.trim());

/** "Department of Computer Science and Engineering" -> "Dept. of Computer Science and Engineering, BAUST Saidpur". */
const defaultDepartmentLine = (name: string) => `${/^department of /i.test(name) ? name.replace(/^department of /i, 'Dept. of ') : name}, BAUST Saidpur`;

/** Turns the server's answer to a failed save into words for the admin. */
async function describeFailure(res: Response): Promise<{ title: string; messages: string[] }> {
    const body = await res.json().catch(() => null);
    if (res.status === 422 && body?.errors) {
        return { title: 'Some details need fixing', messages: [...new Set(Object.values(body.errors as Record<string, string[]>).flat())] };
    }
    if (res.status === 419) return { title: 'Your session has expired', messages: ['Reload the page, sign in again, and save once more. Nothing was changed.'] };
    if (res.status === 413) return { title: 'The upload is too large', messages: ['Too many or too large photos in one save. Remove some, save, then add the rest. Nothing was changed.'] };
    if (res.status === 403) return { title: 'Not allowed', messages: ['Your account cannot edit this department.'] };
    return { title: 'Saving failed', messages: [`The server could not save your changes (error ${res.status}). Nothing was changed. Please try again; if it keeps happening, report it.`] };
}

function ResultModal({ result, onClose }: { result: Result; onClose: () => void }) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter') onClose(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <div role="alertdialog" aria-modal="true" aria-label={result.ok ? 'Saved' : result.title} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-neutral-900" onClick={(e) => e.stopPropagation()}>
                <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${result.ok ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                    {result.ok ? <CircleCheck className="h-8 w-8" /> : <TriangleAlert className="h-8 w-8" />}
                </div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{result.ok ? 'Saved successfully' : result.title}</h2>
                {result.ok ? (
                    <p className="mt-1 text-sm text-neutral-500">Your changes to the alumni page are live on the website.</p>
                ) : (
                    <ul className="mt-2 space-y-1 text-left text-sm text-neutral-600 dark:text-neutral-300">
                        {result.messages.map((m) => <li key={m} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />{m}</li>)}
                    </ul>
                )}
                <button type="button" autoFocus onClick={onClose} className={`mt-5 inline-flex min-w-24 justify-center rounded-lg px-5 py-2.5 text-sm font-semibold text-white ${result.ok ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-neutral-800 hover:bg-neutral-900'}`}>OK</button>
            </div>
        </div>
    );
}

/** Everything on the Alumni tab, with its own state; remounted (fresh from the saved data) after each save. */
function AlumniTabForm({ dept, textKeys, textDefaults, textLabels, associations, alumni, saving, onSave }: Props & { saving: boolean; onSave: (build: () => FormData | string[]) => void }) {
    const [texts, setTexts] = useState<Record<string, string>>(() => Object.fromEntries(textKeys.map((k) => [k, dept.page_texts?.[k] || textDefaults[k] || ''])));
    const [rows, setRows] = useState<AlumnusRow[]>(() => alumni.map((a) => ({
        uid: nextUid++, id: a.id, type: String(a.type ?? 'job_holder'), name: String(a.name ?? ''), batch: String(a.batch ?? ''), passing_year: String(a.passing_year ?? ''),
        designation: String(a.designation ?? ''), organization: String(a.organization ?? ''), image: String(a.image ?? ''), is_active: a.is_active !== false && a.is_active !== 0, file: null,
    })));
    const editors = useRef<(AlumniAssociationHandle | null)[]>([]);
    const list = associations.length ? associations : [undefined];

    const previews = useMemo(() => Object.fromEntries(rows.filter((r) => r.file).map((r) => [r.uid, URL.createObjectURL(r.file as File)])), [rows]);
    useEffect(() => () => Object.values(previews).forEach((u) => URL.revokeObjectURL(u)), [previews]);

    const patch = (uid: number, change: Partial<AlumnusRow>) => setRows((l) => l.map((r) => (r.uid === uid ? { ...r, ...change } : r)));
    const move = (i: number, dir: -1 | 1) => setRows((l) => {
        const j = i + dir;
        if (j < 0 || j >= l.length) return l;
        const next = [...l];
        [next[i], next[j]] = [next[j], next[i]];
        return next;
    });

    /** The whole tab as one form, or the reasons it can't be saved yet. */
    const build = (): FormData | string[] => {
        const problems = editors.current.flatMap((e) => e?.problems() ?? []);
        rows.forEach((r, i) => { if (!r.name.trim()) problems.push(`Alumnus ${i + 1} in “Alumni Information” needs a name (or remove the row).`); });
        if (problems.length) return problems;

        const form = new FormData();
        textKeys.forEach((k) => form.append(`page_texts[${k}]`, texts[k] ?? ''));
        editors.current.forEach((e, i) => e?.appendTo(form, `associations[${i}]`));
        form.append('alumni', JSON.stringify(rows.map((r) => ({
            id: r.id, type: r.type, name: r.name.trim(), batch: r.batch.trim(), passing_year: r.passing_year.trim(),
            designation: r.designation.trim(), organization: r.organization.trim(), image: isImageAddress(r.image) ? r.image.trim() : '', is_active: r.is_active,
        }))));
        rows.forEach((r, i) => { if (r.file) form.append(`alumni_photo[${i}]`, r.file); });
        return form;
    };

    return (
        <div className="space-y-6 pb-24">
            {textKeys.length > 0 && (
                <section className={card}>
                    <h2 className={`${heading} mb-2`}>Texts on this page of the website</h2>
                    <p className="mb-4 text-sm text-neutral-500">These are the texts currently shown on the website. Edit a box to change it; clear a box to go back to the original text.</p>
                    <div className="grid gap-4">
                        {textKeys.map((k) => (
                            <label key={k} className="block">
                                <span className={lbl}>
                                    {textLabels[k] ?? k}
                                    {dept.page_texts?.[k] ? <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">Edited</span> : null}
                                </span>
                                <textarea className={input} rows={3} value={texts[k] ?? ''} onChange={(e) => setTexts((t) => ({ ...t, [k]: e.target.value }))} placeholder={textDefaults[k] ? undefined : 'Not shown on the page unless you write something here'} />
                            </label>
                        ))}
                    </div>
                </section>
            )}

            {list.map((a, i) => (
                <AlumniAssociationEditor
                    key={a ? a.id : 'new'}
                    ref={(handle) => { editors.current[i] = handle; }}
                    slug={dept.slug}
                    association={a as unknown as AlumniAssociation | undefined}
                    defaultDepartment={defaultDepartmentLine(dept.name)}
                    done={() => router.reload()}
                />
            ))}

            <section className={card} data-block="alumni-information">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
                    <h2 className={heading}>Alumni Information <span className="text-sm font-normal text-neutral-400">({rows.length})</span></h2>
                    <button type="button" className={addBtn} onClick={() => setRows((l) => [...l, { uid: nextUid++, id: null, type: 'job_holder', name: '', batch: '', passing_year: '', designation: '', organization: '', image: '', is_active: true, file: null }])}>
                        <Plus className="h-4 w-4" /> Add alumnus
                    </button>
                </div>
                <p className="mb-4 text-xs text-neutral-500">Graduates in jobs and in higher studies, listed on the alumni page in this order.</p>
                {rows.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500 dark:border-neutral-700">No alumni listed yet. Use “Add alumnus”.</p>
                ) : (
                    <ol className="space-y-3" data-list="alumni">
                        {rows.map((r, i) => {
                            const photo = previews[r.uid] ?? (isImageAddress(r.image) ? r.image : null);
                            const higher = r.type === 'higher_study';
                            return (
                                <li key={r.uid} className={`rounded-xl border border-neutral-200 p-3 dark:border-neutral-800 ${r.is_active ? '' : 'opacity-60'}`}>
                                    <div className="flex gap-3">
                                        <div className="flex w-16 shrink-0 flex-col items-center gap-1.5">
                                            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40">
                                                {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : <UserRound className="h-7 w-7" />}
                                            </div>
                                            <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline">
                                                <ImagePlus className="h-3.5 w-3.5" /> {photo ? 'Change' : 'Photo'}
                                                <input type="file" accept="image/*" className="sr-only" onChange={(e) => patch(r.uid, { file: e.target.files?.[0] ?? null })} />
                                            </label>
                                        </div>
                                        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-6">
                                            <label className="block sm:col-span-2">
                                                <span className={lbl}>Type</span>
                                                <select className={input} value={r.type} onChange={(e) => patch(r.uid, { type: e.target.value })}>
                                                    <option value="job_holder">In profession</option>
                                                    <option value="higher_study">In higher studies</option>
                                                </select>
                                            </label>
                                            <label className="block sm:col-span-4">
                                                <span className={lbl}>Full name</span>
                                                <input className={input} value={r.name} onChange={(e) => patch(r.uid, { name: e.target.value })} placeholder="Alumnus full name" />
                                            </label>
                                            <label className="block sm:col-span-1">
                                                <span className={lbl}>Batch</span>
                                                <input className={input} value={r.batch} onChange={(e) => patch(r.uid, { batch: e.target.value })} placeholder="10th" />
                                            </label>
                                            <label className="block sm:col-span-1">
                                                <span className={lbl}>Year</span>
                                                <input className={input} value={r.passing_year} onChange={(e) => patch(r.uid, { passing_year: e.target.value })} placeholder="2024" />
                                            </label>
                                            <label className="block sm:col-span-2">
                                                <span className={lbl}>{higher ? 'Degree' : 'Position'}</span>
                                                <input className={input} value={r.designation} onChange={(e) => patch(r.uid, { designation: e.target.value })} placeholder={higher ? 'e.g. MSc in CSE' : 'e.g. Software Engineer'} />
                                            </label>
                                            <label className="block sm:col-span-2">
                                                <span className={lbl}>{higher ? 'University' : 'Organization'}</span>
                                                <input className={input} value={r.organization} onChange={(e) => patch(r.uid, { organization: e.target.value })} placeholder={higher ? 'e.g. KUET' : 'e.g. Example Ltd'} />
                                            </label>
                                            <label className="flex items-center gap-2 text-xs font-medium text-neutral-600 sm:col-span-6 dark:text-neutral-300">
                                                <input type="checkbox" checked={r.is_active} onChange={(e) => patch(r.uid, { is_active: e.target.checked })} className="h-4 w-4 accent-emerald-600" />
                                                Show on the website
                                            </label>
                                        </div>
                                        <div className="flex shrink-0 flex-col items-center gap-1">
                                            <span className="text-xs font-semibold text-neutral-400">{i + 1}</span>
                                            <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
                                            <button type="button" className={iconBtn} disabled={i === rows.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
                                            <button type="button" className={`${iconBtn} text-red-600`} onClick={() => setRows((l) => l.filter((x) => x.uid !== r.uid))} aria-label="Remove alumnus"><Trash2 className="h-4 w-4" /></button>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </section>

            {/* The one Save for the whole tab */}
            <button type="button" onClick={() => onSave(build)} disabled={saving} data-action="save-alumni-tab"
                className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-700 px-6 py-3.5 text-sm font-bold text-white shadow-2xl ring-4 ring-white/70 hover:bg-emerald-800 disabled:opacity-70 dark:ring-neutral-900/70">
                {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
                {saving ? 'Saving…' : 'Save'}
            </button>
        </div>
    );
}

/**
 * The department admin's Alumni tab: page texts, the alumni association (President,
 * activities, committee) and the alumni list, all saved together by one floating Save
 * button that reports success or failure in a dialog.
 */
export default function AlumniTab(props: Props) {
    const [saving, setSaving] = useState(false);
    const [result, setResult] = useState<Result | null>(null);
    const [version, setVersion] = useState(0);

    const save = async (build: () => FormData | string[]) => {
        const form = build();
        if (Array.isArray(form)) {
            setResult({ ok: false, title: 'Some details need fixing', messages: form });
            return;
        }
        setSaving(true);
        try {
            const xsrf = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.split('=')[1];
            const res = await fetch(`/admin/departments/${props.dept.slug}/alumni-tab`, {
                method: 'POST',
                body: form,
                credentials: 'same-origin',
                headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(xsrf ? { 'X-XSRF-TOKEN': decodeURIComponent(xsrf) } : {}) },
            });
            if (!res.ok) {
                setResult({ ok: false, ...(await describeFailure(res)) });
                return;
            }
            // Show what was actually saved (uploaded photos get their stored addresses).
            router.reload({ onFinish: () => { setVersion((v) => v + 1); setResult({ ok: true }); } });
        } catch {
            setResult({ ok: false, title: 'Could not reach the server', messages: ['Check your internet connection and try again. Nothing was changed.'] });
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <AlumniTabForm key={version} {...props} saving={saving} onSave={save} />
            {result && <ResultModal result={result} onClose={() => setResult(null)} />}
        </>
    );
}
