import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, KeyRound, Search, UserRound } from 'lucide-react';
import { FormEvent, useState } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData } from '@/types';

interface Account {
    id: number;
    name: string;
    email: string;
    role: string | null;
    department: string | null;
    otherEmails: string[];
    createdAt: string | null;
}
interface Props {
    email: string;
    account: Account | null;
    matches: Account[];
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'User Passwords', href: '/admin/user-passwords' },
];

const roleLabel = (role: string | null) => (role ? role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '—');

export default function UserPasswords({ email, account, matches }: Props) {
    const { flash } = usePage<SharedData>().props;
    const [query, setQuery] = useState(email);
    const form = useForm({ password: '', password_confirmation: '' });

    const search = (e: FormEvent) => {
        e.preventDefault();
        router.get('/admin/user-passwords', query.trim() ? { email: query.trim() } : {}, { preserveState: false });
    };

    const save = (e: FormEvent) => {
        e.preventDefault();
        if (!account) return;
        form.put(`/admin/user-passwords/${account.id}`, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="User Passwords" />
            <div className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-bold text-emerald-800 dark:text-emerald-300">User Passwords</h1>
                    <p className="mt-1 text-sm text-neutral-500">
                        Find an account by its email and set a new password. The person can log in with it right away; any devices
                        where they were signed in are signed out.
                    </p>
                </div>

                {flash?.success && (
                    <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                        {flash.success}
                    </div>
                )}

                <form onSubmit={search} className="flex flex-col gap-2 sm:flex-row">
                    <Input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="name@baust.edu.bd"
                        autoFocus={!account}
                        className="flex-1"
                        aria-label="Email"
                    />
                    <Button type="submit">
                        <Search className="size-4" /> Search
                    </Button>
                </form>

                {email && !account && (
                    <div className="rounded-lg border border-neutral-200 p-4 text-sm dark:border-neutral-800">
                        {matches.length === 0 ? (
                            <p className="text-neutral-600 dark:text-neutral-400">No account found for “{email}”.</p>
                        ) : (
                            <>
                                <p className="mb-2 text-neutral-600 dark:text-neutral-400">No exact match. Accounts with a similar email:</p>
                                <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                    {matches.map((m) => (
                                        <li key={m.id}>
                                            <Link
                                                href={`/admin/user-passwords?email=${encodeURIComponent(m.email)}`}
                                                className="flex flex-wrap items-baseline justify-between gap-2 py-2 hover:text-emerald-700"
                                            >
                                                <span className="font-medium">{m.email}</span>
                                                <span className="text-xs text-neutral-500">
                                                    {m.name} · {roleLabel(m.role)}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </div>
                )}

                {account && (
                    <div className="space-y-5 rounded-lg border border-neutral-200 p-4 md:p-5 dark:border-neutral-800">
                        <div className="flex items-start gap-3">
                            <div className="rounded-full bg-emerald-100 p-2 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                <UserRound className="size-5" />
                            </div>
                            <div className="min-w-0 text-sm">
                                <p className="font-semibold text-neutral-900 dark:text-neutral-100">{account.name}</p>
                                <p className="break-all text-neutral-600 dark:text-neutral-400">{account.email}</p>
                                <p className="mt-1 text-xs text-neutral-500">
                                    {roleLabel(account.role)}
                                    {account.department ? ` · ${account.department.toUpperCase()}` : ''}
                                    {account.createdAt ? ` · created ${account.createdAt}` : ''}
                                </p>
                                {account.otherEmails.length > 0 && (
                                    <p className="mt-1 text-xs text-neutral-500">Also logs in with: {account.otherEmails.join(', ')}</p>
                                )}
                            </div>
                        </div>

                        <form onSubmit={save} className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="password">New password</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    autoComplete="new-password"
                                    value={form.data.password}
                                    onChange={(e) => form.setData('password', e.target.value)}
                                    autoFocus
                                />
                                <InputError message={form.errors.password} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="password_confirmation">Confirm new password</Label>
                                <Input
                                    id="password_confirmation"
                                    type="password"
                                    autoComplete="new-password"
                                    value={form.data.password_confirmation}
                                    onChange={(e) => form.setData('password_confirmation', e.target.value)}
                                />
                                <InputError message={form.errors.password_confirmation} />
                            </div>
                            <Button type="submit" disabled={form.processing}>
                                <KeyRound className="size-4" /> Set password
                            </Button>
                        </form>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
