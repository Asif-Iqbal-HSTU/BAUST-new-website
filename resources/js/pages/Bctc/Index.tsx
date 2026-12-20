import { Link } from '@inertiajs/react';
import { ArrowRight, Building2, CheckCircle2, ClipboardList, FlaskConical, Mail, Microscope, Target, Telescope, Zap, Cog, HardHat } from 'lucide-react';

import SeoHead from '@/components/seo-head';
import Footer from '@/custom_components/Footer';
import Navbar from '@/custom_components/Navbar';
import PageHero from '@/custom_components/PageHero';
import {
    BCTC_DEPARTMENTS,
    BCTC_EMAIL,
    BCTC_INTRO,
    BCTC_MISSION,
    BCTC_OBJECTIVES,
    BCTC_ORGANISATION,
    BCTC_PROCESS,
    BCTC_SCOPE,
    BCTC_TERMS,
    BCTC_VISION,
} from '@/data/bctcData';

const DEPT_ICONS = { ce: HardHat, me: Cog, eee: Zap } as const;

const card = 'bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-sm';

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
    return (
        <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">{eyebrow}</p>
            <h2 className="mt-1 text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">{title}</h2>
        </div>
    );
}

export default function BctcIndex() {
    const testCount = BCTC_DEPARTMENTS.reduce((n, d) => n + d.tests.length, 0);

    return (
        <div className="min-h-screen flex flex-col font-sans" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #f8fafc 50%, #f0fdf4 100%)' }}>
            <SeoHead title="BAUST Consultancy and Testing Centre (BCTC) - BAUST" />
            <Navbar />
            <PageHero title="Consultancy & Testing" subtitle="BAUST Consultancy and Testing Centre (BCTC)" />

            <main className="flex-grow w-full max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-14">
                {/* Intro + quick facts */}
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                    <div className="lg:col-span-2">
                        <SectionTitle eyebrow="About BCTC" title="Excellence you can test, quality you can trust" />
                        <div className="space-y-4 text-gray-600 leading-relaxed text-base md:text-lg">
                            {BCTC_INTRO.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
                        </div>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link href="/bctc/rates" className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors">
                                <ClipboardList size={18} /> Tests &amp; Rates <ArrowRight size={16} />
                            </Link>
                            <a href={`mailto:${BCTC_EMAIL}`} className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-5 py-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors">
                                <Mail size={18} /> {BCTC_EMAIL}
                            </a>
                        </div>
                    </div>
                    <div className={`${card} space-y-5`}>
                        {[
                            { icon: FlaskConical, value: String(testCount), label: 'Tests with approved rates' },
                            { icon: Building2, value: String(BCTC_DEPARTMENTS.length), label: 'Departments offering services' },
                            { icon: Microscope, value: 'Regional hub', label: 'No comparable facility in Rangpur–Dinajpur–Bogra' },
                        ].map(({ icon: Icon, value, label }) => (
                            <div key={label} className="flex items-center gap-4">
                                <div className="w-12 h-12 shrink-0 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center"><Icon size={24} /></div>
                                <div>
                                    <div className="text-xl font-bold text-gray-900">{value}</div>
                                    <div className="text-sm text-gray-500">{label}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Vision & Mission */}
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className={card}>
                        <div className="flex items-center gap-3 mb-4"><Telescope className="text-emerald-700" size={24} /><h2 className="text-xl font-bold text-gray-900">Vision</h2></div>
                        <p className="text-gray-600 leading-relaxed">{BCTC_VISION}</p>
                        <div className="mt-6 flex items-center gap-3 mb-3"><Target className="text-emerald-700" size={24} /><h3 className="text-xl font-bold text-gray-900">Scope</h3></div>
                        <p className="text-gray-600 leading-relaxed">{BCTC_SCOPE}</p>
                    </div>
                    <div className={card}>
                        <div className="flex items-center gap-3 mb-4"><CheckCircle2 className="text-emerald-700" size={24} /><h2 className="text-xl font-bold text-gray-900">Mission</h2></div>
                        <ul className="space-y-2.5">
                            {BCTC_MISSION.map((m) => (
                                <li key={m} className="flex gap-3 text-gray-600 leading-relaxed"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />{m}</li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* Services by department */}
                <section>
                    <SectionTitle eyebrow="Services" title="Testing services by department" />
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {BCTC_DEPARTMENTS.map((d) => {
                            const Icon = DEPT_ICONS[d.slug];
                            const labs = [...new Set(d.tests.map((t) => t.lab))];
                            return (
                                <Link key={d.slug} href={`/bctc/rates?dept=${d.slug}`} className={`${card} group hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col`}>
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center"><Icon size={24} /></div>
                                        <div>
                                            <div className="text-sm font-bold text-emerald-700">{d.short}</div>
                                            <h3 className="text-base font-bold text-gray-900 leading-snug">{d.name}</h3>
                                        </div>
                                    </div>
                                    <p className="text-sm text-gray-600 leading-relaxed">{d.summary}</p>
                                    <ul className="mt-3 space-y-1 text-xs text-gray-500">
                                        {labs.map((l) => <li key={l}>• {l}</li>)}
                                    </ul>
                                    <span className="mt-auto pt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 group-hover:text-emerald-900">
                                        {d.tests.length} tests &amp; rates <ArrowRight size={15} />
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                    <p className="mt-4 text-sm text-gray-500">Consultancy, product development, training, maintenance services and use of laboratories for other institutions’ sessional classes are also arranged through BCTC; contact us with your requirement.</p>
                </section>

                {/* How to get a service */}
                <section>
                    <SectionTitle eyebrow="How it works" title="Requesting a test or consultancy" />
                    <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        {BCTC_PROCESS.map((s, i) => (
                            <li key={s.title} className={`${card} !p-5`}>
                                <div className="w-9 h-9 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center mb-3">{i + 1}</div>
                                <h3 className="font-bold text-gray-900 mb-1.5">{s.title}</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">{s.text}</p>
                            </li>
                        ))}
                    </ol>
                    <div className={`${card} mt-6`}>
                        <h3 className="font-bold text-gray-900 mb-3">Terms</h3>
                        <ul className="space-y-2">
                            {BCTC_TERMS.map((t) => (
                                <li key={t} className="flex gap-3 text-sm text-gray-600 leading-relaxed"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />{t}</li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* Objectives + organisation */}
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className={card}>
                        <h2 className="text-xl font-bold text-gray-900 mb-4">Objectives</h2>
                        <ol className="space-y-2.5 list-decimal pl-5 marker:text-emerald-700 marker:font-semibold">
                            {BCTC_OBJECTIVES.map((o) => <li key={o} className="text-gray-600 leading-relaxed pl-1">{o}</li>)}
                        </ol>
                    </div>
                    <div className={card}>
                        <h2 className="text-xl font-bold text-gray-900 mb-1">Organisation</h2>
                        <p className="text-sm text-gray-500 mb-5">BCTC works through the departments, under a Director and the Vice-Chancellor.</p>
                        <div className="relative">
                            {BCTC_ORGANISATION.map((o, i) => (
                                <div key={o.role} className="relative flex gap-4 pb-5 last:pb-0">
                                    {i < BCTC_ORGANISATION.length - 1 && <span className="absolute left-[15px] top-8 bottom-0 w-px bg-emerald-200" aria-hidden="true" />}
                                    <div className="relative z-10 w-8 h-8 shrink-0 rounded-full border-2 border-emerald-600 bg-white text-emerald-700 text-xs font-bold flex items-center justify-center">{i + 1}</div>
                                    <div className={o.perDepartment ? 'rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 px-3 py-2 flex-1' : 'flex-1 pt-1'}>
                                        <div className="font-bold text-gray-900">{o.role}</div>
                                        <div className="text-xs font-medium text-emerald-800">{o.who}{o.perDepartment && ' · in each department'}</div>
                                        <div className="text-sm text-gray-600 mt-0.5">{o.duty}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Contact */}
                <section className="rounded-3xl bg-[#0f5132] text-white p-8 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                    <div>
                        <h2 className="text-2xl font-bold">Need a test or expert advice?</h2>
                        <p className="mt-1 text-emerald-100">Write to the Director, BCTC with your requirement, sample details and contact information.</p>
                    </div>
                    <a href={`mailto:${BCTC_EMAIL}`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors shrink-0">
                        <Mail size={18} /> {BCTC_EMAIL}
                    </a>
                </section>
            </main>

            <Footer />
        </div>
    );
}
