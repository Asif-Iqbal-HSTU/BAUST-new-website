import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Check, X, Clock, UserCheck, ArrowRight, Loader2 } from 'lucide-react';

interface FieldChange { field: string; label: string; old: unknown; new: unknown }
interface Change {
    id: number;
    status: 'pending' | 'approved' | 'rejected';
    person: string | null;
    personEmail: string | null;
    profileLabel: string;
    profileType: 'department' | 'office';
    submittedAt: string;
    reviewedAt: string | null;
    reviewer: string | null;
    note: string | null;
    fields: FieldChange[];
}

const RICH = ['biography', 'experience', 'research', 'publications', 'achievements', 'seminars', 'training', 'others'];

/** Strip scripts, event handlers and javascript: links from user-written HTML before showing it. */
function sanitize(html: string): string {
    if (typeof window === 'undefined') return '';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script, style, iframe, object, embed, form, input, button').forEach((el) => el.remove());
    doc.querySelectorAll('*').forEach((el) => {
        Array.from(el.attributes).forEach((a) => {
            const v = a.value.toLowerCase().trim();
            if (a.name.toLowerCase().startsWith('on') || v.startsWith('javascript:') || v.startsWith('data:text/html')) el.removeAttribute(a.name);
        });
        if (el.tagName === 'A') { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer'); }
    });
    return doc.body.innerHTML;
}

function Value({ field, value }: { field: string; value: unknown }) {
    const empty = <span className="italic text-gray-400">(empty)</span>;
    if (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) return empty;
    if (field === 'photo') {
        return <img src={String(value)} alt="" className="h-32 w-28 rounded-lg object-cover object-top border border-gray-200" />;
    }
    if (Array.isArray(value)) {
        return <ul className="list-disc pl-5 space-y-0.5">{value.map((v, i) => <li key={i}>{String(v)}</li>)}</ul>;
    }
    if (RICH.includes(field) && /<[a-z][\s\S]*>/i.test(String(value))) {
        return <div className="prose rich-content max-w-none text-sm" dangerouslySetInnerHTML={{ __html: sanitize(String(value)) }} />;
    }
    return <span className="whitespace-pre-wrap break-words">{String(value)}</span>;
}

function ChangeCard({ c }: { c: Change }) {
    const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
    const [rejecting, setRejecting] = useState(false);
    const [note, setNote] = useState('');
    const pending = c.status === 'pending';

    const act = (action: 'approve' | 'reject') => {
        setBusy(action);
        router.post(`/admin/profile-changes/${c.id}/${action}`, action === 'reject' ? { note } : {}, {
            preserveScroll: true,
            onFinish: () => setBusy(null),
        });
    };

    return (
        <section className="rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 bg-gray-50/70 dark:bg-neutral-800/60 border-b border-gray-200 dark:border-neutral-800">
                <div className="min-w-0">
                    <p className="font-bold text-gray-900 dark:text-white">{c.person}</p>
                    <p className="text-sm text-emerald-700 dark:text-emerald-400">{c.profileLabel}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                        Submitted {new Date(c.submittedAt).toLocaleString()}
                        {!pending && c.reviewedAt && <> · {c.status === 'approved' ? 'Approved' : 'Rejected'} by {c.reviewer ?? '—'} on {new Date(c.reviewedAt).toLocaleString()}</>}
                    </p>
                </div>
                {pending ? (
                    <div className="flex gap-2 flex-shrink-0">
                        <button type="button" disabled={busy !== null} onClick={() => act('approve')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
                            {busy === 'approve' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Approve &amp; publish
                        </button>
                        <button type="button" disabled={busy !== null} onClick={() => setRejecting((r) => !r)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white dark:bg-neutral-900 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60">
                            <X className="w-4 h-4" /> Reject
                        </button>
                    </div>
                ) : (
                    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${c.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                        {c.status === 'approved' ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />} {c.status === 'approved' ? 'Approved' : 'Rejected'}
                    </span>
                )}
            </div>

            {pending && rejecting && (
                <div className="px-5 py-4 border-b border-rose-100 bg-rose-50/50 space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-rose-800">Note to {c.person} (optional)</label>
                    <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="e.g. Please use a formal photo."
                        className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm focus:border-rose-400 focus:outline-none" />
                    <button type="button" disabled={busy !== null} onClick={() => act('reject')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60">
                        {busy === 'reject' ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />} Reject these changes
                    </button>
                </div>
            )}
            {!pending && c.note && <p className="px-5 py-3 text-sm text-gray-600 border-b border-gray-100"><strong>Note:</strong> {c.note}</p>}

            <div className="divide-y divide-gray-100 dark:divide-neutral-800">
                {c.fields.map((f) => (
                    <div key={f.field} className="px-5 py-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">{f.label}</p>
                        <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] items-start text-sm text-gray-800 dark:text-gray-200">
                            <div className="rounded-xl border border-gray-200 dark:border-neutral-700 bg-gray-50 dark:bg-neutral-800/50 p-3 min-w-0 overflow-x-auto">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Now on website</p>
                                <Value field={f.field} value={f.old} />
                            </div>
                            <ArrowRight className="hidden md:block w-4 h-4 mt-8 text-gray-400" />
                            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 p-3 min-w-0 overflow-x-auto">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">New</p>
                                <Value field={f.field} value={f.new} />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}

export default function ProfileChangesIndex({ pending, recent }: { pending: Change[]; recent: Change[] }) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Profile Updates', href: '/admin/profile-changes' },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Profile Updates" />
            <div className="mx-auto w-full max-w-5xl p-4 sm:p-6 lg:p-8 space-y-6">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
                        <UserCheck className="w-7 h-7 text-emerald-600" /> Profile Updates
                    </h1>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Changes people made to their own profiles. Nothing is on the website until you approve it. The person is emailed either way.
                    </p>
                </div>

                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" /> Waiting for review ({pending.length})
                </h2>
                {pending.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-gray-300 dark:border-neutral-700 p-8 text-center text-sm text-gray-500">Nothing to review right now.</p>
                ) : (
                    pending.map((c) => <ChangeCard key={c.id} c={c} />)
                )}

                {recent.length > 0 && (
                    <>
                        <h2 className="pt-4 text-sm font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">Recently reviewed</h2>
                        {recent.map((c) => <ChangeCard key={c.id} c={c} />)}
                    </>
                )}
            </div>
        </AppLayout>
    );
}
