import { Head } from '@inertiajs/react';
import { Activity, Building2, CalendarClock, History } from 'lucide-react';
import { useState } from 'react';

import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';

interface DeptRow {
    slug: string;
    name: string;
    short: string;
    week: number;
    month: number;
    total: number;
    items: number;
    lastAt: string | null;
    lastBy: string | null;
    contentChangedAt: string | null;
}
interface OtherRow { label: string; week: number; month: number; total: number; lastAt: string | null }
interface RecentRow { id: number; at: string; who: string; area: string; what: string }
interface Props {
    departments: DeptRow[];
    others: OtherRow[];
    recent: RecentRow[];
    totals: { week: number; month: number; activeMonth: number; count: number };
    trackingSince: string | null;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Department Updates', href: '/admin/department-updates' },
];

type Period = 'week' | 'month' | 'total';
const PERIODS: { key: Period; label: string }[] = [
    { key: 'week', label: 'Last 7 days' },
    { key: 'month', label: 'Last 30 days' },
    { key: 'total', label: 'All time' },
];

const fmtDate = (s: string | null) => (s ? new Date(s.replace(' ', 'T')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const fmtDateTime = (s: string) => new Date(s.replace(' ', 'T')).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const daysAgo = (s: string | null) => (s ? Math.floor((Date.now() - new Date(s.replace(' ', 'T')).getTime()) / 86400000) : null);

export default function DepartmentUpdates({ departments, others, recent, totals, trackingSince }: Props) {
    const [period, setPeriod] = useState<Period>('month');
    const max = Math.max(1, ...departments.map((d) => d[period]));
    const rows = [...departments].sort((a, b) => b[period] - a[period] || (b.contentChangedAt ?? '').localeCompare(a.contentChangedAt ?? ''));
    const quiet = departments.filter((d) => (daysAgo(d.contentChangedAt) ?? 999) > 30);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Department Updates" />
            <div className="mx-auto w-full max-w-6xl p-4 md:p-6 space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-emerald-800 dark:text-emerald-300">Department Updates</h1>
                    <p className="mt-1 text-sm text-neutral-500">
                        How often each department’s website content is being updated by its admins.
                        {trackingSince ? ` Update counts are recorded since ${fmtDate(trackingSince)}.` : ' Update counts start with the next save an admin makes.'}
                    </p>
                </div>

                {/* Summary */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                        { icon: Activity, label: 'Department updates, last 7 days', value: totals.week },
                        { icon: CalendarClock, label: 'Department updates, last 30 days', value: totals.month },
                        { icon: Building2, label: 'Departments active in 30 days', value: `${totals.activeMonth} / ${totals.count}` },
                        { icon: History, label: 'Departments with no change in 30+ days', value: quiet.length },
                    ].map(({ icon: Icon, label, value }) => (
                        <div key={label} className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
                            <Icon className="h-5 w-5 text-emerald-600" />
                            <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{value}</div>
                            <div className="text-xs text-neutral-500">{label}</div>
                        </div>
                    ))}
                </div>

                {/* Per department */}
                <div className="rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4 dark:border-neutral-800">
                        <h2 className="font-bold text-gray-900 dark:text-white">Updates by department</h2>
                        <div className="flex gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-800">
                            {PERIODS.map((p) => (
                                <button key={p.key} onClick={() => setPeriod(p.key)} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${period === p.key ? 'bg-white text-emerald-800 shadow-sm dark:bg-neutral-700 dark:text-emerald-200' : 'text-neutral-500'}`}>
                                    {p.label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[720px] text-sm">
                            <thead className="text-left text-xs uppercase tracking-wide text-neutral-500">
                                <tr>
                                    <th className="px-4 py-2.5">Department</th>
                                    <th className="px-4 py-2.5 w-[36%]">Updates ({PERIODS.find((p) => p.key === period)!.label.toLowerCase()})</th>
                                    <th className="px-4 py-2.5">Last update logged</th>
                                    <th className="px-4 py-2.5">Content last changed</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                {rows.map((d) => {
                                    const age = daysAgo(d.contentChangedAt);
                                    return (
                                        <tr key={d.slug}>
                                            <td className="px-4 py-3">
                                                <div className="font-semibold text-gray-900 dark:text-white">{d.short}</div>
                                                <div className="text-xs text-neutral-500">{d.name}</div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-2.5 flex-1 rounded-full bg-neutral-100 dark:bg-neutral-800">
                                                        <div className="h-2.5 rounded-full bg-emerald-500" style={{ width: `${(d[period] / max) * 100}%` }} />
                                                    </div>
                                                    <span className="w-8 text-right font-bold tabular-nums text-gray-900 dark:text-white">{d[period]}</span>
                                                </div>
                                                {period === 'total' && d.items > 0 && <div className="mt-1 text-xs text-neutral-500">{d.items} items changed</div>}
                                            </td>
                                            <td className="px-4 py-3 text-neutral-600 dark:text-neutral-300">
                                                {d.lastAt ? <>{fmtDate(d.lastAt)}<div className="text-xs text-neutral-500">by {d.lastBy}</div></> : '—'}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={age === null ? 'text-neutral-400' : age > 30 ? 'text-amber-700 font-semibold' : 'text-neutral-600 dark:text-neutral-300'}>
                                                    {fmtDate(d.contentChangedAt)}
                                                </span>
                                                {age !== null && <div className="text-xs text-neutral-500">{age === 0 ? 'today' : `${age} day${age === 1 ? '' : 's'} ago`}</div>}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <p className="border-t border-neutral-100 px-4 py-2.5 text-xs text-neutral-500 dark:border-neutral-800">
                        An update is one save in the admin panel (editing a member, adding a slide, reordering, …). “Content last changed” is the newest change to any of the department’s records, including changes made before tracking started.
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-5">
                    {/* Recent activity */}
                    <div className="lg:col-span-3 rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
                        <h2 className="border-b border-neutral-200 p-4 font-bold text-gray-900 dark:border-neutral-800 dark:text-white">Recent updates</h2>
                        {recent.length ? (
                            <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                {recent.map((r) => (
                                    <li key={r.id} className="px-4 py-3 text-sm">
                                        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                                            <span className="font-semibold text-gray-900 dark:text-white">{r.area}</span>
                                            <span className="text-xs text-neutral-500">{fmtDateTime(r.at)}</span>
                                        </div>
                                        <div className="text-neutral-600 dark:text-neutral-300">{r.what}</div>
                                        <div className="text-xs text-neutral-500">by {r.who}</div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="p-4 text-sm text-neutral-500">No updates recorded yet. They will appear here as admins save changes.</p>
                        )}
                    </div>

                    {/* Offices, sections, notices */}
                    <div className="lg:col-span-2 rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
                        <h2 className="border-b border-neutral-200 p-4 font-bold text-gray-900 dark:border-neutral-800 dark:text-white">Offices, pages &amp; notices</h2>
                        {others.length ? (
                            <table className="w-full text-sm">
                                <thead className="text-left text-xs uppercase tracking-wide text-neutral-500">
                                    <tr><th className="px-4 py-2">Area</th><th className="px-2 py-2 text-right">7 d</th><th className="px-2 py-2 text-right">30 d</th><th className="px-4 py-2 text-right">All</th></tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                    {others.map((o) => (
                                        <tr key={o.label}>
                                            <td className="px-4 py-2.5 text-gray-900 dark:text-white">{o.label}<div className="text-xs text-neutral-500">last {fmtDate(o.lastAt)}</div></td>
                                            <td className="px-2 py-2.5 text-right tabular-nums">{o.week}</td>
                                            <td className="px-2 py-2.5 text-right tabular-nums">{o.month}</td>
                                            <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{o.total}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="p-4 text-sm text-neutral-500">No office, page or notice updates recorded yet.</p>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
