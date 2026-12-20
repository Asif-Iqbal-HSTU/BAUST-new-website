import { CalendarDays, ExternalLink, Images, MapPin, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { deptIcon } from '@/lib/dept-icons';

export interface ActivityPhoto {
    image: string;
    title?: string | null;
    venue?: string | null;
    date?: string | null;
}

export interface ActivityWithPhotos {
    title?: string | null;
    icon?: string | null;
    description?: string | null;
    photos?: ActivityPhoto[] | null;
}

const isWebLink = (v?: string | null): v is string => !!v && /^https?:\/\//i.test(v.trim());

/** A small "opens elsewhere" icon after a committee member's name, when they have a link. */
export function MemberLink({ href, name }: { href?: string | null; name?: string | null }) {
    if (!isWebLink(href)) return null;
    return (
        <a href={href.trim()} target="_blank" rel="noopener noreferrer" aria-label={`${name ?? 'Member'}'s profile (opens in a new tab)`} title="View profile"
            className="ml-1.5 inline-flex translate-y-[2px] text-emerald-600 hover:text-emerald-800" onClick={(e) => e.stopPropagation()}>
            <ExternalLink className="h-4 w-4" />
        </a>
    );
}

/** "2026-11-08" -> "8 November 2026"; anything else is shown as written. */
const formatDate = (value?: string | null) => {
    if (!value) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (!m) return value;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};

function ActivityModal({ activity, onClose }: { activity: ActivityWithPhotos; onClose: () => void }) {
    const Icon = deptIcon(activity.icon);
    const photos = (activity.photos ?? []).filter((p) => p && p.image);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
    }, [onClose]);

    return (
        <div role="dialog" aria-modal="true" aria-label={activity.title ?? 'Activity'} className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6" onClick={onClose}>
            <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start gap-4 border-b border-gray-100 p-5 sm:p-6">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><Icon size={24} /></div>
                    <div className="min-w-0 flex-1">
                        <h3 className="text-xl font-bold leading-tight text-gray-900 sm:text-2xl">{activity.title}</h3>
                        {activity.description && <p className="mt-1 text-sm leading-relaxed text-gray-500">{activity.description}</p>}
                    </div>
                    <button type="button" onClick={onClose} aria-label="Close" className="shrink-0 rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800"><X size={22} /></button>
                </div>

                <div className="overflow-y-auto p-5 sm:p-6">
                    {photos.length > 0 ? (
                        <div className={`grid gap-5 ${photos.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                            {photos.map((photo, i) => {
                                const date = formatDate(photo.date);
                                return (
                                    <figure key={`${photo.image}-${i}`} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                                        <a href={photo.image} target="_blank" rel="noopener noreferrer" className="block bg-gray-100">
                                            <img src={photo.image} alt={photo.title || activity.title || ''} loading="lazy" decoding="async" className={`w-full object-cover ${photos.length === 1 ? 'max-h-[60vh]' : 'aspect-[4/3]'}`} />
                                        </a>
                                        {(photo.title || photo.venue || date) && (
                                            <figcaption className="px-4 py-3">
                                                {photo.title && <div className="font-semibold leading-snug text-gray-900">{photo.title}</div>}
                                                {(photo.venue || date) && (
                                                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                                                        {photo.venue && <span className="inline-flex items-center gap-1"><MapPin size={13} className="text-emerald-600" />{photo.venue}</span>}
                                                        {date && <span className="inline-flex items-center gap-1"><CalendarDays size={13} className="text-emerald-600" />{date}</span>}
                                                    </div>
                                                )}
                                            </figcaption>
                                        )}
                                    </figure>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center px-4 py-10 text-center">
                            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Images size={30} /></div>
                            <p className="text-lg font-semibold text-gray-900">Photos will be shared here soon</p>
                            <p className="mt-1 max-w-md text-sm leading-relaxed text-gray-500">Moments from this activity will appear on this page after the next event. Please check back later.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

/**
 * Makes activity cards open a photo gallery: spread `cardProps(activity)` on each card and
 * render `modal` once on the page.
 */
export function useActivityModal() {
    const [active, setActive] = useState<ActivityWithPhotos | null>(null);
    const close = useCallback(() => setActive(null), []);

    const cardProps = (activity: ActivityWithPhotos) => ({
        role: 'button' as const,
        tabIndex: 0,
        style: { cursor: 'pointer' },
        'aria-label': `${activity.title ?? 'Activity'}: view photos`,
        onClick: () => setActive(activity),
        onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActive(activity);
            }
        },
    });

    return { cardProps, modal: active ? <ActivityModal activity={active} onClose={close} /> : null };
}
