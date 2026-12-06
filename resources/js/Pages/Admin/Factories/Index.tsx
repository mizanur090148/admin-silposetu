import React, { useState, FormEvent } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Pagination from '@/Components/Pagination';
import Card from '@/Components/ui/Card';
import Kpi from '@/Components/ui/Kpi';
import PageHead from '@/Components/ui/PageHead';
import Pill, { PillTone } from '@/Components/ui/Pill';
import TenantTabs, { TenantCounts } from '@/Components/ui/TenantTabs';
import { Building2, Eye, Pencil, Plus, QrCode, Search, Trash2, Upload } from 'lucide-react';
import { Factory, PaginatedData } from '@/types';
import { getPlanMeta } from '@/utils/labels';

interface Props {
    tenantCounts: TenantCounts;
    factories: PaginatedData<Factory>;
    summary: {
        total_factories: number;
        total_configured_machines: number;
        tracked_machines: number;
        qr_enabled: number;
    };
    plans: string[];
    filters: {
        search: string;
        plan_code: string;
        billing_cycle: string;
        qr_sticker: string;
        health: string;
        per_page: number;
    };
}

const PLAN_NAMES: Record<string, string> = { s: 'স্টার্টার', g: 'গ্রোথ', p: 'প্রো', e: 'এন্টারপ্রাইজ', free: 'ফ্রি' };

const selectClass = 'rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900';

/** Subscription state of a factory, derived from its trial end date. */
function subscriptionState(trialEndsAt: string | null): { tone: PillTone; label: string; note?: string } {
    if (!trialEndsAt) {
        return { tone: 'ok', label: 'চালু' };
    }

    const days = Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / 86_400_000);
    if (days < 0) {
        return { tone: 'bad', label: 'ট্রায়াল শেষ' };
    }

    return { tone: days <= 7 ? 'warn' : 'acc', label: 'ফ্রি ট্রায়াল', note: `${days} দিন বাকি` };
}

export default function Index({ tenantCounts, factories, summary, plans, filters }: Props) {
    const [search, setSearch] = useState(filters.search || '');

    const applyFilter = (overrides: Record<string, string | number>) => {
        router.get(route('admin.factories.index'), { ...filters, search, ...overrides }, { preserveState: true, replace: true });
    };

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilter({ page: 1 });
    };

    const handleDelete = (factory: Factory) => {
        if (confirm(`"${factory.name}" (${factory.code}) ফ্যাক্টরি মুছবেন? এর মেশিন আর ফ্যাক্টরির নিজস্ব সব তথ্যও মুছে যাবে।`)) {
            router.delete(route('admin.factories.destroy', factory.id), { preserveScroll: true });
        }
    };

    return (
        <AdminLayout title="ফ্যাক্টরি">
            <Head title="ফ্যাক্টরি" />

            <div className="flex flex-col gap-4">
                <PageHead
                    title="ফ্যাক্টরি, ভেন্ডর, সাপ্লায়ার"
                    subtitle="নিটখাতায় নিবন্ধিত সব প্রতিষ্ঠান। ফ্যাক্টরির নামে ক্লিক করলে পুরো বিবরণ আর নিয়ন্ত্রণ খুলবে।"
                    actions={
                        <>
                            <Link href={route('admin.factories.import')} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm hover:border-blue-600 dark:border-slate-700 dark:bg-slate-900">
                                <Upload className="h-3.5 w-3.5" /> CSV থেকে আনুন
                            </Link>
                            <Link href={route('admin.factories.create')} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white">
                                <Plus className="h-3.5 w-3.5" /> নতুন ফ্যাক্টরি
                            </Link>
                        </>
                    }
                />

                <TenantTabs active="factories" counts={tenantCounts} />

                <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
                    <Kpi label="মোট ফ্যাক্টরি" value={summary.total_factories} />
                    <Kpi label="ঘোষণা করা মেশিন" value={summary.total_configured_machines} />
                    <Kpi label="সিস্টেমে ট্র্যাক হচ্ছে" value={summary.tracked_machines} hint="মেশিনের তালিকা থেকে" />
                    <Kpi label="QR স্টিকার চালু" value={summary.qr_enabled} />
                </div>

                <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-end gap-3">
                    <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-[13px] text-slate-500">
                        খুঁজুন
                        <span className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="নাম, মালিক, মোবাইল, কোড বা এলাকা"
                                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                        </span>
                    </label>

                    <label className="flex flex-col gap-1 text-[13px] text-slate-500">
                        অবস্থা
                        <select value={filters.health || 'all'} onChange={(e) => applyFilter({ health: e.target.value, page: 1 })} className={selectClass}>
                            <option value="all">সব</option>
                            <option value="expiring">ট্রায়াল শিগগির শেষ (৭ দিন)</option>
                            <option value="expired">ট্রায়াল শেষ</option>
                            <option value="over_quota">মেশিন সীমা পার</option>
                        </select>
                    </label>

                    <label className="flex flex-col gap-1 text-[13px] text-slate-500">
                        প্যাকেজ
                        <select value={filters.plan_code} onChange={(e) => applyFilter({ plan_code: e.target.value, page: 1 })} className={selectClass}>
                            <option value="all">সব</option>
                            {plans.map((p) => (
                                <option key={p} value={p}>
                                    {PLAN_NAMES[p] ?? p.toUpperCase()}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="flex flex-col gap-1 text-[13px] text-slate-500">
                        বিলের ধরন
                        <select value={filters.billing_cycle} onChange={(e) => applyFilter({ billing_cycle: e.target.value, page: 1 })} className={selectClass}>
                            <option value="all">সব</option>
                            <option value="m">মাসিক</option>
                            <option value="y">বার্ষিক</option>
                        </select>
                    </label>

                    <label className="flex flex-col gap-1 text-[13px] text-slate-500">
                        QR স্টিকার
                        <select value={filters.qr_sticker} onChange={(e) => applyFilter({ qr_sticker: e.target.value, page: 1 })} className={selectClass}>
                            <option value="all">সব</option>
                            <option value="1">চালু</option>
                            <option value="0">বন্ধ</option>
                        </select>
                    </label>

                    <button type="submit" className="rounded-lg bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white dark:bg-slate-700">
                        খুঁজুন
                    </button>
                </form>

                <Card flush>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-100 text-left text-xs dark:bg-slate-800">
                                    <th className="whitespace-nowrap px-3 py-2 font-semibold">কোড</th>
                                    <th className="whitespace-nowrap px-3 py-2 font-semibold">ফ্যাক্টরি</th>
                                    <th className="whitespace-nowrap px-3 py-2 font-semibold">মালিক</th>
                                    <th className="whitespace-nowrap px-3 py-2 text-right font-semibold">মেশিন</th>
                                    <th className="whitespace-nowrap px-3 py-2 font-semibold">প্যাকেজ</th>
                                    <th className="whitespace-nowrap px-3 py-2 font-semibold">অবস্থা</th>
                                    <th className="whitespace-nowrap px-3 py-2 text-right font-semibold">ইউজার</th>
                                    <th className="whitespace-nowrap px-3 py-2 text-right font-semibold">অর্ডার</th>
                                    <th className="px-3 py-2" />
                                </tr>
                            </thead>
                            <tbody>
                                {factories.data.length === 0 && (
                                    <tr>
                                        <td colSpan={9} className="px-3 py-12 text-center text-slate-500">
                                            <Building2 className="mx-auto mb-2 h-8 w-8 opacity-40" />
                                            এই ফিল্টারে কিছু নেই
                                        </td>
                                    </tr>
                                )}
                                {factories.data.map((factory) => {
                                    const plan = getPlanMeta(factory.plan_code);
                                    const state = subscriptionState(factory.trial_ends_at);
                                    const used = Math.max(factory.factory_machines_count ?? 0, factory.total_machines);
                                    const overQuota = plan.maxMachines !== null && used > plan.maxMachines;

                                    return (
                                        <tr key={factory.id} className="border-t border-slate-200 hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800">
                                            <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs">{factory.code}</td>
                                            <td className="whitespace-nowrap px-3 py-2.5">
                                                <Link href={route('admin.factories.show', factory.id)} className="font-semibold hover:text-blue-600">
                                                    {factory.name}
                                                </Link>
                                                <div className="text-xs text-slate-500">{factory.area || 'এলাকা নেই'}</div>
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-2.5 text-xs">
                                                {factory.owner ? factory.owner.name : <span className="text-slate-500">মালিক ঠিক করা নেই</span>}
                                                <div className="font-mono text-slate-500">{factory.owner?.phone ?? factory.phone ?? ''}</div>
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono">
                                                {factory.factory_machines_count ?? 0} / {factory.total_machines}
                                                {overQuota && <div className="text-[11px] font-sans font-semibold text-rose-600">সীমা {plan.maxMachines}</div>}
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-2.5">
                                                {PLAN_NAMES[factory.plan_code] ?? plan.name}
                                                <div className="text-xs text-slate-500">{factory.billing_cycle === 'y' ? 'বার্ষিক' : 'মাসিক'}</div>
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-2.5">
                                                <Pill tone={state.tone}>{state.label}</Pill>
                                                {state.note && <div className="text-xs text-slate-500">{state.note}</div>}
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono">{factory.users_count ?? 0}</td>
                                            <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono">{factory.subcontract_orders_count ?? 0}</td>
                                            <td className="whitespace-nowrap px-3 py-2.5 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => router.post(route('admin.factories.toggleQr', factory.id), {}, { preserveScroll: true })}
                                                        title={factory.qr_sticker_enabled ? 'QR স্টিকার চালু — বন্ধ করুন' : 'QR স্টিকার বন্ধ — চালু করুন'}
                                                        aria-label="QR স্টিকার বদলান"
                                                        className={`rounded-lg p-1.5 ${factory.qr_sticker_enabled ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40' : 'text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                                                    >
                                                        <QrCode className="h-4 w-4" />
                                                    </button>
                                                    <Link href={route('admin.factories.show', factory.id)} title="দেখুন" aria-label="দেখুন" className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/40">
                                                        <Eye className="h-4 w-4" />
                                                    </Link>
                                                    <Link href={route('admin.factories.edit', factory.id)} title="এডিট" aria-label="এডিট" className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40">
                                                        <Pencil className="h-4 w-4" />
                                                    </Link>
                                                    <button type="button" onClick={() => handleDelete(factory)} title="মুছুন" aria-label="মুছুন" className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40">
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <Pagination
                        links={factories.links}
                        from={factories.from}
                        to={factories.to}
                        total={factories.total}
                        perPage={filters.per_page}
                        onPerPageChange={(n) => applyFilter({ per_page: n, page: 1 })}
                        itemName="ফ্যাক্টরি"
                    />
                </Card>
            </div>
        </AdminLayout>
    );
}
