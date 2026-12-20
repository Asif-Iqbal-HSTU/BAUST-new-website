import { ArrowDown } from 'lucide-react';
import type { ReactNode } from 'react';

interface Stat {
    value: string;
    label: string;
}

/** "300+ Alumni" -> { value: "300+", label: "Alumni" }; "450" -> { value: "450", label: fallback }. */
const countStat = (text: string | null | undefined, fallback: string): Stat | null => {
    const t = (text ?? '').trim();
    if (!t) return null;
    const m = t.match(/^([\d,.]+\s*\+?)\s*(.*)$/);
    return m ? { value: m[1].replace(/\s+/g, ''), label: m[2].trim() || fallback } : { value: t, label: fallback };
};

/** "Est. 2019" -> { value: "2019", label: "Established" }. */
const yearStat = (text: string | null | undefined): Stat | null => {
    const t = (text ?? '').trim();
    if (!t) return null;
    return { value: t.match(/\d{4}/)?.[0] ?? t.replace(/^est\.?\s*/i, ''), label: 'Established' };
};

/**
 * The top of an alumni page: a label, the "Building a Legacy" heading, the introduction,
 * a strip of figures and two jump buttons, with the President card (children) beside it.
 */
export default function AlumniHero({ label, text, memberCount, established, committeeCount = 0, activityCount = 0, children }: {
    /** The association's name, shown as a small label above the heading. */
    label?: string | null;
    text?: string | null;
    memberCount?: string | null;
    established?: string | null;
    committeeCount?: number;
    activityCount?: number;
    /** The President card. */
    children?: ReactNode;
}) {
    const stats = [
        countStat(memberCount, 'Alumni'),
        yearStat(established),
        committeeCount > 0 ? { value: String(committeeCount), label: 'Committee' } : null,
        activityCount > 0 ? { value: String(activityCount), label: 'Activities' } : null,
    ].filter((s): s is Stat => s !== null);

    return (
        <div className="relative mb-20 overflow-hidden rounded-[2.5rem] bg-white/60 p-6 ring-1 ring-emerald-100/70 sm:p-10 lg:p-12">
            {/* Soft glow and circuit lines behind the text */}
            <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-emerald-200/40 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/3 h-56 w-56 rounded-full bg-teal-100/50 blur-3xl" />
            <svg aria-hidden="true" width="150" height="120" className="pointer-events-none absolute left-0 top-0 text-emerald-700/15" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M0 34h44l22 22h52" /><circle cx="120" cy="56" r="3" fill="currentColor" stroke="none" />
                <path d="M0 74h22l18 18" /><circle cx="42" cy="94" r="3" fill="currentColor" stroke="none" />
            </svg>

            <div className="relative flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 max-w-3xl">
                    {label && (
                        <p className="mb-4 flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                            <span aria-hidden="true" className="h-0.5 w-10 rounded-full bg-emerald-600" />
                            {label}
                        </p>
                    )}
                    <h2 className="text-4xl font-bold leading-[1.1] text-gray-900 sm:text-5xl">
                        Building a{' '}
                        <span className="pr-1 text-5xl font-normal text-emerald-700 sm:text-6xl" style={{ fontFamily: "'Playball', 'EB Garamond', cursive" }}>Legacy</span>
                    </h2>
                    <div aria-hidden="true" className="mt-3 w-40">
                        <div className="h-1.5 rounded-full bg-gradient-to-r from-emerald-600 via-green-500 to-transparent" />
                        <div className="ml-8 mt-1 h-0.5 rounded-full bg-gradient-to-r from-green-500 to-transparent" />
                    </div>

                    {text && <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-gray-600">{text}</p>}

                    {stats.length > 0 && (
                        <div className="mt-8 grid max-w-xl grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
                            {stats.map((s) => (
                                <div key={s.label} className="border-l-2 border-emerald-300 pl-4">
                                    <p className="font-poppins text-3xl font-bold leading-none text-emerald-800 sm:text-4xl">{s.value}</p>
                                    <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-500">{s.label}</p>
                                </div>
                            ))}
                        </div>
                    )}

                    {(committeeCount > 0 || activityCount > 0) && (
                        <div className="mt-8 flex flex-wrap gap-3">
                            {committeeCount > 0 && (
                                <a href="#committee" className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/10 transition-all hover:bg-emerald-800">
                                    Meet the committee <ArrowDown className="h-4 w-4" />
                                </a>
                            )}
                            {activityCount > 0 && (
                                <a href="#activities" className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-5 py-3 text-sm font-bold text-emerald-800 transition-all hover:bg-emerald-50">
                                    See our activities <ArrowDown className="h-4 w-4" />
                                </a>
                            )}
                        </div>
                    )}
                </div>
                {children}
            </div>
        </div>
    );
}
