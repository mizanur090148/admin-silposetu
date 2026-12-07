import React, { FormEvent, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Pagination from '@/Components/Pagination';
import Card from '@/Components/ui/Card';
import Kpi from '@/Components/ui/Kpi';
import PageHead from '@/Components/ui/PageHead';
import Pill from '@/Components/ui/Pill';
import { Search } from 'lucide-react';
import { PaginatedData } from '@/types';

interface LogRow {
    id: number;
    actor_name: string | null;
    type: string;
    action: string;
    target: string | null;
    ip: string | null;
    created_at: string;
}

interface Props {
    logs: PaginatedData<LogRow>;
    failedLogins: { id: number; target: string | null; ip: string | null; created_at: string }[];
    summary: { actions_today: number; logins_today: number; failed_24h: number };
    filters: { search: string; per_page: number };
}

const ACTION_LABELS: Record<string, string> = {
    'admin.factories.store': 'নতুন ফ্যাক্টরি',
    'admin.factories.update': 'ফ্যাক্টরি বদল',
    'admin.factories.destroy': 'ফ্যাক্টরি মোছা',
    'admin.factories.plan': 'প্যাকেজ বদল',
    'admin.factories.extendTrial': 'ট্রায়াল বাড়ানো',
    'admin.factories.toggleQr': 'QR স্টিকার বদল',
    'admin.users.store': 'নতুন ইউজার',
    'admin.users.update': 'ইউজার বদল',
    'admin.users.toggleStatus': 'ইউজার চালু/বন্ধ',
    'admin.users.destroy': 'ইউজার মোছা',
    'admin.partners.store': 'নতুন পার্টনার',
    'admin.partners.payout': 'পার্টনার পেমেন্ট',
    'admin.team.store': 'নতুন অ্যাডমিন',
    'admin.team.update': 'অ্যাডমিন বদল',
    'admin.profile.update': 'নিজের প্রোফাইল বদল',
    'admin.profile.password': 'নিজের পাসওয়ার্ড বদল',
    'admin.bills.store': 'নতুন বিল',
    'admin.orders.store': 'নতুন অর্ডার',
};

const when = (iso: string) => new Date(iso).toLocaleString('bn-BD', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function Index({ logs, failedLogins, summary, filters }: Props) {
    const [search, setSearch] = useState(filters.search || '');

    const apply = (overrides: Record<string, string | number> = {}) =>
        router.get(route('admin.security.index'), { ...filters, search, ...overrides }, { preserveState: true, replace: true });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        apply({ page: 1 });
    };

    return (
        <AdminLayout title="নিরাপত্তা ও অডিট লগ">
            <Head title="নিরাপত্তা ও অডিট লগ" />

            <div className="flex flex-col gap-4">
                <PageHead title="নিরাপত্তা ও অডিট লগ" subtitle="কে কখন কী বদলেছে আর কারা ঢুকতে চেয়েছে। এই তালিকা কেউ মুছতে পারে না।" />

                <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
                    <Kpi label="আজ বদল হয়েছে" value={summary.actions_today} />
                    <Kpi label="আজ লগইন" value={summary.logins_today} />
                    <Kpi label="ভুল লগইন (২৪ ঘণ্টা)" value={summary.failed_24h} tone={summary.failed_24h > 0 ? 'alert' : 'default'} />
                </div>

                <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_320px]">
                    <Card title="কার্যকলাপ" flush>
                        <form onSubmit={submit} className="relative border-b border-slate-200 p-3 dark:border-slate-800">
                            <Search className="absolute left-6 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="নাম, কাজ, আইডি বা IP দিয়ে খুঁজুন"
                                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                            />
                        </form>
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-sm">
                                <tbody>
                                    {logs.data.length === 0 && (
                                        <tr>
                                            <td className="px-4 py-10 text-center text-slate-500">কিছু পাওয়া যায়নি</td>
                                        </tr>
                                    )}
                                    {logs.data.map((log) => (
                                        <tr key={log.id} className="border-t border-slate-200 first:border-t-0 dark:border-slate-800">
                                            <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-500">{when(log.created_at)}</td>
                                            <td className="px-3 py-2.5 text-xs">
                                                <b>{log.actor_name ?? '—'}</b> — {ACTION_LABELS[log.action] ?? log.action}
                                                <div className="text-slate-500">{log.target ?? '—'}</div>
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] text-slate-500">{log.ip}</td>
                                            <td className="px-3 py-2.5">{log.type === 'login' && <Pill tone="acc">লগইন</Pill>}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            links={logs.links}
                            from={logs.from}
                            to={logs.to}
                            total={logs.total}
                            perPage={filters.per_page}
                            onPerPageChange={(n) => apply({ per_page: n, page: 1 })}
                            itemName="লগ"
                        />
                    </Card>

                    <Card title="ভুল লগইনের চেষ্টা">
                        <div className="flex flex-col gap-2 text-sm">
                            {failedLogins.length === 0 && <p className="text-slate-500">কোনো ভুল চেষ্টা নেই।</p>}
                            {failedLogins.map((f) => (
                                <div key={f.id} className="rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-800">
                                    <p className="truncate font-semibold">{f.target ?? '—'}</p>
                                    <p className="text-xs text-slate-500">
                                        {when(f.created_at)} · <span className="font-mono">{f.ip}</span>
                                    </p>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
