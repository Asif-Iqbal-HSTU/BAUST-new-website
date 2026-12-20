import React, { useEffect, useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import Navbar from '@/custom_components/Navbar';
import Footer from '@/custom_components/Footer';
import PageHero from '@/custom_components/PageHero';
import AdmissionDisclaimer from '@/custom_components/AdmissionDisclaimer';
import {
    CalendarDays, Info, Download, ExternalLink, AlertCircle, GraduationCap, PlayCircle, PenLine,
    FileCheck2, Flag, Sparkles, PartyPopper, BadgeCheck, Clock3,
} from 'lucide-react';

interface CalendarDocument {
    title: string;
    subtitle: string;
    pdf: string;
}

interface PdfViewerLabels {
    full_view_label: string;
    download_label: string;
    preview_label: string;
    unavailable_heading: string;
    unavailable_text: string;
}

/** One row of the week-by-week calendar; `week` is "7" or a merged range like "7–8". Dates are YYYY-MM-DD. */
interface CalendarRow {
    week: string;
    from: string;
    to: string;
    event: string;
    type: string;
    holidays: string[];
}

interface UndergraduateCalendar {
    title: string;
    subtitle: string;
    pdf: string;
    download_label: string;
    this_week_label: string;
    semesters: { name: string; rows: CalendarRow[] }[];
    legend: { type: string; label: string }[];
    notes: string[];
    approved_by: string;
    approved_role: string;
    approved_date: string;
}

export interface AcademicCalendarContent {
    browser_title: string;
    hero: { title: string; subtitle: string };
    overview: { heading: string; text: string; highlighted_phrases: string[] };
    semester_structure: {
        heading: string;
        serial_column: string;
        event_column: string;
        weeks_column: string;
        total_label: string;
        events: { event: string; weeks: number | string }[];
    };
    note: { heading: string; text: string };
    undergraduate_calendar: UndergraduateCalendar;
    graduate_divider_label: string;
    graduate_calendar: CalendarDocument;
    pdf_viewer: PdfViewerLabels;
}

/** Splits `text` on the given phrases; the first phrase gets the accent colour, the rest are just emphasised. */
function withHighlights(text: string, phrases: string[]): React.ReactNode {
    const list = phrases.filter(Boolean);
    if (!list.length) return text;
    const escaped = list.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const parts = text.split(new RegExp(`(${escaped.join('|')})`, 'g'));
    return parts.map((part, i) => {
        const at = list.indexOf(part);
        if (at < 0) return <React.Fragment key={i}>{part}</React.Fragment>;
        return (
            <span key={i} className={at === 0 ? 'font-semibold text-emerald-700' : 'font-semibold'}>
                {part}
            </span>
        );
    });
}

/** Colours per event type (the PDF generator, scripts/academic-calendar-pdf.py, uses the same ones). */
const TYPE_STYLES: Record<string, { chip: string; dot: string; bar: string }> = {
    start: { chip: 'bg-emerald-50 text-emerald-800 ring-emerald-200', dot: 'bg-emerald-600', bar: 'bg-emerald-600' },
    class: { chip: 'bg-white text-slate-700 ring-slate-200', dot: 'bg-slate-600', bar: 'bg-slate-300' },
    midterm: { chip: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-600', bar: 'bg-amber-500' },
    final: { chip: 'bg-orange-50 text-orange-800 ring-orange-200', dot: 'bg-orange-600', bar: 'bg-orange-500' },
    pl: { chip: 'bg-sky-50 text-sky-800 ring-sky-200', dot: 'bg-sky-600', bar: 'bg-sky-500' },
    rib: { chip: 'bg-indigo-50 text-indigo-800 ring-indigo-200', dot: 'bg-indigo-600', bar: 'bg-indigo-500' },
    result: { chip: 'bg-purple-50 text-purple-800 ring-purple-200', dot: 'bg-purple-600', bar: 'bg-purple-500' },
    makeup: { chip: 'bg-teal-50 text-teal-800 ring-teal-200', dot: 'bg-teal-600', bar: 'bg-teal-500' },
    break: { chip: 'bg-rose-50 text-rose-800 ring-rose-200', dot: 'bg-rose-600', bar: 'bg-rose-500' },
};
const styleFor = (type: string) => TYPE_STYLES[type] ?? TYPE_STYLES.class;

// Dates are calendar days in Bangladesh; parse as local dates so they never shift by a day.
const parseDay = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
};
// Fixed month names: browsers differ ("Sep" vs "Sept"), and server and browser output must match.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmt = (iso: string, withYear = false) => {
    const d = parseDay(iso);
    return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ''}`;
};
const fmtSpan = (from: string, to: string) =>
    from.slice(0, 4) === to.slice(0, 4) ? `${fmt(from)} – ${fmt(to, true)}` : `${fmt(from, true)} – ${fmt(to, true)}`;
const inRow = (r: CalendarRow, today: Date) => today >= parseDay(r.from) && today <= new Date(parseDay(r.to).getTime() + 86_399_999);

/** Headline dates of a semester, worked out from the row types. */
function keyDates(rows: CalendarRow[]) {
    const first = (t: string) => rows.find((r) => r.type === t);
    const all = (t: string) => rows.filter((r) => r.type === t);
    const finals = all('final');
    const out: { icon: React.ElementType; label: string; value: string; type: string }[] = [];
    const start = first('start');
    if (start) out.push({ icon: PlayCircle, label: 'Classes start', value: fmt(start.from, true), type: 'start' });
    const mid = first('midterm');
    if (mid) out.push({ icon: PenLine, label: 'Mid term exam', value: fmtSpan(mid.from, mid.to), type: 'midterm' });
    if (finals.length) out.push({ icon: FileCheck2, label: 'Final exams', value: fmtSpan(finals[0].from, finals[finals.length - 1].to), type: 'final' });
    // The last row may already be the next semester's first class week; the semester ends before it.
    const end = [...rows].reverse().find((r, i) => !(i === 0 && r.type === 'start'));
    if (end) out.push({ icon: Flag, label: 'Semester ends', value: fmt(end.to, true), type: 'break' });
    return out;
}

function UndergraduateCalendarSection({ cal }: { cal: UndergraduateCalendar }) {
    const semesters = cal.semesters.filter((s) => s.rows.length > 0);
    // "Today" is only known in the browser (the page is also rendered on the server), so it is set after mount.
    const [today, setToday] = useState<Date | null>(null);
    const [active, setActive] = useState(0);
    useEffect(() => {
        const now = new Date();
        setToday(now);
        const current = semesters.findIndex((s) => s.rows.some((r) => inRow(r, now)));
        if (current >= 0) setActive(current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const semester = semesters[active] ?? semesters[0];
    const currentRow = useMemo(() => (today && semester ? semester.rows.findIndex((r) => inRow(r, today)) : -1), [today, semester]);
    if (!semester) return null;

    const first = semester.rows[0];
    const last = semester.rows[semester.rows.length - 1];
    const totalDays = (parseDay(last.to).getTime() - parseDay(first.from).getTime()) / 86_400_000 + 1;
    const progress = today ? Math.min(100, Math.max(0, ((today.getTime() - parseDay(first.from).getTime()) / 86_400_000 / totalDays) * 100)) : 0;

    return (
        <section className="space-y-6">
            {/* Header */}
            <div className="relative overflow-hidden rounded-[40px] bg-gradient-to-br from-emerald-950 via-[#0f5132] to-emerald-800 p-8 md:p-10 text-white shadow-2xl">
                <div className="absolute -top-24 -right-20 w-80 h-80 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-28 left-10 w-72 h-72 rounded-full bg-teal-300/10 blur-3xl pointer-events-none" />
                <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                    <div className="space-y-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-200">
                            <Sparkles size={13} /> {cal.subtitle}
                        </span>
                        <h2 className="text-3xl md:text-4xl font-bold leading-tight">{cal.title}</h2>
                        {cal.approved_date && (
                            <p className="flex items-center gap-2 text-sm text-emerald-100/80">
                                <BadgeCheck size={16} className="text-emerald-300" /> Approved {cal.approved_date}
                                {cal.approved_role && <span className="hidden sm:inline">· {cal.approved_role}</span>}
                            </p>
                        )}
                    </div>
                    {cal.pdf && (
                        <div className="flex flex-wrap gap-2">
                            <a href={cal.pdf} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-2xl bg-white/10 border border-white/20 px-5 py-3 text-sm font-bold hover:bg-white/20 transition-colors">
                                <ExternalLink size={16} /> Open PDF
                            </a>
                            <a href={cal.pdf} download className="inline-flex items-center gap-2 rounded-2xl bg-emerald-400 px-5 py-3 text-sm font-bold text-emerald-950 hover:bg-emerald-300 transition-colors shadow-lg shadow-emerald-950/30">
                                <Download size={16} /> {cal.download_label}
                            </a>
                        </div>
                    )}
                </div>

                {/* Semester tabs */}
                <div className="relative mt-8 flex flex-wrap gap-2" role="tablist">
                    {semesters.map((s, i) => (
                        <button
                            key={s.name}
                            role="tab"
                            aria-selected={i === active}
                            onClick={() => setActive(i)}
                            className={`rounded-2xl px-5 py-3 text-left transition-all ${i === active ? 'bg-white text-emerald-950 shadow-lg' : 'bg-white/10 text-white hover:bg-white/20'}`}
                        >
                            <span className="block text-sm font-bold">{s.name}</span>
                            <span className={`block text-[11px] font-semibold ${i === active ? 'text-emerald-700' : 'text-emerald-100/70'}`}>
                                {fmtSpan(s.rows[0].from, s.rows[s.rows.length - 1].to)}
                            </span>
                        </button>
                    ))}
                </div>

                {today && progress > 0 && progress < 100 && (
                    <div className="relative mt-6">
                        <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-emerald-100/80 mb-2">
                            <span>{semester.name} progress</span>
                            <span>{Math.round(progress)}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-teal-200" style={{ width: `${progress}%` }} />
                        </div>
                    </div>
                )}
            </div>

            {/* Key dates */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {keyDates(semester.rows).map((k) => {
                    const Icon = k.icon;
                    return (
                        <div key={k.label} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5">
                            <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl text-white ${styleFor(k.type).dot}`}>
                                <Icon size={19} />
                            </div>
                            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">{k.label}</p>
                            <p className="mt-1 text-sm md:text-base font-bold text-slate-900">{k.value}</p>
                        </div>
                    );
                })}
            </div>

            {/* Week by week */}
            <div className="bg-white rounded-[40px] shadow-xl border border-slate-100 p-3 sm:p-5 md:p-6">
                <div className="hidden md:grid grid-cols-[7rem_12.5rem_1fr_16rem] gap-4 px-4 pb-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    <span>Week</span>
                    <span>Duration</span>
                    <span>Semester events</span>
                    <span>Holidays &amp; activities</span>
                </div>
                <ol className="space-y-1.5">
                    {semester.rows.map((r, i) => {
                        const st = styleFor(r.type);
                        const isNow = i === currentRow;
                        const isPast = today ? parseDay(r.to) < today && !isNow : false;
                        const parts = r.event.split(' · ');
                        return (
                            <li
                                key={`${semester.name}-${r.week}`}
                                className={`relative grid grid-cols-[auto_1fr] md:grid-cols-[7rem_12.5rem_1fr_16rem] gap-x-4 gap-y-2 items-center rounded-2xl px-4 py-2.5 md:py-1.5 transition-colors ${
                                    isNow ? 'bg-emerald-50 ring-2 ring-emerald-500 shadow-md' : 'hover:bg-slate-50'
                                } ${isPast ? 'opacity-60' : ''}`}
                            >
                                <div className="flex items-center gap-2">
                                    <span className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${st.dot}`} />
                                    <span className="text-sm font-bold text-slate-800 whitespace-nowrap">
                                        {r.week.includes('–') || r.week.includes('-') ? 'Weeks' : 'Week'} {r.week}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2 justify-end md:justify-start">
                                    <Clock3 size={13} className="text-slate-300 hidden md:block" />
                                    <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">{fmtSpan(r.from, r.to)}</span>
                                </div>
                                <div className={`col-span-2 md:col-span-1 flex items-center justify-between gap-3 rounded-xl px-3.5 py-1.5 text-sm font-semibold ring-1 ${st.chip}`}>
                                    <span>
                                        {parts.map((part, j) => (
                                            <span key={j} className="block">{part}</span>
                                        ))}
                                    </span>
                                    {isNow && (
                                        <span className="flex-shrink-0 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white whitespace-nowrap">{cal.this_week_label}</span>
                                    )}
                                </div>
                                <div className="col-span-2 md:col-span-1 flex flex-wrap gap-1.5">
                                    {r.holidays.filter(Boolean).map((h, j) => (
                                        <span key={j} className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-[11.5px] font-semibold text-rose-800">
                                            <PartyPopper size={12} className="flex-shrink-0" /> {h}
                                        </span>
                                    ))}
                                </div>
                            </li>
                        );
                    })}
                </ol>

                {/* Legend */}
                {cal.legend.length > 0 && (
                    <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 px-4 pt-5">
                        {cal.legend.map((l) => (
                            <span key={l.type} className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
                                <span className={`h-2.5 w-2.5 rounded-full ${styleFor(l.type).dot}`} /> {l.label}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* Notes + approval */}
            <div className="grid lg:grid-cols-3 gap-6">
                {cal.notes.length > 0 && (
                    <div className="lg:col-span-2 bg-slate-900 text-white rounded-[40px] p-8 shadow-2xl">
                        <h4 className="text-lg font-bold mb-4 flex items-center"><AlertCircle className="mr-2 text-emerald-400" size={20} />Notes</h4>
                        <ol className="space-y-2 list-decimal pl-5 text-sm text-slate-300 leading-relaxed marker:text-emerald-400 marker:font-bold">
                            {cal.notes.map((n, i) => <li key={i}>{n}</li>)}
                        </ol>
                    </div>
                )}
                {cal.approved_by && (
                    <div className="bg-white rounded-[40px] border border-slate-100 shadow-xl p-8 flex flex-col justify-center">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-3">Approved by</p>
                        <p className="text-lg font-bold text-slate-900 leading-snug">{cal.approved_by}</p>
                        <p className="text-sm text-emerald-700 font-semibold">{cal.approved_role}</p>
                        <p className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                            <CalendarDays size={13} /> {cal.approved_date}
                        </p>
                    </div>
                )}
            </div>
        </section>
    );
}

function PdfCard({ doc, labels }: { doc: CalendarDocument; labels: PdfViewerLabels }) {
    const src = doc.pdf;
    return (
        <div className="bg-white p-6 md:p-8 rounded-[40px] shadow-2xl border border-slate-100 overflow-hidden">
            <div className="flex flex-col md:flex-row items-center justify-between mb-6 gap-4">
                <div>
                    <h3 className="text-xl font-bold text-slate-900">{doc.title}</h3>
                    <p className="text-sm text-slate-500">{doc.subtitle}</p>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                    <a href={src} target="_blank" rel="noreferrer" className="inline-flex items-center space-x-2 bg-slate-50 text-slate-600 px-5 py-2.5 rounded-2xl font-bold hover:bg-emerald-50 hover:text-emerald-700 transition-all text-sm">
                        <span>{labels.full_view_label}</span><ExternalLink size={16} />
                    </a>
                    <a href={src} download className="inline-flex items-center space-x-2 bg-emerald-600 text-white px-5 py-2.5 rounded-2xl font-bold hover:bg-emerald-700 transition-all text-sm">
                        <Download size={16} /><span>{labels.download_label}</span>
                    </a>
                </div>
            </div>
            <div className="rounded-[30px] border-4 border-slate-50 overflow-hidden bg-slate-50 shadow-inner">
                <div className="bg-slate-100 px-6 py-3 flex items-center justify-between border-b border-slate-200">
                    <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 rounded-full bg-red-400" />
                        <div className="w-3 h-3 rounded-full bg-amber-400" />
                        <div className="w-3 h-3 rounded-full bg-emerald-400" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{labels.preview_label}</span>
                </div>
                <object data={src} type="application/pdf" className="w-full h-[620px]">
                    <div className="flex flex-col items-center justify-center h-[420px] p-12 text-center bg-white">
                        <AlertCircle className="text-slate-200 mb-6" size={72} />
                        <h4 className="text-slate-800 font-bold mb-2">{labels.unavailable_heading}</h4>
                        <p className="text-slate-500 text-sm max-w-xs mx-auto">{labels.unavailable_text}</p>
                    </div>
                </object>
            </div>
        </div>
    );
}

export default function AcademicCalendar({ content }: { content: AcademicCalendarContent }) {
    const { hero, overview, semester_structure: structure, note, pdf_viewer: labels } = content;
    const total = structure.events.reduce((s, t) => s + (Number(t.weeks) || 0), 0);

    return (
        <div className="min-h-screen flex flex-col font-sans bg-slate-50">
            <Head title={`${content.browser_title} - BAUST`} />
            <Navbar />
            <PageHero title={hero.title} subtitle={hero.subtitle} />

            <main className="flex-grow w-full max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">

                {/* Undergraduate calendar, week by week */}
                <UndergraduateCalendarSection cal={content.undergraduate_calendar} />

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-10 items-start">
                    {/* Overview + term-structure table */}
                    <div className="xl:col-span-5 space-y-8">
                        <section className="bg-white p-8 md:p-10 rounded-[40px] shadow-xl border border-slate-100 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-8 opacity-5 text-emerald-600 group-hover:scale-110 transition-transform duration-700"><CalendarDays size={140} /></div>
                            <div className="relative z-10">
                                <h3 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                                    <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl mr-4"><Info size={24} /></span>
                                    {overview.heading}
                                </h3>
                                <p className="text-slate-600 text-sm leading-relaxed">
                                    {withHighlights(overview.text, overview.highlighted_phrases)}
                                </p>
                            </div>
                        </section>

                        <div className="bg-white rounded-[40px] shadow-xl border border-slate-100 overflow-hidden">
                            <div className="px-8 py-5 bg-emerald-50/60 border-b border-emerald-100">
                                <h3 className="text-base font-bold text-emerald-900">{structure.heading}</h3>
                            </div>
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="text-left text-slate-400 text-[11px] uppercase tracking-widest">
                                        <th className="px-8 py-3 font-bold">{structure.serial_column}</th>
                                        <th className="px-2 py-3 font-bold">{structure.event_column}</th>
                                        <th className="px-8 py-3 font-bold text-right">{structure.weeks_column}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {structure.events.map((t, idx) => (
                                        <tr key={idx} className="hover:bg-slate-50/60">
                                            <td className="px-8 py-3.5 text-slate-400 font-semibold">{idx + 1}</td>
                                            <td className="px-2 py-3.5 text-slate-700 font-medium">{t.event}</td>
                                            <td className="px-8 py-3.5 text-right font-bold text-slate-800">{t.weeks}</td>
                                        </tr>
                                    ))}
                                    <tr className="bg-emerald-50/50">
                                        <td className="px-8 py-3.5" />
                                        <td className="px-2 py-3.5 font-extrabold text-emerald-800">{structure.total_label}</td>
                                        <td className="px-8 py-3.5 text-right font-extrabold text-emerald-800">{total}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div className="bg-slate-900 text-white p-8 rounded-[40px] shadow-2xl">
                            <h4 className="text-lg font-bold mb-3 flex items-center"><AlertCircle className="mr-2 text-emerald-400" size={20} />{note.heading}</h4>
                            <p className="text-sm text-slate-400 leading-relaxed">{note.text}</p>
                        </div>
                    </div>

                    {/* Graduate calendar (PDF) */}
                    <div className="xl:col-span-7 space-y-8">
                        <div className="flex items-center gap-3 px-2">
                            <GraduationCap className="text-emerald-600" size={22} />
                            <span className="text-sm font-bold text-slate-500 uppercase tracking-widest">{content.graduate_divider_label}</span>
                            <div className="h-px flex-grow bg-slate-200" />
                        </div>
                        <PdfCard doc={content.graduate_calendar} labels={labels} />
                    </div>
                </div>
            </main>
            <AdmissionDisclaimer />
            <Footer />
        </div>
    );
}
