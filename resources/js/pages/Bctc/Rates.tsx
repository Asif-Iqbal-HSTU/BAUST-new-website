import { Link } from '@inertiajs/react';
import { ArrowLeft, Mail, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

import SeoHead from '@/components/seo-head';
import Footer from '@/custom_components/Footer';
import Navbar from '@/custom_components/Navbar';
import PageHero from '@/custom_components/PageHero';
import { BCTC_DEPARTMENTS, BCTC_EMAIL, type BctcDepartment } from '@/data/bctcData';

type Slug = BctcDepartment['slug'];

export default function BctcRates({ dept }: { dept?: string | null }) {
    const initial = (BCTC_DEPARTMENTS.find((d) => d.slug === dept)?.slug ?? 'ce') as Slug;
    const [active, setActive] = useState<Slug>(initial);
    const [query, setQuery] = useState('');

    const department = BCTC_DEPARTMENTS.find((d) => d.slug === active)!;
    const q = query.trim().toLowerCase();

    // Searching looks across every department; otherwise show the selected one.
    const rows = useMemo(() => {
        const source = q ? BCTC_DEPARTMENTS : [department];
        return source.flatMap((d) =>
            d.tests
                .filter((t) => !q || `${t.lab} ${t.test} ${t.description}`.toLowerCase().includes(q))
                .map((t) => ({ ...t, dept: d.short })),
        );
    }, [q, department]);

    const select = (slug: Slug) => {
        setActive(slug);
        setQuery('');
        window.history.replaceState(null, '', `/bctc/rates?dept=${slug}`);
    };

    return (
        <div className="min-h-screen flex flex-col font-sans" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #f8fafc 50%, #f0fdf4 100%)' }}>
            <SeoHead title="BCTC Tests & Rates - BAUST" />
            <Navbar />
            <PageHero title="Tests & Rates" subtitle="BAUST Consultancy and Testing Centre (BCTC)" compact />

            <main className="flex-grow w-full max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
                <Link href="/bctc" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-900 mb-6">
                    <ArrowLeft size={16} /> About BCTC
                </Link>

                <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-6">
                    <div role="tablist" aria-label="Department" className="flex flex-wrap gap-2">
                        {BCTC_DEPARTMENTS.map((d) => (
                            <button
                                key={d.slug}
                                role="tab"
                                aria-selected={!q && active === d.slug}
                                onClick={() => select(d.slug)}
                                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${!q && active === d.slug ? 'bg-emerald-700 text-white' : 'bg-white text-gray-700 border border-gray-200 hover:border-emerald-300'}`}
                            >
                                {d.short} <span className="font-normal opacity-75">({d.tests.length})</span>
                            </button>
                        ))}
                    </div>
                    <label className="relative block w-full lg:w-80">
                        <span className="sr-only">Search all tests</span>
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search all tests (e.g. concrete, viscosity)"
                            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                        />
                    </label>
                </div>

                <h2 className="text-xl font-bold text-gray-900 mb-1">{q ? `Search results (${rows.length})` : department.name}</h2>
                <p className="text-sm text-gray-500 mb-4">Approved rates in Taka, per sample. Rates are revised from time to time; please confirm when you apply.</p>

                {rows.length === 0 ? (
                    <p className="rounded-2xl border border-gray-100 bg-white px-4 py-10 text-center text-gray-500">No test matches “{query}”. Write to us. We may still be able to help.</p>
                ) : (
                    <>
                        {/* Phones: one card per test, description and rate first */}
                        <ul className="md:hidden space-y-2.5">
                            {rows.map((r, i) => (
                                <li key={`${r.dept}-${i}`} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                                    <div className="flex items-start justify-between gap-3">
                                        <span className="font-semibold text-gray-900 leading-snug">{r.description}</span>
                                        <span className="shrink-0 font-bold text-emerald-800 tabular-nums">৳ {r.rate}</span>
                                    </div>
                                    <div className="mt-1.5 text-xs text-gray-500">{q && <span className="font-semibold text-emerald-700">{r.dept} · </span>}{r.test} · {r.lab}</div>
                                </li>
                            ))}
                        </ul>

                        {/* Wider screens: table, lab and test named only where they change */}
                        <div className="hidden md:block overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
                            <table className="w-full text-sm">
                                <thead className="bg-emerald-50 text-left text-xs font-bold uppercase tracking-wide text-emerald-900">
                                    <tr>
                                        <th className="px-4 py-3 w-12">Sl.</th>
                                        {q && <th className="px-4 py-3">Dept.</th>}
                                        <th className="px-4 py-3">Laboratory</th>
                                        <th className="px-4 py-3">Test</th>
                                        <th className="px-4 py-3">Description</th>
                                        <th className="px-4 py-3 text-right whitespace-nowrap">Rate (Tk)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((r, i) => {
                                        const prev = rows[i - 1];
                                        const newLab = !prev || prev.lab !== r.lab || prev.dept !== r.dept;
                                        const newTest = newLab || prev.test !== r.test;
                                        return (
                                            <tr key={`${r.dept}-${i}`} className={`align-top hover:bg-emerald-50/40 ${newTest ? 'border-t border-gray-200' : 'border-t border-gray-50'}`}>
                                                <td className="px-4 py-2.5 text-gray-400">{i + 1}</td>
                                                {q && <td className="px-4 py-2.5 font-semibold text-emerald-700">{newLab ? r.dept : ''}</td>}
                                                <td className="px-4 py-2.5 text-gray-600 w-56">{newLab ? r.lab : ''}</td>
                                                <td className="px-4 py-2.5 text-gray-600 w-64">{newTest ? r.test : ''}</td>
                                                <td className="px-4 py-2.5 font-medium text-gray-900">{r.description}</td>
                                                <td className="px-4 py-2.5 text-right font-semibold text-gray-900 whitespace-nowrap tabular-nums">{r.rate}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-5 text-sm text-gray-600">
                    <span>To request a test, write to the Director, BCTC with the test, number of samples and your contact details. At least 50% of the fee is paid in advance and the balance before the report is delivered.</span>
                    <a href={`mailto:${BCTC_EMAIL}`} className="inline-flex items-center gap-2 shrink-0 rounded-xl bg-emerald-700 px-4 py-2.5 font-semibold text-white hover:bg-emerald-800"><Mail size={16} /> {BCTC_EMAIL}</a>
                </div>
            </main>

            <Footer />
        </div>
    );
}
