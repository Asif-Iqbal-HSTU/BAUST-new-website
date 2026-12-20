import { BriefcaseBusiness, GraduationCap, Landmark, Quote, UserRound } from 'lucide-react';

export interface PresidentPosition {
    organization?: string | null;
    designation?: string | null;
}

export interface PresidentInfo {
    name?: string | null;
    /** e.g. "1st" */
    batch?: string | null;
    /** e.g. "Dept. of CSE, BAUST Saidpur" */
    department?: string | null;
    current_organization?: string | null;
    current_designation?: string | null;
    former?: PresidentPosition[] | null;
    message?: string | null;
    image?: string | null;
    /** Cards saved before "current / former" existed. */
    designation?: string | null;
}

const isImageAddress = (v?: string | null) => !!v && /^(\/|https?:\/\/)/i.test(v);

/** True when the card has anything to show. */
export const hasPresident = (p?: PresidentInfo | null): p is PresidentInfo => !!p && !!(p.name || p.message || isImageAddress(p.image));

/** "1st" -> "1st Batch"; "Batch 3" and "3rd batch" stay as written. */
const batchLabel = (batch?: string | null) => {
    const b = (batch ?? '').trim();
    if (!b) return null;
    return /batch/i.test(b) ? b : `${b} Batch`;
};

/** "Designation, Organization", with either part optional. */
const positionLine = (p: PresidentPosition) => [p.designation, p.organization].map((x) => (x ?? '').trim()).filter(Boolean);

/**
 * The "Meet Our President" card of an alumni association (Admin > Departments > Alumni > President).
 *  - "side": a photo card that sits beside the page's introduction.
 *  - "mini": a small photo + name, for a title row.
 */
export default function PresidentCard({ president, association, variant = 'side' }: { president: PresidentInfo; association?: string | null; variant?: 'side' | 'mini' }) {
    const hasPhoto = isImageAddress(president.image);
    const batch = batchLabel(president.batch);
    const study = [batch, (president.department ?? '').trim()].filter(Boolean).join(' · ');
    const current = positionLine({ designation: president.current_designation || president.designation, organization: president.current_organization });

    if (variant === 'mini') {
        return (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/50 py-2 pl-2 pr-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-black/5">
                    {hasPhoto ? <img src={president.image as string} alt={president.name ?? 'President'} className="h-full w-full object-cover object-top" /> : <UserRound className="h-8 w-8" />}
                </div>
                <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700">Meet Our President</span>
                    {president.name && <div className="font-bold leading-snug text-gray-900">{president.name}</div>}
                    {current.length > 0 && <div className="max-w-[18rem] text-xs leading-snug text-gray-600">{current.join(', ')}</div>}
                    {study && <div className="max-w-[18rem] text-[11px] leading-snug text-gray-400">{study}</div>}
                </div>
            </div>
        );
    }

    // "Former Lecturer (UIU, NUB, UU)": positions with the same designation share a line.
    const formerLines: string[] = [];
    const byDesignation = new Map<string, string[]>();
    (president.former ?? []).forEach((f) => {
        const designation = (f.designation ?? '').trim();
        const organization = (f.organization ?? '').trim();
        if (!designation && !organization) return;
        if (!designation) return void formerLines.push(`Formerly at ${organization}`);
        const key = designation.toLowerCase();
        if (!byDesignation.has(key)) byDesignation.set(key, [designation]);
        if (organization) byDesignation.get(key)?.push(organization);
    });
    const groupedFormer = [...[...byDesignation.values()].map(([designation, ...orgs]) => `Former ${designation}${orgs.length ? ` (${orgs.join(', ')})` : ''}`), ...formerLines];

    const facts = [
        batch ? { icon: GraduationCap, text: batch } : null,
        (president.department ?? '').trim() ? { icon: Landmark, text: (president.department as string).trim() } : null,
        ...groupedFormer.map((text) => ({ icon: BriefcaseBusiness, text })),
    ].filter((f): f is { icon: typeof GraduationCap; text: string } => f !== null);

    return (
        <aside className="relative mx-auto w-full max-w-xl shrink-0 overflow-hidden rounded-[2rem] border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50 shadow-xl shadow-emerald-900/10 lg:mx-0 lg:w-[30rem] lg:max-w-none xl:w-[36rem]">
            {/* Faint circuit lines in the corners */}
            <svg aria-hidden="true" width="130" height="110" className="pointer-events-none absolute left-0 top-0 text-emerald-700/15" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M0 40h38l22 22h46" /><circle cx="108" cy="62" r="3" fill="currentColor" stroke="none" />
                <path d="M0 78h20l16 16" /><circle cx="38" cy="96" r="3" fill="currentColor" stroke="none" />
            </svg>
            <svg aria-hidden="true" width="130" height="110" className="pointer-events-none absolute bottom-0 right-0 rotate-180 text-emerald-700/15" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M0 40h38l22 22h46" /><circle cx="108" cy="62" r="3" fill="currentColor" stroke="none" />
                <path d="M0 78h20l16 16" /><circle cx="38" cy="96" r="3" fill="currentColor" stroke="none" />
            </svg>
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 top-1/4 h-64 w-64 rounded-full bg-emerald-200/30 blur-3xl" />

            <div className="relative p-6 sm:p-8">
                {association && <p className="mb-5 text-center text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800 sm:text-left">{association}</p>}

                <div className="grid items-center gap-8 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
                    {/* Title and facts */}
                    <div className="text-center sm:text-left">
                        <h3 className="leading-none text-emerald-800">
                            <span className="block text-5xl text-emerald-700" style={{ fontFamily: "'Playball', 'EB Garamond', cursive" }}>Meet Our</span>
                            <span className="mt-1 block font-poppins text-4xl font-bold uppercase tracking-tight xl:text-[2.6rem]">President</span>
                        </h3>
                        <div aria-hidden="true" className="mx-auto mt-3 w-44 sm:mx-0">
                            <div className="h-1.5 rounded-full bg-gradient-to-r from-emerald-600 via-green-500 to-transparent" />
                            <div className="ml-8 mt-1 h-0.5 rounded-full bg-gradient-to-r from-green-500 to-transparent" />
                        </div>

                        {facts.length > 0 && (
                            <ul className="mt-6 inline-block space-y-3 text-left">
                                {facts.map(({ icon: Icon, text }, i) => (
                                    <li key={i} className="flex items-start gap-3">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-800 text-white shadow-sm"><Icon className="h-4 w-4" /></span>
                                        <span className="pt-1.5 text-sm font-semibold leading-snug text-gray-800">{text}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* Photo in a two-colour ring, name and current position */}
                    <div className="text-center">
                        <div className="relative mx-auto h-48 w-48 xl:h-56 xl:w-56">
                            <div className="h-full w-full rounded-full p-[7px]" style={{ background: 'conic-gradient(from 215deg, #16a34a 0 52%, transparent 52% 55%, #0284c7 55% 90%, transparent 90% 93%, #22c55e 93%)' }}>
                                <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-emerald-50 text-emerald-600 ring-4 ring-white">
                                    {hasPhoto ? <img src={president.image as string} alt={president.name ?? 'President'} className="h-full w-full object-cover object-top" /> : <UserRound className="h-20 w-20" />}
                                </div>
                            </div>
                            <span aria-hidden="true" className="absolute bottom-6 -left-1 h-2.5 w-2.5 rounded-full bg-green-500" />
                            <span aria-hidden="true" className="absolute bottom-2 left-3 h-1.5 w-1.5 rounded-full bg-sky-500" />
                        </div>

                        {president.name && <p className="mt-4 font-poppins text-2xl font-bold leading-tight text-emerald-800">{president.name}</p>}
                        {current.length > 0 && (
                            <>
                                <div aria-hidden="true" className="mx-auto my-2.5 flex w-48 items-center gap-2 text-emerald-700">
                                    <span className="h-px flex-1 bg-emerald-700/50" />
                                    <span className="h-1.5 w-1.5 rotate-45 bg-emerald-700" />
                                    <span className="h-px flex-1 bg-emerald-700/50" />
                                </div>
                                <p className="text-base font-bold leading-snug text-gray-900">{current[0]}</p>
                                {current[1] && <p className="text-base font-semibold leading-snug text-gray-800">{current[1]}</p>}
                            </>
                        )}
                    </div>
                </div>

                {president.message && (
                    <blockquote className="relative mt-7 rounded-2xl border border-emerald-100 bg-white/70 p-4 pl-10 text-sm italic leading-relaxed text-gray-600 whitespace-pre-line">
                        <Quote className="absolute left-3.5 top-4 h-4 w-4 text-emerald-500" />
                        {president.message}
                    </blockquote>
                )}
            </div>
        </aside>
    );
}
