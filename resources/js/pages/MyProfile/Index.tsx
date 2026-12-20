import React, { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { UserPen, Building2, KeyRound, Mail, Save, CheckCircle2, ChevronRight, Clock } from 'lucide-react';

interface DeptProfile { id: number; name: string; designation: string | null; photo: string | null; where: string; publicUrl: string; pendingSince?: string | null }
interface OfficeProfile {
    id: number; name: string; designation: string | null; photo: string | null; where: string;
    phone: string | null; email: string | null; education: string[]; pendingSince?: string | null;
}

const input = 'w-full rounded-xl border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm text-gray-900 dark:text-white px-3.5 py-2.5 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20';
const lbl = 'text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300';

function avatar(name: string) {
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=059669&color=fff&size=160`;
}

function PendingBadge() {
    return (
        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
            <Clock className="w-3 h-3" /> Changes waiting for review
        </span>
    );
}

function OfficeProfileForm({ p }: { p: OfficeProfile }) {
    const [saved, setSaved] = useState<string | null>(null);
    const { data, setData, post, processing, errors } = useForm<{ name: string; phone: string; email: string; education: string; photo_file: File | null }>({
        name: p.name, phone: p.phone ?? '', email: p.email ?? '', education: (p.education ?? []).join('\n'), photo_file: null,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/my-profile/offices/${p.id}`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: (page) => {
                setSaved((page.props as { flash?: { success?: string | null } }).flash?.success ?? 'Saved');
                window.setTimeout(() => setSaved(null), 6000);
            },
        });
    };

    return (
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 sm:col-span-2 block">
                <span className={lbl}>Name</span>
                <input className={input} value={data.name} onChange={(e) => setData('name', e.target.value)} required />
                {errors.name && <span className="text-xs text-red-500">{errors.name}</span>}
            </label>
            <label className="space-y-1.5 block">
                <span className={lbl}>Phone</span>
                <input className={input} value={data.phone} onChange={(e) => setData('phone', e.target.value)} placeholder="e.g. 01769662725 (Official), 017xxxxxxxx (Personal)" />
            </label>
            <label className="space-y-1.5 block">
                <span className={lbl}>Email shown on the website</span>
                <input className={input} value={data.email} onChange={(e) => setData('email', e.target.value)} />
            </label>
            <label className="space-y-1.5 sm:col-span-2 block">
                <span className={lbl}>Education (one per line)</span>
                <textarea className={`${input} min-h-[90px]`} value={data.education} onChange={(e) => setData('education', e.target.value)} />
            </label>
            <label className="space-y-1.5 sm:col-span-2 block">
                <span className={lbl}>New photo (optional, max 2 MB)</span>
                <input type="file" accept="image/*" onChange={(e) => setData('photo_file', e.target.files?.[0] ?? null)} className="block text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-emerald-700" />
                {errors.photo_file && <span className="text-xs text-red-500">{errors.photo_file}</span>}
            </label>
            <div className="sm:col-span-2 flex items-center gap-3">
                <button type="submit" disabled={processing} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
                    <Save className="w-4 h-4" /> {processing ? 'Saving…' : 'Save'}
                </button>
                {saved && <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700"><CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {saved}</span>}
            </div>
        </form>
    );
}

export default function MyProfileIndex({ departmentProfiles, officeProfiles, loginEmails }: {
    departmentProfiles: DeptProfile[];
    officeProfiles: OfficeProfile[];
    loginEmails: string[];
}) {
    const { auth } = usePage<SharedData>().props;
    const breadcrumbs: BreadcrumbItem[] = [{ title: 'My Profile', href: '/my-profile' }];
    const none = departmentProfiles.length === 0 && officeProfiles.length === 0;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="My Profile" />
            <div className="mx-auto w-full max-w-4xl p-4 sm:p-6 lg:p-8 space-y-6">
                <div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">My Profile</span>
                    <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Welcome, {auth.user?.name}</h1>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        These are your profiles on the BAUST website. You can edit only your own profiles. Your changes are reviewed by your department's focal point (or your office) and appear on the website once approved.
                    </p>
                </div>

                {none && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
                        No profile on the website is linked to your login yet. Please contact the website team.
                    </div>
                )}

                {departmentProfiles.map((p) => (
                    <Link key={`d${p.id}`} href={`/my-profile/members/${p.id}/edit`} className="flex items-center gap-4 rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 sm:p-5 shadow-sm hover:border-emerald-300 hover:shadow-md transition">
                        <img src={p.photo || avatar(p.name)} alt="" className="w-16 h-16 rounded-xl object-cover object-top bg-gray-100 flex-shrink-0" onError={(e) => { e.currentTarget.src = avatar(p.name); }} />
                        <div className="min-w-0 flex-1">
                            <p className="font-bold text-gray-900 dark:text-white truncate">{p.name}</p>
                            <p className="text-sm text-emerald-700 dark:text-emerald-400">{p.designation}</p>
                            <p className="text-xs text-gray-500 truncate">{p.where}</p>
                            {p.pendingSince && <PendingBadge />}
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white flex-shrink-0">
                            <UserPen className="w-4 h-4" /> <span className="hidden sm:inline">Edit profile</span> <ChevronRight className="w-4 h-4 sm:hidden" />
                        </span>
                    </Link>
                ))}

                {officeProfiles.map((p) => (
                    <section key={`o${p.id}`} className="rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-sm overflow-hidden">
                        <div className="flex items-center gap-4 px-5 py-4 bg-gray-50/70 dark:bg-neutral-800/60 border-b border-gray-200 dark:border-neutral-800">
                            <img src={p.photo || avatar(p.name)} alt="" className="w-12 h-12 rounded-xl object-cover object-top bg-gray-100 flex-shrink-0" onError={(e) => { e.currentTarget.src = avatar(p.name); }} />
                            <div className="min-w-0">
                                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> {p.where}</p>
                                <p className="font-bold text-gray-900 dark:text-white">{p.designation}</p>
                                {p.pendingSince && <PendingBadge />}
                            </div>
                        </div>
                        <div className="p-5">
                            <OfficeProfileForm p={p} />
                            <p className="mt-3 text-[11px] text-gray-500">Your designation and position in the office are set by the office. To change them, contact the office.</p>
                        </div>
                    </section>
                ))}

                <section className="rounded-2xl border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-sm">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white flex items-center gap-2"><KeyRound className="w-4 h-4 text-emerald-600" /> Your login</h2>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">You can log in with any of these addresses, all with the same password:</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                        {loginEmails.map((e) => (
                            <li key={e} className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 dark:bg-neutral-800 px-3 py-1 text-xs font-semibold text-gray-700 dark:text-gray-300"><Mail className="w-3.5 h-3.5" /> {e}</li>
                        ))}
                    </ul>
                    <Link href="/settings/password" className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 px-3.5 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50">
                        <KeyRound className="w-4 h-4" /> Change my password
                    </Link>
                </section>
            </div>
        </AppLayout>
    );
}
