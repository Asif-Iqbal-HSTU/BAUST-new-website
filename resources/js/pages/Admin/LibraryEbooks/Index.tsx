import { Head, router, useForm, usePage } from '@inertiajs/react';
import { ExternalLink, FileSpreadsheet, Loader2, Trash2, Upload } from 'lucide-react';

import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';

interface Publisher {
    key: string;
    name: string;
    total: number;
    updated_at: string | null;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Library E-Books', href: '/admin/library-ebooks' }];

function PublisherCard({ publisher }: { publisher: Publisher }) {
    const form = useForm<{ publisher: string; file: File | null }>({ publisher: publisher.key, file: null });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.data.file) return;
        if (publisher.total > 0 && !confirm(`Replace the ${publisher.total.toLocaleString()} ${publisher.name} books with the ones in this file?`)) return;
        form.post('/admin/library-ebooks', { forceFormData: true, preserveScroll: true, onSuccess: () => form.reset('file') });
    };

    return (
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900" data-publisher={publisher.key}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-lg font-bold text-emerald-800 dark:text-emerald-300">{publisher.name}</h2>
                    <p className="mt-1 text-sm text-neutral-500">
                        <strong className="text-neutral-800 dark:text-neutral-200">{publisher.total.toLocaleString()}</strong> books in the catalogue
                        {publisher.updated_at && <> · imported {new Date(publisher.updated_at.replace(' ', 'T') + (publisher.updated_at.includes('Z') ? '' : 'Z')).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</>}
                    </p>
                </div>
                {publisher.total > 0 && (
                    <button type="button" onClick={() => confirm(`Remove all ${publisher.name} books from the catalogue?`) && router.delete(`/admin/library-ebooks/${publisher.key}`, { preserveScroll: true })} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30">
                        <Trash2 className="h-4 w-4" /> Remove list
                    </button>
                )}
            </div>

            <form onSubmit={submit} className="mt-5 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-5 dark:border-neutral-800">
                <label className="inline-flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-neutral-300 px-3 py-2.5 text-sm text-neutral-600 hover:border-emerald-400 dark:border-neutral-700 dark:text-neutral-300">
                    <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span className="truncate">{form.data.file ? form.data.file.name : 'Choose the Excel title list (.xlsx)'}</span>
                    <input type="file" accept=".xlsx" className="sr-only" onChange={(e) => form.setData('file', e.target.files?.[0] ?? null)} />
                </label>
                <button type="submit" disabled={!form.data.file || form.processing} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">
                    {form.processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    {form.processing ? 'Importing…' : publisher.total > 0 ? 'Replace list' : 'Import list'}
                </button>
            </form>
            {form.errors.file && <p className="mt-2 text-sm font-semibold text-red-600">{form.errors.file}</p>}
            {form.errors.publisher && <p className="mt-2 text-sm font-semibold text-red-600">{form.errors.publisher}</p>}
        </section>
    );
}

export default function LibraryEbooksIndex({ publishers }: { publishers: Publisher[] }) {
    const flash = (usePage().props as { flash?: { success?: string } }).flash;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Library E-Books" />
            <div className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Library E-Books</h1>
                        <p className="mt-1 text-sm text-neutral-500">Upload a publisher’s Excel title list to replace its books in the e-book catalogue.</p>
                    </div>
                    <a href="/facilities/library/e-books" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline">
                        View the catalogue <ExternalLink className="h-4 w-4" />
                    </a>
                </div>

                {flash?.success && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800" role="status">{flash.success}</p>}

                {publishers.map((p) => <PublisherCard key={p.key} publisher={p} />)}

                <p className="rounded-xl bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-500 dark:bg-neutral-800/50">
                    The file must be an .xlsx workbook whose first sheet has a heading row with at least an “ISBN” and a “Title” (or “Name of O-Book”) column. Author, Year, Edition, Subject, Page Count and the link (URL / Hyperlink) columns are read when present; prices are ignored. Uploading replaces that publisher’s whole list.
                </p>
            </div>
        </AppLayout>
    );
}
