import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BarChart from '@/Components/ui/BarChart';
import Card from '@/Components/ui/Card';
import Kpi from '@/Components/ui/Kpi';
import Meter from '@/Components/ui/Meter';
import PageHead from '@/Components/ui/PageHead';
import Pill, { PillTone } from '@/Components/ui/Pill';
import { Factory, FreeMachineRequest, PageProps, SubcontractPost, SupplierRfq } from '@/types';
import { ROLE_META } from '@/utils/labels';

interface DashboardStats {
    total_users: number;
    active_users: number;
    users_by_role: Record<string, number>;
    total_factories: number;
    qr_enabled_factories: number;
    configured_machines: number;
    total_machines: number;
    idle_machines: number;
    running_machines: number;
    down_machines: number;
    broadcast_free_machines: number;
    total_daily_capacity_kg: number;
    total_posts: number;
    open_posts: number;
    pending_quotations: number;
    total_machine_requests: number;
    new_machine_requests: number;
    total_suppliers: number;
    verified_suppliers: number;
    total_rfqs: number;
    new_rfqs: number;
    total_vendors: number;
    verified_vendors: number;
    total_partners: number;
    total_partner_commission_tk: number;
    total_ads: number;
    pending_ads: number;
    active_ads: number;
    total_jobs: number;
    total_job_applications: number;
    active_orders: number;
    total_orders: number;
    estimated_mrr_tk: number;
    paid_factories: number;
    trialing_factories: number;
    expired_trials: number;
    expiring_trials: number;
    over_quota_factories: number;
    plan_distribution: Record<string, number>;
    total_knitted_kg: number;
    total_qc_inspections: number;
    pending_qc_signs: number;
    total_challans: number;
    total_rolls: number;
    total_employees: number;
    present_attendances: number;
    low_stock_items: number;
    unread_threads: number;
    total_billed_tk: number;
    total_collected_tk: number;
    total_expenses_tk: number;
}

interface AttentionFactory {
    id: number;
    code: string;
    name: string;
    area: string | null;
    state: string;
    days_left: number | null;
    over_quota: boolean;
}

interface Props {
    stats: DashboardStats;
    needsAttention: AttentionFactory[];
    monthlyFactories: { label: string; value: number }[];
    recentFactories: Factory[];
    recentPosts: SubcontractPost[];
    recentMachineRequests: FreeMachineRequest[];
    recentRfqs: SupplierRfq[];
}

const tk = (n: number) => `৳ ${Math.round(n).toLocaleString('en-IN')}`;

const PLAN_NAMES: Record<string, string> = { s: 'স্টার্টার', g: 'গ্রোথ', p: 'প্রো', e: 'এন্টারপ্রাইজ' };

function attentionReason(f: AttentionFactory): { text: string; tone: PillTone; pill: string } {
    if (f.state === 'expired') {
        return { text: 'ফ্রি ট্রায়াল শেষ, প্যাকেজ বাছেনি', tone: 'bad', pill: 'ট্রায়াল শেষ' };
    }
    if (f.state === 'expiring') {
        return { text: `ট্রায়াল শেষ হতে ${f.days_left} দিন বাকি`, tone: 'warn', pill: 'শিগগির শেষ' };
    }

    return { text: 'প্যাকেজের মেশিন সীমা পেরিয়ে গেছে', tone: 'yarn', pill: 'সীমা পার' };
}

export default function Dashboard({ stats, needsAttention, monthlyFactories, recentFactories, recentPosts, recentMachineRequests, recentRfqs }: Props) {
    const { auth } = usePage<PageProps>().props;
    const today = new Date().toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' });

    const todo = [
        { label: 'অনুমোদনের অপেক্ষায় বিজ্ঞাপন', count: stats.pending_ads, color: 'bg-blue-600', href: route('admin.advertisements.index') },
        { label: 'নতুন খালি মেশিনের অনুরোধ', count: stats.new_machine_requests, color: 'bg-amber-600', href: route('admin.free-machine-requests.index') },
        { label: 'নতুন সাপ্লায়ার RFQ', count: stats.new_rfqs, color: 'bg-emerald-600', href: route('admin.supplier-rfqs.index') },
        { label: 'সাইন বাকি QC রিপোর্ট', count: stats.pending_qc_signs, color: 'bg-rose-600', href: route('admin.floor-erp.index', { tab: 'qc' }) },
        { label: '৭ দিনের মধ্যে ট্রায়াল শেষ', count: stats.expiring_trials, color: 'bg-orange-600', href: route('admin.factories.index', { health: 'expiring' }) },
        { label: 'স্টকে ঘাটতি আছে এমন আইটেম', count: stats.low_stock_items, color: 'bg-slate-500', href: route('admin.bills.index', { tab: 'store', stock_filter: 'low' }) },
        { label: 'না-পড়া অর্ডার থ্রেড', count: stats.unread_threads, color: 'bg-cyan-600', href: route('admin.threads.index') },
    ];

    const utilization = stats.total_machines > 0 ? stats.running_machines : 0;

    return (
        <AdminLayout title="ড্যাশবোর্ড">
            <Head title="ড্যাশবোর্ড" />

            <div className="flex flex-col gap-5">
                <PageHead title="ড্যাশবোর্ড" subtitle={`আজ ${today} · ${auth.user?.name ?? ''}`} />

                <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
                    <Kpi label="চালু (পেইড) ফ্যাক্টরি" value={stats.paid_factories} hint={`মোট ${stats.total_factories}টা নিবন্ধিত`} href={route('admin.factories.index')} />
                    <Kpi label="ফ্রি ট্রায়ালে" value={stats.trialing_factories} hint={`${stats.expiring_trials}টা এই সপ্তাহে শেষ`} />
                    <Kpi label="ট্রায়াল শেষ" value={stats.expired_trials} hint="প্যাকেজ বাছেনি" tone={stats.expired_trials > 0 ? 'alert' : 'default'} />
                    <Kpi label="মাসিক নিয়মিত আয় (MRR)" value={tk(stats.estimated_mrr_tk)} hint={`বার্ষিক হারে ${tk(stats.estimated_mrr_tk * 12)}`} tone="good" />
                    <Kpi
                        label="ভেন্ডর · সাপ্লায়ার · পার্টনার"
                        value={`${stats.total_vendors} · ${stats.total_suppliers} · ${stats.total_partners}`}
                        hint={`${stats.verified_vendors} ভেন্ডর, ${stats.verified_suppliers} সাপ্লায়ার ভেরিফায়েড`}
                    />
                    <Kpi label="মোট ইউজার" value={stats.total_users} hint={`${stats.active_users} জন চালু`} href={route('admin.users.index')} />
                </div>

                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-3.5">
                    <Card title="আজ যা করতে হবে">
                        <div className="flex flex-col gap-2">
                            {todo.map((item) => (
                                <Link
                                    key={item.label}
                                    href={item.href}
                                    className="flex items-center gap-2.5 rounded-[9px] border border-slate-200 bg-white px-3 py-2.5 text-left transition-colors hover:border-blue-600 dark:border-slate-800 dark:bg-slate-900"
                                >
                                    <span className={`h-[9px] w-[9px] flex-none rounded-full ${item.color}`} />
                                    <span className="text-sm">{item.label}</span>
                                    <span className="ml-auto font-mono font-bold">{item.count}</span>
                                </Link>
                            ))}
                        </div>
                    </Card>

                    <Card title="নতুন ফ্যাক্টরি" action={<span className="text-slate-500">গত ৬ মাস</span>}>
                        <BarChart data={monthlyFactories} label="মাস অনুযায়ী নতুন ফ্যাক্টরির বার চার্ট" />
                    </Card>
                </div>

                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-3.5">
                    <Card title="যেসব ফ্যাক্টরিতে নজর দরকার" flush>
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-sm">
                                <thead>
                                    <tr className="bg-slate-100 text-left text-xs dark:bg-slate-800">
                                        <th className="px-3 py-2 font-semibold">ফ্যাক্টরি</th>
                                        <th className="px-3 py-2 font-semibold">কেন</th>
                                        <th className="px-3 py-2 font-semibold">অবস্থা</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {needsAttention.map((f) => {
                                        const reason = attentionReason(f);
                                        return (
                                            <tr key={f.id} className="border-t border-slate-200 hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800">
                                                <td className="whitespace-nowrap px-3 py-2">
                                                    <Link href={route('admin.factories.show', f.id)} className="font-semibold hover:text-blue-600">
                                                        {f.name}
                                                    </Link>
                                                    <div className="text-xs text-slate-500">
                                                        {f.code} · {f.area || 'এলাকা নেই'}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2 text-xs">{reason.text}</td>
                                                <td className="px-3 py-2">
                                                    <Pill tone={reason.tone}>{reason.pill}</Pill>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {needsAttention.length === 0 && (
                                        <tr>
                                            <td colSpan={3} className="px-3 py-8 text-center text-slate-500">
                                                এখন কোনো ফ্যাক্টরিতে সমস্যা নেই।
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </Card>

                    <Card title="মেশিন এক নজরে" action={<Link href={route('admin.factory-machines.index')} className="font-semibold text-blue-600 hover:underline">সব মেশিন →</Link>}>
                        <div className="flex flex-col gap-3 text-sm">
                            <div>
                                <div className="mb-1 flex justify-between">
                                    <span>চলছে</span>
                                    <b className="font-mono">
                                        {stats.running_machines} / {stats.total_machines}
                                    </b>
                                </div>
                                <Meter value={utilization} max={stats.total_machines} />
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                                {[
                                    { label: 'খালি', value: stats.idle_machines, cls: 'text-emerald-600' },
                                    { label: 'ফ্রি ব্রডকাস্ট', value: stats.broadcast_free_machines, cls: 'text-blue-600' },
                                    { label: 'নষ্ট/মেরামত', value: stats.down_machines, cls: 'text-rose-600' },
                                    { label: 'কেজি/দিন', value: stats.total_daily_capacity_kg.toLocaleString(), cls: '' },
                                ].map((m) => (
                                    <div key={m.label} className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
                                        <p className={`font-mono text-lg font-semibold ${m.cls}`}>{m.value}</p>
                                        <p className="text-[11px] text-slate-500">{m.label}</p>
                                    </div>
                                ))}
                            </div>
                            <p className="text-xs text-slate-500">
                                ঘোষণা করা মেশিন {stats.configured_machines}টা, সিস্টেমে ট্র্যাক হচ্ছে {stats.total_machines}টা।
                            </p>
                        </div>
                    </Card>
                </div>

                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-3.5">
                    <Card title="প্যাকেজ অনুযায়ী ফ্যাক্টরি">
                        <div className="grid grid-cols-4 gap-2 text-center">
                            {(['s', 'g', 'p', 'e'] as const).map((k) => (
                                <div key={k} className="rounded-lg bg-slate-100 p-2.5 dark:bg-slate-800">
                                    <p className="font-mono text-lg font-semibold">{stats.plan_distribution?.[k] ?? 0}</p>
                                    <p className="text-[11px] font-semibold">{PLAN_NAMES[k]}</p>
                                </div>
                            ))}
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2 text-xs">
                            <Link href={route('admin.factories.index', { health: 'over_quota' })} className="hover:underline">
                                <Pill tone={stats.over_quota_factories > 0 ? 'bad' : 'idle'}>{stats.over_quota_factories}টা মেশিন সীমা পার</Pill>
                            </Link>
                            <span className="self-center text-slate-500">QR স্টিকার চালু: {stats.qr_enabled_factories}টা</span>
                        </div>
                    </Card>

                    <Card title="ব্যবহারকারী (ভূমিকা অনুযায়ী)">
                        <div className="grid grid-cols-5 gap-2 text-center">
                            {Object.entries(stats.users_by_role).map(([roleKey, count]) => {
                                const meta = ROLE_META[roleKey] || { label: roleKey, badgeClass: 'bg-slate-100 text-slate-700' };
                                return (
                                    <div key={roleKey} className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
                                        <p className="font-mono text-lg font-semibold">{count}</p>
                                        <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}>{meta.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                        <p className="mt-3 text-xs text-slate-500">
                            পার্টনার কমিশন মোট {tk(stats.total_partner_commission_tk)} · বিজ্ঞাপন চালু {stats.active_ads}টা, অনুমোদনের অপেক্ষায় {stats.pending_ads}টা
                        </p>
                    </Card>
                </div>

                <Card title="ফ্যাক্টরির ডেটা এক নজরে (ERP)">
                    <div className="grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2">
                        {[
                            { label: 'চলমান অর্ডার', value: `${stats.active_orders} / ${stats.total_orders}`, href: route('admin.orders.index') },
                            { label: 'মোট বোনা কাপড় (কেজি)', value: Math.round(stats.total_knitted_kg).toLocaleString(), href: route('admin.floor-erp.index') },
                            { label: 'ফ্যাব্রিক রোল', value: stats.total_rolls, href: route('admin.floor-erp.index', { tab: 'rolls' }) },
                            { label: 'QC রিপোর্ট', value: stats.total_qc_inspections, href: route('admin.floor-erp.index', { tab: 'qc' }) },
                            { label: 'ডেলিভারি চালান', value: stats.total_challans, href: route('admin.floor-erp.index', { tab: 'challans' }) },
                            { label: 'স্টাফ (হাজির)', value: `${stats.total_employees} (${stats.present_attendances})`, href: route('admin.workforce.index') },
                            { label: 'মোট বিল', value: tk(stats.total_billed_tk), href: route('admin.bills.index') },
                            { label: 'আদায়', value: tk(stats.total_collected_tk), href: route('admin.bills.index') },
                            { label: 'ফ্যাক্টরির খরচ', value: tk(stats.total_expenses_tk), href: route('admin.bills.index', { tab: 'expenses' }) },
                        ].map((item) => (
                            <Link key={item.label} href={item.href} className="rounded-lg bg-slate-100 p-2.5 transition-colors hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-slate-700">
                                <p className="font-mono text-base font-semibold">{item.value}</p>
                                <p className="text-[11px] text-slate-500">{item.label}</p>
                            </Link>
                        ))}
                    </div>
                </Card>

                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-3.5">
                    <Card title="সাম্প্রতিক ফ্যাক্টরি" flush action={<Link href={route('admin.factories.index')} className="font-semibold text-blue-600 hover:underline">সব দেখুন →</Link>}>
                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                            {recentFactories.length === 0 && <p className="p-6 text-center text-sm text-slate-500">এখনও কোনো ফ্যাক্টরি নিবন্ধিত হয়নি।</p>}
                            {recentFactories.map((factory) => (
                                <Link key={factory.id} href={route('admin.factories.show', factory.id)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-800">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold">
                                            <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] dark:bg-slate-800">{factory.code}</span>
                                            {factory.name}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {factory.area || 'এলাকা নেই'} · প্যাকেজ {PLAN_NAMES[factory.plan_code] ?? factory.plan_code}
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right text-xs text-slate-500">
                                        <p className="font-semibold text-slate-900 dark:text-white">{factory.factory_machines_count ?? 0}টা মেশিন</p>
                                        <p>{factory.subcontract_orders_count ?? 0}টা অর্ডার</p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </Card>

                    <Card title="সাম্প্রতিক সাব-কন্ট্রাক্ট পোস্ট" flush action={<Link href={route('admin.posts.index')} className="font-semibold text-blue-600 hover:underline">সব দেখুন →</Link>}>
                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                            {recentPosts.length === 0 && <p className="p-6 text-center text-sm text-slate-500">এখনও কোনো পোস্ট নেই।</p>}
                            {recentPosts.map((post) => (
                                <Link key={post.id} href={route('admin.posts.show', post.id)} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-800">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold">{post.title}</p>
                                        <p className="text-xs text-slate-500">
                                            {post.fabric_type} · {Number(post.quantity_kg).toLocaleString()} কেজি · {post.location || 'বাংলাদেশ'}
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right text-xs">
                                        <p className="font-semibold">{post.quotations_count ?? 0}টা দর</p>
                                        <Pill tone={post.post_type === 'work_offer' ? 'acc' : 'ok'}>{post.post_type === 'work_offer' ? 'কাজ আছে' : 'মেশিন খালি'}</Pill>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </Card>

                    <Card title="খালি মেশিনের অনুরোধ" flush action={<Link href={route('admin.free-machine-requests.index')} className="font-semibold text-blue-600 hover:underline">সব দেখুন →</Link>}>
                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                            {recentMachineRequests.length === 0 && <p className="p-6 text-center text-sm text-slate-500">কোনো অনুরোধ নেই।</p>}
                            {recentMachineRequests.map((req) => (
                                <div key={req.id} className="flex items-center justify-between gap-3 px-4 py-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold">
                                            {req.request_no} · {req.fabrication}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {req.contact_person} ({req.party_code}) · {req.machines_needed}টা মেশিন ({req.spec_label})
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right text-xs">
                                        <p className="font-semibold">{Number(req.qty_kg).toLocaleString()} কেজি</p>
                                        <Pill tone={req.status === 'new' ? 'warn' : 'idle'}>{req.status}</Pill>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>

                    <Card title="সাম্প্রতিক সাপ্লায়ার RFQ" flush action={<Link href={route('admin.supplier-rfqs.index')} className="font-semibold text-blue-600 hover:underline">সব দেখুন →</Link>}>
                        <div className="divide-y divide-slate-200 dark:divide-slate-800">
                            {recentRfqs.length === 0 && <p className="p-6 text-center text-sm text-slate-500">কোনো RFQ নেই।</p>}
                            {recentRfqs.map((rfq) => (
                                <div key={rfq.id} className="flex items-center justify-between gap-3 px-4 py-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold">
                                            {rfq.rfq_no} · {rfq.item_name}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {rfq.factory?.name || rfq.factory_code} · পরিমাণ: {rfq.qty_label}
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right text-xs">
                                        <p className="text-slate-500">{rfq.quoted_price || 'দর আসেনি'}</p>
                                        <Pill tone={rfq.status === 'new' ? 'warn' : rfq.status === 'won' ? 'ok' : 'idle'}>{rfq.status}</Pill>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
