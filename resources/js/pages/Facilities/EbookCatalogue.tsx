import { Link, router } from '@inertiajs/react';
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, ExternalLink, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import SeoHead from '@/components/seo-head';
import Footer from '@/custom_components/Footer';
import Navbar from '@/custom_components/Navbar';
import PageHero from '@/custom_components/PageHero';

interface Book {
    id: number;
    publisher: string;
    isbn: string | null;
    title: string;
    author: string | null;
    year: number | null;
    edition: string | null;
    subject: string | null;
    pages: number | null;
    url: string | null;
}

interface Filters {
    q: string;
    publisher: string;
    subject: string;
    year: string;
}

interface Props {
    books: { data: Book[]; total: number; from: number | null; to: number | null; current_page: number; last_page: number; prev_page_url: string | null; next_page_url: string | null };
    filters: Filters;
    publishers: Record<string, string>;
    counts: Record<string, number>;
    subjects: string[];
    years: number[];
}

const PATH = '/facilities/library/e-books';
const select = 'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 focus:border-emerald-500 focus:outline-none';
const BADGE: Record<string, string> = { wiley: 'bg-sky-50 text-sky-800 ring-sky-200', taylor_francis: 'bg-amber-50 text-amber-800 ring-amber-200' };

export default function EbookCatalogue({ books, filters, publishers, counts, subjects, years }: Props) {
    const [q, setQ] = useState(filters.q);
    const total = Object.values(counts).reduce((a, b) => a + Number(b), 0);
    const filtered = !!(filters.q || filters.publisher || filters.subject || filters.year);

    const go = (change: Partial<Filters>) => {
        const next = { ...filters, q, ...change };
        // A subject belongs to one publisher's list, so changing publisher clears it.
        if ('publisher' in change && change.publisher !== filters.publisher) next.subject = '';
        const params = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== ''));
        router.get(PATH, params, { preserveState: true, preserveScroll: true, replace: true });
    };

    // Search as you type, a moment after the last key.
    const first = useRef(true);
    // Set when the box is emptied by "Clear filters", which already reloads the list itself.
    const skipSearch = useRef(false);
    useEffect(() => {
        if (first.current) { first.current = false; return; }
        if (skipSearch.current) { skipSearch.current = false; return; }
        const timer = setTimeout(() => go({ q }), 350);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q]);

    return (
        <div className="min-h-screen flex flex-col font-sans" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #f8fafc 50%, #f0fdf4 100%)' }}>
            <SeoHead title="E-Book Catalogue - BAUST Library" />
            <Navbar />
            <PageHero title="E-Book Catalogue" subtitle="BAUST Central Library" compact />

            <main className="flex-grow w-full max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
                <Link href="/facilities/library" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-900">
                    <ArrowLeft className="h-4 w-4" /> Back to the Library
                </Link>

                {/* Publishers: totals that also work as filters */}
                <div className="mt-6 flex flex-wrap gap-3">
                    <button type="button" onClick={() => go({ publisher: '' })} className={`rounded-2xl border px-5 py-3 text-left transition-all ${filters.publisher === '' ? 'border-emerald-600 bg-emerald-700 text-white shadow-lg' : 'border-emerald-100 bg-white text-gray-800 hover:border-emerald-300'}`}>
                        <span className="block font-poppins text-2xl font-bold leading-none">{total.toLocaleString()}</span>
                        <span className="mt-1 block text-[11px] font-bold uppercase tracking-wider opacity-80">All e-books</span>
                    </button>
                    {Object.entries(publishers).map(([key, name]) => (
                        <button key={key} type="button" onClick={() => go({ publisher: key })} className={`rounded-2xl border px-5 py-3 text-left transition-all ${filters.publisher === key ? 'border-emerald-600 bg-emerald-700 text-white shadow-lg' : 'border-emerald-100 bg-white text-gray-800 hover:border-emerald-300'}`}>
                            <span className="block font-poppins text-2xl font-bold leading-none">{Number(counts[key] ?? 0).toLocaleString()}</span>
                            <span className="mt-1 block text-[11px] font-bold uppercase tracking-wider opacity-80">{name}</span>
                        </button>
                    ))}
                </div>

                {/* Search and filters */}
                <div className="mt-6 grid gap-3 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm md:grid-cols-[minmax(0,1fr)_16rem_9rem]">
                    <label className="relative block">
                        <span className="sr-only">Search by title, author or ISBN</span>
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title, author or ISBN" className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-emerald-500 focus:outline-none" />
                    </label>
                    <select aria-label="Subject" className={select} value={filters.subject} onChange={(e) => go({ subject: e.target.value })}>
                        <option value="">All subjects</option>
                        {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select aria-label="Year" className={select} value={filters.year} onChange={(e) => go({ year: e.target.value })}>
                        <option value="">Any year</option>
                        {years.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-600">
                    <p aria-live="polite">
                        {books.total === 0 ? 'No books found.' : <>Showing <strong>{books.from?.toLocaleString()}–{books.to?.toLocaleString()}</strong> of <strong>{books.total.toLocaleString()}</strong> {filtered ? 'matching books' : 'books'}</>}
                    </p>
                    {filtered && (
                        <button type="button" onClick={() => { skipSearch.current = q !== ''; setQ(''); router.get(PATH, {}, { preserveState: true, preserveScroll: true, replace: true }); }} className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-900">
                            <X className="h-4 w-4" /> Clear filters
                        </button>
                    )}
                </div>

                {books.total === 0 ? (
                    <div className="mt-6 rounded-2xl border border-dashed border-emerald-200 bg-white/70 p-12 text-center">
                        <BookOpen className="mx-auto h-10 w-10 text-emerald-500" />
                        <p className="mt-3 font-semibold text-gray-800">{total === 0 ? 'The catalogue is being prepared.' : 'No book matches your search.'}</p>
                        {total > 0 && <p className="mt-1 text-sm text-gray-500">Try fewer words, or clear the filters.</p>}
                    </div>
                ) : (
                    <ul className="mt-4 divide-y divide-emerald-100/80 overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm" data-list="ebooks">
                        {books.data.map((book) => (
                            <li key={book.id} className="flex flex-col gap-3 p-4 transition-colors hover:bg-emerald-50/40 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
                                <div className="min-w-0 flex-1">
                                    <h2 className="text-base font-bold leading-snug text-gray-900">
                                        {book.url ? <a href={book.url} target="_blank" rel="noopener noreferrer" className="hover:text-emerald-700 hover:underline">{book.title}</a> : book.title}
                                    </h2>
                                    {book.author && <p className="mt-0.5 text-sm text-gray-600">{book.author}</p>}
                                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-gray-500">
                                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset ${BADGE[book.publisher] ?? 'bg-gray-50 text-gray-700 ring-gray-200'}`}>{publishers[book.publisher] ?? book.publisher}</span>
                                        {book.subject && <span className="font-medium text-emerald-800">{book.subject}</span>}
                                        {book.year && <span>{book.year}</span>}
                                        {book.edition && <span>{book.edition}</span>}
                                        {book.pages && <span>{book.pages} pages</span>}
                                        {book.isbn && <span>ISBN {book.isbn}</span>}
                                    </p>
                                </div>
                                {book.url && (
                                    <a href={book.url} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 sm:self-center">
                                        Read online <ExternalLink className="h-4 w-4" />
                                    </a>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                {books.last_page > 1 && (
                    <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-3">
                        {books.prev_page_url
                            ? <Link href={books.prev_page_url} preserveState className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"><ChevronLeft className="h-4 w-4" /> Previous</Link>
                            : <span className="inline-flex items-center gap-1 rounded-xl border border-gray-100 px-4 py-2 text-sm font-semibold text-gray-300"><ChevronLeft className="h-4 w-4" /> Previous</span>}
                        <span className="text-sm text-gray-600">Page <strong>{books.current_page.toLocaleString()}</strong> of {books.last_page.toLocaleString()}</span>
                        {books.next_page_url
                            ? <Link href={books.next_page_url} preserveState className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">Next <ChevronRight className="h-4 w-4" /></Link>
                            : <span className="inline-flex items-center gap-1 rounded-xl border border-gray-100 px-4 py-2 text-sm font-semibold text-gray-300">Next <ChevronRight className="h-4 w-4" /></span>}
                    </nav>
                )}

                <p className="mt-8 rounded-2xl bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-900">
                    These e-books open on the publisher’s website. Full text is available from the BAUST campus network; for access from elsewhere, contact the Central Library.
                </p>
            </main>

            <Footer />
        </div>
    );
}
