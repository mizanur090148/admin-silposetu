import React, { useState, FormEvent } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import FormErrors from '@/Components/FormErrors';
import Kpi from '@/Components/ui/Kpi';
import PageHead from '@/Components/ui/PageHead';
import Pill, { PillTone } from '@/Components/ui/Pill';
import { ArrowLeft, Pencil, QrCode, Trash2, Plus, Radio, X } from 'lucide-react';
import {
    BillSummaryRow,
    Factory,
    FactoryExpenseRow,
    FactoryHealth,
    FactoryMachine,
    PlanMeta,
    SubcontractOrderSummary,
} from '@/types';
import { ROLE_META, getOrderStatusMeta, parseMachineStatus } from '@/utils/labels';
import { MACHINE_STATUSES, autoSpecLabel } from '@/utils/machines';
import { EMPLOYEE_TYPES, optionLabel } from '@/utils/workforce';

interface PartySummaryRow {
    id: number;
    code: string;
    name: string;
    type: string;
    phone: string | null;
    default_rate_tk: string | number;
    is_active: boolean;
}

interface EmployeeSummaryRow {
    id: number;
    employee_type: string;
    name: string;
    designation: string | null;
    shift: string;
    machine_assigned: string | null;
    id_no: string | null;
    daily_wage: string | number;
    basic_salary: string | number;
    status: string;
}

interface Props {
    factory: Factory;
    erpOverview: {
        active_orders: number;
        total_orders: number;
        parties_count: number;
        employees_count: number;
        attendances_count: number;
        qc_count: number;
        challans_count: number;
        billed_tk: number;
        paid_tk: number;
        expenses_tk: number;
        plan_meta: PlanMeta;
        health: FactoryHealth;
        recent_orders: SubcontractOrderSummary[];
        recent_bills: BillSummaryRow[];
        recent_expenses: FactoryExpenseRow[];
        parties: PartySummaryRow[];
        employees: EmployeeSummaryRow[];
    };
}

type TabKey = 'sum' | 'machines' | 'users' | 'erp' | 'market';

const emptyMachine = (factoryId: number) => ({
    factory_id: String(factoryId),
    code: '',
    knit_type: 'c' as 'c' | 'f',
    dia: '30',
    gauge: '24',
    spec_label: '',
    brand: 'Pailung',
    status: 'idle',
    current_order_no: '',
    broadcast_free: false,
    free_from: '',
    daily_capacity_kg: '190',
    rate_label: '৳১৩–১৫ / kg',
    supported_fabrics: 'Single Jersey, 1×1 Rib',
    note: '',
});

const tk = (n: number) => `৳ ${Math.round(n).toLocaleString('en-IN')}`;
const outlineButton =
    'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm hover:border-blue-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900';
const selectClass =
    'rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const rowLink = 'flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-800';
const divide = 'divide-y divide-slate-200 dark:divide-slate-800';
const fieldClass = 'w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700';

const empty = (text: string) => <p className="p-6 text-center text-sm text-slate-500">{text}</p>;

const fact = (label: string, value: React.ReactNode) => (
    <div className="rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-800">
        <span className="block text-xs text-slate-500">{label}</span>
        <b className="text-sm font-semibold">{value}</b>
    </div>
);

export default function Show({ factory, erpOverview }: Props) {
    const [showMachineModal, setShowMachineModal] = useState(false);
    const [editingMachine, setEditingMachine] = useState<FactoryMachine | null>(null);
    const [tab, setTab] = useState<TabKey>('sum');

    const machineForm = useForm(emptyMachine(factory.id));
    const planForm = useForm({ plan_code: factory.plan_code, billing_cycle: factory.billing_cycle as string });

    const closeModal = () => {
        setShowMachineModal(false);
        setEditingMachine(null);
    };

    const openAddMachine = () => {
        setEditingMachine(null);
        machineForm.clearErrors();
        machineForm.setData(emptyMachine(factory.id));
        setShowMachineModal(true);
    };

    const openEditMachine = (m: FactoryMachine) => {
        setEditingMachine(m);
        machineForm.clearErrors();
        const status = m.status.startsWith('run') ? 'run' : m.status === 'maint' ? 'down' : m.status;
        const isAutoLabel = m.spec_label === autoSpecLabel(m.knit_type, m.dia, m.gauge);
        machineForm.setData({
            factory_id: String(m.factory_id),
            code: m.code,
            knit_type: m.knit_type,
            dia: m.dia ? String(m.dia) : '',
            gauge: String(m.gauge),
            spec_label: isAutoLabel ? '' : m.spec_label || '',
            brand: m.brand || '',
            status,
            current_order_no: m.current_order_no || (m.status.startsWith('run:') ? m.status.slice(4) : ''),
            broadcast_free: Boolean(m.broadcast_free),
            free_from: m.free_from ? String(m.free_from).slice(0, 10) : '',
            daily_capacity_kg: String(m.daily_capacity_kg),
            rate_label: m.rate_label || '',
            supported_fabrics: (m.supported_fabrics_json || []).join(', '),
            note: m.note || '',
        });
        setShowMachineModal(true);
    };

    const handleSubmitMachine = (e: FormEvent) => {
        e.preventDefault();
        if (editingMachine) {
            machineForm.put(route('admin.factory-machines.update', editingMachine.id), {
                preserveScroll: true,
                onSuccess: closeModal,
            });
            return;
        }
        machineForm.post(route('admin.factory-machines.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setShowMachineModal(false);
                machineForm.reset('code', 'spec_label', 'current_order_no', 'note');
            },
        });
    };

    const handleDeleteFactory = () => {
        if (confirm(`"${factory.name}" (${factory.code}) ফ্যাক্টরি মুছবেন? এর মেশিন আর ফ্যাক্টরির নিজস্ব সব তথ্যও মুছে যাবে।`)) {
            router.delete(route('admin.factories.destroy', factory.id));
        }
    };

    const machines = factory.factory_machines || [];
    const health = erpOverview.health;
    const trial = ((): { tone: PillTone; label: string } => {
        if (health.trial_state === 'expired') return { tone: 'bad', label: 'ট্রায়াল শেষ' };
        if (health.trial_state === 'expiring') return { tone: 'warn', label: `ট্রায়াল ${health.days_left} দিন বাকি` };
        if (health.trial_state === 'trialing') return { tone: 'acc', label: `ফ্রি ট্রায়াল (${health.days_left} দিন)` };

        return { tone: 'ok', label: 'চালু' };
    })();
    const monthly =
        !factory.trial_ends_at && erpOverview.plan_meta.monthly_tk > 0
            ? factory.billing_cycle === 'y'
                ? erpOverview.plan_meta.annual_tk / 12
                : erpOverview.plan_meta.monthly_tk
            : 0;

    const tabs: { key: TabKey; label: string }[] = [
        { key: 'sum', label: 'সারাংশ' },
        { key: 'machines', label: `মেশিন (${machines.length})` },
        { key: 'users', label: `ইউজার (${factory.users?.length ?? 0})` },
        { key: 'erp', label: 'ফ্যাক্টরির ডেটা' },
        { key: 'market', label: 'পোস্ট ও ভেন্ডর' },
    ];

    return (
        <AdminLayout title={factory.name}>
            <Head title={factory.name} />

            <div className="flex flex-col gap-4">
                <div>
                    <Link href={route('admin.factories.index')} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-sm hover:border-blue-600 dark:border-slate-700 dark:bg-slate-900">
                        <ArrowLeft className="h-3.5 w-3.5" /> সব ফ্যাক্টরি
                    </Link>
                </div>

                <PageHead
                    title={factory.name}
                    subtitle={`${factory.code} · ${factory.area || 'এলাকা নেই'} · ${machines.length}টা মেশিন · ${erpOverview.plan_meta.bn_name} প্যাকেজ`}
                    actions={<Pill tone={trial.tone}>{trial.label}</Pill>}
                />

                <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_300px]">
                    <Card className="flex flex-col">
                        <div role="tablist" className="mb-4 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800">
                            {tabs.map((t) => (
                                <button
                                    key={t.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={tab === t.key}
                                    onClick={() => setTab(t.key)}
                                    className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                                        tab === t.key ? 'bg-brand font-semibold text-white shadow-accent' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        {tab === 'sum' && (
                            <div className="flex flex-col gap-4">
                                <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-2">
                                    {fact('কোড', <span className="font-mono">{factory.code}</span>)}
                                    {fact('মালিক', factory.owner?.name || 'ঠিক করা নেই')}
                                    {fact('মোবাইল', <span className="font-mono">{factory.owner?.phone || factory.phone || '—'}</span>)}
                                    {fact('এলাকা', factory.area || '—')}
                                    {fact('ঠিকানা', factory.address || '—')}
                                    {fact('নিটিং মেশিন', `${machines.length} / ${factory.total_machines}`)}
                                    {fact('প্যাকেজ', `${erpOverview.plan_meta.bn_name} · ${factory.billing_cycle === 'y' ? 'বার্ষিক' : 'মাসিক'}`)}
                                    {fact('মাসে আসে', <span className="font-mono">{tk(monthly)}</span>)}
                                    {fact('ট্রায়াল শেষ', factory.trial_ends_at ? factory.trial_ends_at.slice(0, 10) : '—')}
                                    {fact('যোগ দিয়েছে', factory.created_at.slice(0, 10))}
                                    {fact('QR স্টিকার', factory.qr_sticker_enabled ? 'চালু' : 'বন্ধ')}
                                    {fact('ইউজার · ভেন্ডর', `${factory.users?.length ?? 0} · ${factory.vendors?.length ?? 0}`)}
                                </div>
                                {health.over_quota && (
                                    <p className="rounded-lg bg-orange-100 px-3 py-2 text-sm text-orange-700 dark:bg-orange-950/50 dark:text-orange-300">
                                        মেশিন {Math.max(machines.length, factory.total_machines)}টা, কিন্তু এই প্যাকেজে সর্বোচ্চ {health.max_machines}টা। মালিককে জানিয়ে প্যাকেজ বদলাতে পারেন।
                                    </p>
                                )}
                                <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
                                    <Kpi label="চলমান অর্ডার" value={erpOverview.active_orders} hint={`মোট ${erpOverview.total_orders}টা`} href={route('admin.orders.index', { factory_id: factory.id })} />
                                    <Kpi label="স্টাফ · পার্টি" value={`${erpOverview.employees_count} · ${erpOverview.parties_count}`} href={route('admin.workforce.index', { factory_id: factory.id })} />
                                    <Kpi label="QC · চালান" value={`${erpOverview.qc_count} · ${erpOverview.challans_count}`} href={route('admin.floor-erp.index', { factory_id: factory.id })} />
                                    <Kpi label="মোট বিল" value={tk(erpOverview.billed_tk)} hint={`আদায় ${tk(erpOverview.paid_tk)}`} href={route('admin.bills.index', { factory_code: factory.code })} />
                                </div>
                            </div>
                        )}

                        {tab === 'machines' && (
                            <div className="flex flex-col gap-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-sm text-slate-500">প্রতিটা মেশিনের স্পেক, বর্তমান অর্ডার আর ফ্রি ব্রডকাস্ট।</p>
                                    <div className="flex gap-2">
                                        <Link href={route('admin.factory-machines.index', { factory_id: factory.id })} className={outlineButton}>
                                            সব মেশিনের পাতা
                                        </Link>
                                        <button type="button" onClick={openAddMachine} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white">
                                            <Plus className="h-3.5 w-3.5" /> মেশিন যোগ
                                        </button>
                                    </div>
                                </div>
                                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                                    <table className="w-full border-collapse text-sm">
                                        <thead>
                                            <tr className="bg-slate-100 text-left text-xs dark:bg-slate-800">
                                                <th className="px-3 py-2 font-semibold">কোড</th>
                                                <th className="px-3 py-2 font-semibold">স্পেক</th>
                                                <th className="px-3 py-2 font-semibold">অবস্থা</th>
                                                <th className="px-3 py-2 font-semibold">ক্ষমতা</th>
                                                <th className="px-3 py-2 font-semibold">ফ্রি ব্রডকাস্ট</th>
                                                <th className="px-3 py-2" />
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {machines.length === 0 && (
                                                <tr>
                                                    <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                                                        এই ফ্যাক্টরিতে এখনও কোনো মেশিন যোগ হয়নি।
                                                    </td>
                                                </tr>
                                            )}
                                            {machines.map((m: FactoryMachine) => {
                                                const st = parseMachineStatus(m.status);
                                                return (
                                                    <tr key={m.id} className="border-t border-slate-200 dark:border-slate-800">
                                                        <td className="whitespace-nowrap px-3 py-2.5">
                                                            <span className="font-mono font-semibold">{m.code}</span>
                                                            <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] dark:bg-slate-800">{m.knit_type === 'f' ? 'ফ্ল্যাট' : 'সার্কুলার'}</span>
                                                        </td>
                                                        <td className="whitespace-nowrap px-3 py-2.5">
                                                            {m.spec_label || `${m.dia || '—'}" × ${m.gauge}G`}
                                                            <div className="text-xs text-slate-500">{m.brand || '—'}</div>
                                                        </td>
                                                        <td className="whitespace-nowrap px-3 py-2.5">
                                                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${st.badgeClass}`}>{st.label}</span>
                                                        </td>
                                                        <td className="whitespace-nowrap px-3 py-2.5 font-mono">{m.daily_capacity_kg} কেজি/দিন</td>
                                                        <td className="whitespace-nowrap px-3 py-2.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => router.post(route('admin.factory-machines.toggleBroadcast', m.id), {}, { preserveScroll: true })}
                                                                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                                                                    m.broadcast_free ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                                                                }`}
                                                            >
                                                                <Radio className="h-3 w-3" /> {m.broadcast_free ? 'চালু' : 'বন্ধ'}
                                                            </button>
                                                        </td>
                                                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                                                            <button type="button" onClick={() => openEditMachine(m)} title="এডিট" aria-label="এডিট" className="rounded-lg p-1.5 text-slate-400 hover:text-blue-600">
                                                                <Pencil className="h-3.5 w-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    if (confirm(`মেশিন ${m.code} মুছবেন?`)) {
                                                                        router.delete(route('admin.factory-machines.destroy', m.id), { preserveScroll: true });
                                                                    }
                                                                }}
                                                                title="মুছুন"
                                                                aria-label="মুছুন"
                                                                className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {tab === 'users' && (
                            <div className={`overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 ${divide}`}>
                                {(factory.users || []).length === 0 && empty('এই ফ্যাক্টরির সাথে কোনো ইউজার যুক্ত নেই।')}
                                {factory.users?.map((u) => {
                                    const meta = ROLE_META[u.role] || { label: u.role, badgeClass: 'bg-slate-100 text-slate-700' };
                                    return (
                                        <div key={u.id} className="flex items-center justify-between gap-3 px-4 py-3">
                                            <div>
                                                <p className="text-sm font-semibold">
                                                    {u.name} {u.is_owner && <span className="ml-1 text-[11px] font-bold text-amber-600">(মালিক)</span>}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    <span className="font-mono">{u.phone}</span> {u.designation ? `· ${u.designation}` : ''}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {!u.is_active && <Pill tone="idle">বন্ধ</Pill>}
                                                <span className={`rounded px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>{meta.label}</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {tab === 'erp' && (
                            <div className="flex flex-col gap-4">
                                <Card title={`সাম্প্রতিক অর্ডার (${erpOverview.total_orders})`} flush className="!rounded-lg">
                                    <div className={divide}>
                                        {erpOverview.recent_orders.length === 0 && empty('কোনো অর্ডার নেই।')}
                                        {erpOverview.recent_orders.map((ord) => {
                                            const ordStatus = getOrderStatusMeta(ord.status);
                                            return (
                                                <Link key={ord.id} href={route('admin.orders.show', ord.id)} className={rowLink}>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-semibold">
                                                            {ord.order_no} {ord.buyer ? `· ${ord.buyer}` : ''}
                                                        </p>
                                                        <p className="truncate text-xs text-slate-500">{ord.fabric_summary}</p>
                                                    </div>
                                                    <div className="shrink-0 text-right text-xs">
                                                        <p className="font-mono font-semibold">
                                                            {Number(ord.done_kg).toLocaleString()} / {Number(ord.total_qty_kg).toLocaleString()} কেজি
                                                        </p>
                                                        <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${ordStatus.badgeClass}`}>{ordStatus.label}</span>
                                                    </div>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </Card>

                                <div className="grid gap-4 lg:grid-cols-2">
                                    <Card title="বিল" flush className="!rounded-lg" action={<Link href={route('admin.bills.index', { factory_code: factory.code })} className="font-semibold text-blue-600 hover:underline">সব বিল →</Link>}>
                                        <div className={divide}>
                                            {erpOverview.recent_bills.length === 0 && empty('কোনো বিল হয়নি।')}
                                            {erpOverview.recent_bills.map((bill) => (
                                                <div key={bill.id} className="flex items-center justify-between gap-3 px-4 py-3">
                                                    <div>
                                                        <p className="text-sm font-semibold">
                                                            {bill.bill_no} ({bill.jv_no})
                                                        </p>
                                                        <p className="text-xs text-slate-500">
                                                            পার্টি: {bill.party_code} · {bill.bill_date || '—'}
                                                        </p>
                                                    </div>
                                                    <div className="text-right text-xs">
                                                        <p className="font-mono font-semibold">{tk(bill.gross_tk)}</p>
                                                        <p className="text-emerald-600">আদায় {tk(bill.paid_tk)}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </Card>

                                    <Card title={`খরচ (${tk(erpOverview.expenses_tk)})`} flush className="!rounded-lg" action={<Link href={route('admin.bills.index', { tab: 'expenses', factory_code: factory.code })} className="font-semibold text-blue-600 hover:underline">সব খরচ →</Link>}>
                                        <div className={divide}>
                                            {erpOverview.recent_expenses.length === 0 && empty('কোনো খরচ লেখা হয়নি।')}
                                            {erpOverview.recent_expenses.map((exp) => (
                                                <div key={exp.id} className="flex items-center justify-between gap-3 px-4 py-3">
                                                    <div>
                                                        <p className="text-sm font-semibold">{exp.title}</p>
                                                        <p className="text-xs text-slate-500">
                                                            {exp.category} · {exp.payment_method} · {exp.expense_date}
                                                        </p>
                                                    </div>
                                                    <span className="font-mono text-sm font-semibold text-rose-600">{tk(Number(exp.amount_tk))}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </Card>
                                </div>

                                <div className="grid gap-4 lg:grid-cols-2">
                                    <Card title={`পার্টি (${erpOverview.parties_count})`} flush className="!rounded-lg" action={<Link href={route('admin.workforce.index', { tab: 'parties', factory_id: factory.id })} className="font-semibold text-blue-600 hover:underline">দেখুন →</Link>}>
                                        <div className={`max-h-72 overflow-y-auto ${divide}`}>
                                            {erpOverview.parties.length === 0 && empty('কোনো পার্টি নেই।')}
                                            {erpOverview.parties.map((p) => (
                                                <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-semibold">{p.name}</p>
                                                        <p className="text-xs text-slate-500">
                                                            {p.code} · {p.type === 'ven' ? 'ভেন্ডর' : 'সাপ্লায়ার'} {!p.is_active && '(বন্ধ)'}
                                                        </p>
                                                    </div>
                                                    <span className="font-mono text-xs">৳{Number(p.default_rate_tk)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </Card>

                                    <Card title={`স্টাফ (${erpOverview.employees_count})`} flush className="!rounded-lg" action={<Link href={route('admin.workforce.index', { factory_id: factory.id })} className="font-semibold text-blue-600 hover:underline">দেখুন →</Link>}>
                                        <div className={`max-h-72 overflow-y-auto ${divide}`}>
                                            {erpOverview.employees.length === 0 && empty('কোনো স্টাফ নেই।')}
                                            {erpOverview.employees.map((emp) => (
                                                <div key={emp.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-semibold">{emp.name}</p>
                                                        <p className="text-xs text-slate-500">
                                                            {emp.id_no ? `${emp.id_no} · ` : ''}
                                                            {optionLabel(EMPLOYEE_TYPES, emp.employee_type)} · শিফট {emp.shift} {emp.machine_assigned ? `(${emp.machine_assigned})` : ''}
                                                        </p>
                                                    </div>
                                                    <span className="font-mono text-xs">
                                                        {Number(emp.basic_salary) > 0 ? `৳${Number(emp.basic_salary).toLocaleString()}/মাস` : `৳${Number(emp.daily_wage).toLocaleString()}/দিন`}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </Card>
                                </div>

                                <div className="flex flex-wrap gap-2 text-sm">
                                    {[
                                        { label: 'অর্ডার', href: route('admin.orders.index', { factory_id: factory.id }) },
                                        { label: 'ফ্লোর প্রোডাকশন ও QC', href: route('admin.floor-erp.index', { factory_id: factory.id }) },
                                        { label: 'বিলিং ও স্টোর', href: route('admin.bills.index', { factory_code: factory.code }) },
                                        { label: 'স্টাফ ও হাজিরা', href: route('admin.workforce.index', { factory_id: factory.id }) },
                                        { label: 'অর্ডার থ্রেড', href: route('admin.threads.index', { factory_code: factory.code }) },
                                    ].map((l) => (
                                        <Link key={l.label} href={l.href} className="rounded-lg bg-slate-100 px-3 py-1.5 font-semibold hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700">
                                            {l.label} →
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {tab === 'market' && (
                            <div className="grid gap-4 lg:grid-cols-2">
                                <Card title={`সাব-কন্ট্রাক্ট পোস্ট (${factory.subcontract_posts?.length ?? 0})`} flush className="!rounded-lg" action={<Link href={route('admin.posts.index')} className="font-semibold text-blue-600 hover:underline">সব পোস্ট →</Link>}>
                                    <div className={divide}>
                                        {(factory.subcontract_posts || []).length === 0 && empty('কোনো পোস্ট নেই।')}
                                        {factory.subcontract_posts?.map((post) => (
                                            <Link key={post.id} href={route('admin.posts.show', post.id)} className={rowLink}>
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold">{post.title}</p>
                                                    <p className="truncate text-xs text-slate-500">
                                                        {post.fabric_type} · {Number(post.quantity_kg).toLocaleString()} কেজি · {post.quotations_count ?? 0}টা দর
                                                    </p>
                                                </div>
                                                <Pill tone="idle">{post.status}</Pill>
                                            </Link>
                                        ))}
                                    </div>
                                </Card>

                                <Card title={`খালি মেশিনের অনুরোধ (${factory.free_machine_requests?.length ?? 0}) ও ভেন্ডর (${factory.vendors?.length ?? 0})`} flush className="!rounded-lg">
                                    <div className={divide}>
                                        {(factory.free_machine_requests || []).map((req) => (
                                            <Link key={`req-${req.id}`} href={route('admin.free-machine-requests.index')} className={rowLink}>
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold">
                                                        {req.request_no} · {req.fabrication}
                                                    </p>
                                                    <p className="text-xs text-slate-500">
                                                        {req.contact_person} · {req.machines_needed}টা মেশিন ({Number(req.qty_kg)} কেজি)
                                                    </p>
                                                </div>
                                                <Pill tone="acc">{req.status}</Pill>
                                            </Link>
                                        ))}
                                        {(factory.vendors || []).map((ven) => (
                                            <Link key={`ven-${ven.id}`} href={route('admin.vendors.index')} className={rowLink}>
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-semibold">
                                                        {ven.name} ({ven.code})
                                                    </p>
                                                    <p className="text-xs text-slate-500">
                                                        {ven.type} {ven.phone ? `· ${ven.phone}` : ''}
                                                    </p>
                                                </div>
                                                <Pill tone={ven.is_verified ? 'ok' : 'idle'}>{ven.is_verified ? 'ভেরিফায়েড' : 'যাচাই বাকি'}</Pill>
                                            </Link>
                                        ))}
                                        {(factory.free_machine_requests || []).length === 0 && (factory.vendors || []).length === 0 && empty('কোনো অনুরোধ বা ভেন্ডর নেই।')}
                                    </div>
                                </Card>
                            </div>
                        )}
                    </Card>

                    <Card title="নিয়ন্ত্রণ">
                        <div className="flex flex-col gap-2.5">
                            <form
                                onSubmit={(e: FormEvent) => {
                                    e.preventDefault();
                                    planForm.post(route('admin.factories.plan', factory.id), { preserveScroll: true });
                                }}
                                className="flex flex-col gap-2"
                            >
                                <label className="flex flex-col gap-1 text-[13px] text-slate-500">
                                    প্যাকেজ বদলান
                                    <select value={planForm.data.plan_code} onChange={(e) => planForm.setData('plan_code', e.target.value)} className={selectClass}>
                                        <option value="free">ফ্রি (৫ মেশিন)</option>
                                        <option value="s">স্টার্টার (১০ মেশিন)</option>
                                        <option value="g">গ্রোথ (২৫ মেশিন)</option>
                                        <option value="p">প্রো (৫০ মেশিন)</option>
                                        <option value="e">এন্টারপ্রাইজ (সীমা নেই)</option>
                                    </select>
                                </label>
                                <label className="flex flex-col gap-1 text-[13px] text-slate-500">
                                    বিলের ধরন
                                    <select value={planForm.data.billing_cycle} onChange={(e) => planForm.setData('billing_cycle', e.target.value)} className={selectClass}>
                                        <option value="m">মাসিক</option>
                                        <option value="y">বার্ষিক</option>
                                    </select>
                                </label>
                                <button
                                    type="submit"
                                    disabled={planForm.processing || (planForm.data.plan_code === factory.plan_code && planForm.data.billing_cycle === factory.billing_cycle)}
                                    className={outlineButton}
                                >
                                    প্যাকেজ সেভ করুন
                                </button>
                            </form>

                            {factory.trial_ends_at &&
                                [7, 30].map((days) => (
                                    <button
                                        key={days}
                                        type="button"
                                        onClick={() => router.post(route('admin.factories.extendTrial', factory.id), { days }, { preserveScroll: true })}
                                        className={outlineButton}
                                    >
                                        ট্রায়াল {days} দিন বাড়ান
                                    </button>
                                ))}
                            <button
                                type="button"
                                onClick={() => router.post(route('admin.factories.toggleQr', factory.id), {}, { preserveScroll: true })}
                                className={`${outlineButton} inline-flex items-center justify-center gap-1.5`}
                            >
                                <QrCode className="h-3.5 w-3.5" /> QR স্টিকার {factory.qr_sticker_enabled ? 'বন্ধ করুন' : 'চালু করুন'}
                            </button>
                            <Link href={route('admin.factories.edit', factory.id)} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white">
                                <Pencil className="h-3.5 w-3.5" /> ফ্যাক্টরির তথ্য এডিট
                            </Link>
                            <button type="button" onClick={handleDeleteFactory} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-300 px-3 py-1.5 text-sm text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-950/40">
                                <Trash2 className="h-3.5 w-3.5" /> ফ্যাক্টরি মুছুন
                            </button>
                            <p className="text-xs text-slate-500">মুছলে এই ফ্যাক্টরির মেশিন আর নিজস্ব তথ্যও মুছে যাবে।</p>
                        </div>
                    </Card>
                </div>
            </div>

            {showMachineModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/70 p-4">
                    <div className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <h3 className="font-display text-lg">{editingMachine ? `মেশিন ${editingMachine.code} এডিট` : `${factory.name}-এ নতুন মেশিন`}</h3>
                            <button type="button" onClick={closeModal} aria-label="বন্ধ করুন" className="text-slate-400 hover:text-slate-700">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitMachine} className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                                <label className="mb-1 block font-semibold">মেশিন কোড</label>
                                <input
                                    type="text"
                                    value={machineForm.data.code}
                                    onChange={(e) => machineForm.setData('code', e.target.value.toUpperCase())}
                                    placeholder={machineForm.data.knit_type === 'f' ? 'Auto (F-01…)' : 'Auto (M-01…)'}
                                    className={fieldClass}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block font-semibold">নিটিং ধরন *</label>
                                <select value={machineForm.data.knit_type} onChange={(e) => machineForm.setData('knit_type', e.target.value as 'c' | 'f')} className={fieldClass}>
                                    <option value="c">সার্কুলার (c)</option>
                                    <option value="f">ফ্ল্যাট (f)</option>
                                </select>
                            </div>
                            <div>
                                <label className="mb-1 block font-semibold">ডায়া</label>
                                <input type="number" value={machineForm.data.dia} onChange={(e) => machineForm.setData('dia', e.target.value)} className={fieldClass} />
                            </div>
                            <div>
                                <label className="mb-1 block font-semibold">গেজ *</label>
                                <input type="number" value={machineForm.data.gauge} onChange={(e) => machineForm.setData('gauge', e.target.value)} required className={fieldClass} />
                            </div>
                            <div>
                                <label className="mb-1 block font-semibold">ব্র্যান্ড</label>
                                <input type="text" value={machineForm.data.brand} onChange={(e) => machineForm.setData('brand', e.target.value)} className={fieldClass} />
                            </div>
                            <div>
                                <label className="mb-1 block font-semibold">অবস্থা *</label>
                                <select
                                    value={machineForm.data.status}
                                    onChange={(e) =>
                                        machineForm.setData((prev) => ({
                                            ...prev,
                                            status: e.target.value,
                                            broadcast_free: e.target.value === 'free' ? true : prev.broadcast_free,
                                        }))
                                    }
                                    className={fieldClass}
                                >
                                    {MACHINE_STATUSES.map((o) => (
                                        <option key={o.value} value={o.value}>
                                            {o.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="mb-1 block font-semibold">দৈনিক ক্ষমতা (কেজি) *</label>
                                <input type="number" value={machineForm.data.daily_capacity_kg} onChange={(e) => machineForm.setData('daily_capacity_kg', e.target.value)} required className={fieldClass} />
                            </div>
                            <div>
                                <label className="mb-1 block font-semibold">রেট লেবেল</label>
                                <input type="text" value={machineForm.data.rate_label} onChange={(e) => machineForm.setData('rate_label', e.target.value)} className={fieldClass} />
                            </div>
                            <div>
                                <label className="mb-1 block font-semibold">বর্তমান অর্ডার নম্বর</label>
                                <input type="text" value={machineForm.data.current_order_no} onChange={(e) => machineForm.setData('current_order_no', e.target.value)} placeholder="SC-2026-001" className={fieldClass} />
                            </div>
                            <div>
                                <label className="mb-1 block font-semibold">কবে থেকে খালি</label>
                                <input type="date" value={machineForm.data.free_from} onChange={(e) => machineForm.setData('free_from', e.target.value)} className={fieldClass} />
                            </div>
                            <div className="col-span-2">
                                <label className="mb-1 block font-semibold">যেসব কাপড় বানানো যায় (কমা দিয়ে)</label>
                                <input type="text" value={machineForm.data.supported_fabrics} onChange={(e) => machineForm.setData('supported_fabrics', e.target.value)} className={fieldClass} />
                            </div>
                            <div className="col-span-2">
                                <label className="mb-1 block font-semibold">নোট</label>
                                <input type="text" value={machineForm.data.note} onChange={(e) => machineForm.setData('note', e.target.value)} className={fieldClass} />
                            </div>
                            <div className="col-span-2 flex items-center gap-2">
                                <input type="checkbox" id="modal_broadcast" checked={machineForm.data.broadcast_free} onChange={(e) => machineForm.setData('broadcast_free', e.target.checked)} />
                                <label htmlFor="modal_broadcast" className="font-semibold">
                                    খালি মেশিন হিসেবে ব্রডকাস্ট করুন
                                </label>
                            </div>
                            <FormErrors errors={machineForm.errors} className="col-span-2" />
                            <div className="col-span-2 flex justify-end gap-2 pt-2">
                                <button type="button" onClick={closeModal} className="rounded-xl border border-slate-200 px-4 py-2 dark:border-slate-700">
                                    বাতিল
                                </button>
                                <button type="submit" disabled={machineForm.processing} className="rounded-xl bg-brand px-4 py-2 font-semibold text-white disabled:opacity-50">
                                    {editingMachine ? 'আপডেট করুন' : 'সেভ করুন'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
