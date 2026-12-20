import React from 'react';
import { Head, Link } from '@inertiajs/react';
import Navbar from '@/custom_components/Navbar';
import Footer from '@/custom_components/Footer';
import PageHero from '@/custom_components/PageHero';
import NoticeMedia from '@/custom_components/NoticeMedia';
import { linkify } from '@/lib/linkify';
import { type IqacListItem } from './Index';
import { ArrowLeft, ArrowRight, CalendarDays, Download, FileText, ShieldCheck } from 'lucide-react';

const glass = 'bg-white/55 backdrop-blur-2xl border border-white/60 shadow-[0_10px_40px_-12px_rgba(2,44,34,0.18)]';

interface IqacItem extends IqacListItem {
    body: string | null;
    image: string | null;
    photos?: string[];
    attachment: string | null;
}

interface Props {
    type: 'events' | 'notices';
    typeLabel: string;
    item: IqacItem;
    others: IqacListItem[];
}

const isImage = (path: string) => /\.(jpe?g|png|webp|gif)$/i.test(path);
const isPdf = (path: string) => /\.pdf$/i.test(path);

/** One IQAC event or notice, opened from the IQAC page. */
export default function IqacShow({ type, typeLabel, item, others }: Props) {
    const paragraphs = (item.body ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    const TypeIcon = type === 'events' ? CalendarDays : ShieldCheck;
    const fileName = item.attachment?.split('/').pop()?.replace(/^[A-Za-z0-9]{8}-/, '') ?? '';
    const photos = item.photos ?? [];
    const hasContent = paragraphs.length > 0 || item.image || photos.length > 0 || item.attachment;

    return (
        <div className="relative min-h-screen flex flex-col font-sans bg-gradient-to-br from-emerald-50 via-teal-50/50 to-white overflow-x-clip">
            <Head title={`${item.title} - IQAC - BAUST`} />

            <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
                <div className="absolute -top-32 -left-24 w-[38rem] h-[38rem] bg-emerald-300/40 rounded-full blur-[120px]" />
                <div className="absolute top-1/3 -right-32 w-[34rem] h-[34rem] bg-teal-300/40 rounded-full blur-[120px]" />
            </div>

            <Navbar />
            <PageHero title="Institutional Quality Assurance Cell" subtitle={`IQAC · ${typeLabel}`} compact />

            <main className="flex-grow w-full max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
                <Link href="/iqac" className="mb-6 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-emerald-600 transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Back to IQAC
                </Link>

                <div className="grid lg:grid-cols-3 gap-8 items-start">
                    <article className={`${glass} lg:col-span-2 rounded-[2.5rem] p-6 sm:p-9 lg:p-12 space-y-7`}>
                        <header className="space-y-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600/10 text-emerald-800 text-[11px] font-bold uppercase tracking-[0.15em]">
                                    <TypeIcon className="w-3.5 h-3.5" /> {typeLabel}
                                </span>
                                {item.date && (
                                    <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold">{item.date}</span>
                                )}
                            </div>
                            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-emerald-950 leading-tight">{item.title}</h1>
                        </header>

                        {item.image && (
                            <img src={item.image} alt={item.title} className="w-full max-h-[34rem] object-cover rounded-3xl border border-white/70 shadow-sm" />
                        )}

                        {paragraphs.length > 0 && (
                            <div className="space-y-4">
                                {paragraphs.map((p, i) => (
                                    <p key={i} className="text-gray-700 text-[16px] leading-relaxed whitespace-pre-line">{linkify(p)}</p>
                                ))}
                            </div>
                        )}

                        {photos.length > 0 && (
                            <NoticeMedia
                                files={photos.map((path, i) => ({ id: i, kind: 'photo' as const, path, name: null, caption: null, extension: null, size: null }))}
                            />
                        )}

                        {item.attachment && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/70 border border-emerald-100 p-4">
                                    <div className="w-11 h-11 rounded-xl bg-emerald-600/10 flex items-center justify-center text-emerald-700 flex-shrink-0">
                                        <FileText className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0 flex-grow">
                                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Attachment</p>
                                        <p className="truncate text-sm font-semibold text-gray-700">{fileName}</p>
                                    </div>
                                    <a
                                        href={item.attachment}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-2 rounded-xl bg-[#0f5132] hover:bg-[#0a3622] px-4 py-2.5 text-sm font-bold text-white transition-colors"
                                    >
                                        <Download className="w-4 h-4" /> Open
                                    </a>
                                </div>
                                {isPdf(item.attachment) && (
                                    <iframe src={item.attachment} title={fileName} className="hidden md:block w-full h-[42rem] rounded-2xl border border-emerald-100 bg-white" />
                                )}
                                {isImage(item.attachment) && (
                                    <img src={item.attachment} alt={fileName} className="w-full rounded-2xl border border-emerald-100" />
                                )}
                            </div>
                        )}

                        {!hasContent && (
                            <p className="rounded-2xl bg-emerald-50/80 border border-emerald-100 p-5 text-sm text-emerald-900">
                                More details about this {type === 'events' ? 'event' : 'notice'} will be posted here soon.
                            </p>
                        )}
                    </article>

                    {others.length > 0 && (
                        <aside className={`${glass} rounded-[2rem] p-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto`}>
                            <h2 className="px-4 pt-3 pb-2 text-xs font-black uppercase tracking-[0.2em] text-emerald-700">More {typeLabel}</h2>
                            <div className="divide-y divide-emerald-100/70">
                                {others.map((o) => (
                                    <Link key={o.slug} href={`/iqac/${type}/${o.slug}`} className="group flex items-start gap-3 rounded-xl p-4 hover:bg-white/60 transition-colors">
                                        <ArrowRight className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0 group-hover:translate-x-1 transition-transform" />
                                        <div>
                                            <p className="text-sm font-semibold text-gray-700 leading-snug group-hover:text-emerald-800 transition-colors">{o.title}</p>
                                            {o.date && <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-emerald-600/80">{o.date}</p>}
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </aside>
                    )}
                </div>
            </main>

            <Footer />
        </div>
    );
}
