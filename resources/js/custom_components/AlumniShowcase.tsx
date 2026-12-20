import { BriefcaseBusiness, Download, ExternalLink, Eye, GraduationCap, History, Images, Quote, School, X, Zap } from 'lucide-react';
import { useEffect, useState, type HTMLAttributes } from 'react';

import { MemberLink, type ActivityWithPhotos } from '@/custom_components/AlumniExtras';
import { deptIcon } from '@/lib/dept-icons';

export interface CommitteePerson {
    role?: string | null;
    name?: string | null;
    designation?: string | null;
    image?: string | null;
    link?: string | null;
    /** e.g. "BSc in CSE, BAUST, Batch 1 (2015)" */
    batch?: string | null;
    education?: string | null;
    /** One position per line. */
    experience?: string | null;
    message?: string | null;
}

const isImageAddress = (v?: string | null) => !!v && /^(\/|https?:\/\/)/i.test(v);

/** "Md. Shohidul Islam Bulbul" -> "SB" (titles such as Md., Dr., S. M. are skipped). */
const initials = (name?: string | null) => {
    const words = (name ?? '').split(/\s+/).filter((w) => w && !/^(md|mst|mr|mrs|ms|dr|prof|engr)\.?$/i.test(w) && !/^[A-Za-z]\.$/.test(w));
    const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
    return picked.map((w) => w[0]?.toUpperCase() ?? '').join('') || '•';
};

/** The office bearers who lead the committee; everyone else goes in the roster. */
const LEADER_ROLE = /president|chair|general secretary|\(gs\)|joint secretary|treasurer|convener|advis/i;

function Portrait({ person, size }: { person: CommitteePerson; size: 'xl' | 'lg' | 'sm' }) {
    const box = size === 'xl' ? 'h-32 w-32 text-4xl ring-4' : size === 'lg' ? 'h-28 w-28 text-3xl ring-4' : 'h-12 w-12 text-sm ring-2';
    return (
        <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 font-poppins font-bold text-white shadow-md ring-white ${box}`}>
            {isImageAddress(person.image)
                ? <img src={person.image as string} alt={person.name ?? ''} loading="lazy" className="h-full w-full object-cover object-top" />
                : <span aria-hidden="true">{initials(person.name)}</span>}
        </div>
    );
}

const RING = 'conic-gradient(from 215deg, #16a34a 0 55%, #0284c7 55% 90%, #22c55e 90%)';

/** A member's full profile, opened by clicking them in the committee. */
function MemberModal({ person, onClose }: { person: CommitteePerson; onClose: () => void }) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
    }, [onClose]);

    const experience = (person.experience ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const link = /^https?:\/\//i.test(person.link ?? '') ? (person.link as string) : null;
    const facts = [
        person.designation ? { icon: BriefcaseBusiness, label: 'Current position', lines: [person.designation] } : null,
        person.batch ? { icon: GraduationCap, label: 'Batch and year', lines: [person.batch] } : null,
        person.education ? { icon: School, label: 'Highest education', lines: [person.education] } : null,
        experience.length ? { icon: History, label: 'Previous experience', lines: experience } : null,
    ].filter((f): f is { icon: typeof History; label: string; lines: string[] } => f !== null);

    return (
        <div role="dialog" aria-modal="true" aria-label={person.name ?? 'Committee member'} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
            <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-600 px-6 pb-16 pt-6 text-center">
                    {person.role && <span className="text-[11px] font-black uppercase tracking-[0.2em] text-emerald-50">{person.role}</span>}
                </div>
                <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"><X className="h-5 w-5" /></button>
                <div className="-mt-14 flex justify-center">
                    <div className="rounded-full p-1" style={{ background: RING }}><Portrait person={person} size="xl" /></div>
                </div>

                <div className="px-6 pb-7 pt-3 sm:px-8">
                    <h3 className="text-center text-2xl font-bold leading-tight text-gray-900">{person.name}</h3>

                    {person.message && (
                        <blockquote className="relative mt-5 rounded-2xl bg-emerald-50/70 p-4 pl-10 text-sm italic leading-relaxed text-gray-700 whitespace-pre-line">
                            <Quote className="absolute left-3.5 top-4 h-4 w-4 text-emerald-500" />
                            {person.message.replace(/^["“]+|["”]+$/g, '')}
                        </blockquote>
                    )}

                    {facts.length > 0 && (
                        <dl className="mt-5 space-y-4">
                            {facts.map(({ icon: Icon, label, lines }) => (
                                <div key={label} className="flex gap-3">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-800 text-white"><Icon className="h-4 w-4" /></span>
                                    <div className="min-w-0">
                                        <dt className="text-[10px] font-black uppercase tracking-widest text-gray-400">{label}</dt>
                                        {lines.map((line, i) => <dd key={i} className="text-sm font-medium leading-snug text-gray-800">{line}</dd>)}
                                    </div>
                                </div>
                            ))}
                        </dl>
                    )}

                    {link && (
                        <a href={link} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800">
                            <ExternalLink className="h-4 w-4" /> View profile
                        </a>
                    )}
                </div>
            </div>
        </div>
    );
}

/**
 * "Meet Your Committee": the office bearers as large round portraits in a row,
 * then everyone else as a compact roster. No card boxes.
 */
export function CommitteeShowcase({ committee, pdf, className = '' }: { committee: CommitteePerson[]; pdf?: string | null; className?: string }) {
    const [open, setOpen] = useState<CommitteePerson | null>(null);
    const people = committee.filter((p) => p && (p.name || p.role));
    if (people.length === 0 && !pdf) return null;

    let leaders = people.filter((p) => LEADER_ROLE.test(p.role ?? ''));
    if (leaders.length === 0) leaders = people.slice(0, Math.min(3, people.length));
    const others = people.filter((p) => !leaders.includes(p));
    // Clicking a member opens their full profile (batch, education, experience, message).
    const clickable = (person: CommitteePerson) => ({
        role: 'button',
        tabIndex: 0,
        'aria-label': `${person.name ?? 'Member'}: view profile`,
        onClick: () => setOpen(person),
        onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(person); } },
    });

    return (
        <section id="committee" className={`scroll-mt-32 ${className}`}>
            <div className="mb-12 flex flex-wrap items-center gap-4">
                <h2 className="text-3xl font-bold text-gray-900">Meet Your Committee</h2>
                <div className="hidden h-px flex-grow bg-emerald-100 sm:block" />
                {pdf && (
                    <div className="flex gap-2">
                        <a href={pdf} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition-all hover:bg-emerald-700">
                            <Eye size={16} /> View PDF
                        </a>
                        <a href={pdf} download className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-700 transition-all hover:bg-gray-50">
                            <Download size={16} /> Download
                        </a>
                    </div>
                )}
            </div>

            {/* With many office bearers the first one (the President) stands alone above the rest. */}
            {(leaders.length >= 5 ? [leaders.slice(0, 1), leaders.slice(1)] : [leaders]).filter((row) => row.length > 0).map((row, r) => (
                <ul key={r} className={`flex flex-wrap justify-center gap-x-6 gap-y-10 ${r > 0 ? 'mt-10' : ''}`}>
                    {row.map((person, i) => (
                        <li key={i} {...clickable(person)} className="group flex w-40 cursor-pointer flex-col items-center rounded-2xl text-center outline-none focus-visible:ring-4 focus-visible:ring-emerald-200 sm:w-44">
                            <div className="rounded-full p-1 transition-transform duration-300 group-hover:-translate-y-1" style={{ background: RING }}>
                                <Portrait person={person} size="lg" />
                            </div>
                            <span className="mt-4 text-[10px] font-black uppercase tracking-widest text-emerald-700">{person.role}</span>
                            <h3 className="mt-1 text-base font-bold leading-snug text-gray-900 group-hover:text-emerald-700">{person.name}<MemberLink href={person.link} name={person.name ?? ''} /></h3>
                            {person.designation && <p className="mt-1 text-xs leading-snug text-gray-500">{person.designation}</p>}
                        </li>
                    ))}
                </ul>
            ))}

            {others.length > 0 && (
                <ul className={`grid grid-cols-1 gap-x-10 md:grid-cols-2 lg:grid-cols-3 ${leaders.length > 0 ? 'mt-14 border-t border-emerald-100 pt-6' : ''}`}>
                    {others.map((person, i) => (
                        <li key={i} {...clickable(person)} className="group flex cursor-pointer items-center gap-4 border-b border-emerald-100/70 py-4 outline-none transition-colors hover:bg-emerald-50/60 focus-visible:bg-emerald-50">
                            <Portrait person={person} size="sm" />
                            <div className="min-w-0">
                                <h3 className="text-sm font-bold leading-snug text-gray-900 group-hover:text-emerald-700">{person.name}<MemberLink href={person.link} name={person.name ?? ''} /></h3>
                                {person.role && <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">{person.role}</p>}
                                {person.designation && <p className="mt-0.5 text-xs leading-snug text-gray-500">{person.designation}</p>}
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {open && <MemberModal person={open} onClose={() => setOpen(null)} />}
        </section>
    );
}

// Colour tiles (activities without photos yet) cycle through these.
const TILE_COLOURS = ['from-emerald-700 to-teal-600', 'from-emerald-900 to-emerald-700', 'from-teal-700 to-sky-700', 'from-green-700 to-emerald-600'];

/**
 * "Our Activities" as a mosaic: each activity is a tile showing its first photo
 * (or a colour tile with its icon), the first one large. Clicking opens its photos.
 */
export function ActivityMosaic({ activities, cardProps, subtitle = 'Core events and initiatives organized by the association', className = '' }: {
    activities: ActivityWithPhotos[];
    cardProps: (activity: ActivityWithPhotos) => HTMLAttributes<HTMLElement>;
    subtitle?: string;
    className?: string;
}) {
    const list = activities.filter((a) => a && a.title);
    if (list.length === 0) return null;

    return (
        <section id="activities" className={`scroll-mt-32 ${className}`}>
            <div className="mb-12 flex items-center justify-between">
                <div>
                    <h2 className="mb-2 text-3xl font-bold text-gray-900">Our Activities</h2>
                    <p className="font-medium text-gray-500">{subtitle}</p>
                </div>
                <div className="ml-12 hidden h-px flex-grow bg-gradient-to-r from-emerald-100 to-transparent md:block" />
            </div>

            <div className="grid grid-flow-dense auto-rows-[11rem] grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                {list.map((activity, i) => {
                    const Icon = deptIcon(activity.icon, Zap);
                    const photos = (activity.photos ?? []).filter((p) => isImageAddress(p?.image));
                    const cover = photos[0]?.image;
                    const big = i === 0 && list.length > 2;
                    return (
                        <div
                            key={i}
                            {...cardProps(activity)}
                            className={`group relative overflow-hidden rounded-3xl text-white shadow-sm outline-none transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:ring-4 focus-visible:ring-emerald-300 ${big ? 'col-span-2 row-span-2' : ''} ${cover ? 'bg-gray-900' : `bg-gradient-to-br ${TILE_COLOURS[i % TILE_COLOURS.length]}`}`}
                        >
                            {cover ? (
                                <>
                                    <img src={cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/90 via-emerald-950/30 to-transparent" />
                                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm">
                                        <Images className="h-3.5 w-3.5" /> {photos.length}
                                    </span>
                                </>
                            ) : (
                                <Icon aria-hidden="true" className={`absolute -bottom-6 -right-6 opacity-15 transition-transform duration-700 group-hover:scale-110 ${big ? 'h-56 w-56' : 'h-32 w-32'}`} />
                            )}
                            <div className={`absolute inset-x-0 bottom-0 ${big ? 'p-6 sm:p-8' : 'p-4'}`}>
                                <span className={`mb-2 flex items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm ${big ? 'h-11 w-11' : 'h-8 w-8'}`}>
                                    <Icon className={big ? 'h-6 w-6' : 'h-4 w-4'} />
                                </span>
                                <h3 className={`font-bold leading-tight ${big ? 'text-2xl sm:text-3xl' : 'text-base'}`}>{activity.title}</h3>
                                {activity.description && (
                                    <p className={`mt-1 overflow-hidden text-white/80 ${big ? 'max-w-md text-sm leading-relaxed sm:text-base' : 'line-clamp-2 text-xs leading-snug'}`}>{activity.description}</p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
