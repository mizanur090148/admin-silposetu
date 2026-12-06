import React, { FormEvent, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import FormErrors from '@/Components/FormErrors';
import Kpi from '@/Components/ui/Kpi';
import PageHead from '@/Components/ui/PageHead';
import Pill, { PillTone } from '@/Components/ui/Pill';
import { Plus, X } from 'lucide-react';
import { FactoryRef } from '@/types';

interface PaymentRow {
    id: number;
    invoice_no: string;
    amount_tk: string | number;
    for_label: string;
    method: string;
    trx_id: string | null;
    paid_on: string;
    status: 'verify' | 'ok' | 'failed';
    factory?: FactoryRef | null;
}

interface Props {
    payments: PaymentRow[];
    overdue: { id: number; code: string; name: string; phone: string | null; plan_code: string; days_over: number; amount_tk: number }[];
    factories: FactoryRef[];
    summary: { received_this_month_tk: number; verify_count: number; verify_tk: number; overdue_count: number; annual_customers: number };
}

const METHODS: Record<string, string> = { bkash: 'বিকাশ', nagad: 'নগদ', bank: 'ব্যাংক', cash: 'নগদ টাকা' };
const STATUS: Record<string, { tone: PillTone; label: string }> = {
    ok: { tone: 'ok', label: 'পাওয়া গেছে' },
    verify: { tone: 'warn', label: 'যাচাই বাকি' },
    failed: { tone: 'bad', label: 'আসেনি' },
};
const tk = (n: number | string) => `৳ ${Math.round(Number(n)).toLocaleString('en-IN')}`;
const fieldClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800';
const table = 'w-full border-collapse text-sm';
const th = 'whitespace-nowrap px-3 py-2 text-left text-xs font-semibold';
const td = 'whitespace-nowrap px-3 py-2.5';

export default function Index({ payments, overdue, factories, summary }: Props) {
    const [open, setOpen] = useState(false);
    const form = useForm({
        factory_id: factories[0] ? String(factories[0].id) : '',
        amount_tk: '',
        for_label: '',
        method: 'bkash',
        trx_id: '',
        paid_on: new Date().toISOString().slice(0, 10),
        status: 'verify',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('admin.subscriptions.payments.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                form.reset('amount_tk', 'for_label', 'trx_id');
            },
        });
    };

    const verify = (id: number, status: 'ok' | 'failed') => router.post(route('admin.subscriptions.payments.verify', id), { status }, { preserveScroll: true });

    const toVerify = payments.filter((p) => p.status === 'verify');

    return (
        <AdminLayout title="সাবস্ক্রিপশন ও পেমেন্ট">
            <Head title="সাবস্ক্রিপশন ও পেমেন্ট" />

            <div className="flex flex-col gap-4">
                <PageHead
                    title="সাবস্ক্রিপশন ও পেমেন্ট"
                    subtitle="ফ্যাক্টরিদের বিল, বিকাশ-নগদ-ব্যাংকের পেমেন্ট যাচাই আর বাকি আদায়।"
                    actions={
                        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white">
                            <Plus className="h-3.5 w-3.5" /> পেমেন্ট লিখুন
                        </button>
                    }
                />

                <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
                    <Kpi label="এ মাসে এ পর্যন্ত পাওয়া" value={tk(summary.received_this_month_tk)} tone="good" />
                    <Kpi label="যাচাই বাকি" value={summary.verify_count} hint={tk(summary.verify_tk)} tone={summary.verify_count > 0 ? 'alert' : 'default'} />
                    <Kpi label="ট্রায়াল শেষ, বাকি" value={`${summary.overdue_count}টা ফ্যাক্টরি`} />
                    <Kpi label="বার্ষিক গ্রাহক" value={summary.annual_customers} hint="১০% ছাড়ে" />
                </div>

                <Card title="যাচাই করুন">
                    <p className="mb-3 text-sm text-slate-500">
                        ফ্যাক্টরি "টাকা দিয়েছি" জানিয়েছে। বিকাশ বা ব্যাংকের স্টেটমেন্টে TrxID মিলিয়ে তারপর নিশ্চিত করুন। মিললে ফ্যাক্টরির ফ্রি ট্রায়াল শেষ হয়ে চালু হয়ে যাবে।
                    </p>
                    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                        <table className={table}>
                            <thead>
                                <tr className="bg-slate-100 dark:bg-slate-800">
                                    <th className={th}>ইনভয়েস</th>
                                    <th className={th}>ফ্যাক্টরি</th>
                                    <th className={th}>কিসের</th>
                                    <th className={`${th} text-right`}>টাকা</th>
                                    <th className={th}>মাধ্যম</th>
                                    <th className={th}>TrxID</th>
                                    <th className={th} />
                                </tr>
                            </thead>
                            <tbody>
                                {toVerify.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                                            যাচাই করার মতো কিছু নেই
                                        </td>
                                    </tr>
                                )}
                                {toVerify.map((p) => (
                                    <tr key={p.id} className="border-t border-slate-200 dark:border-slate-800">
                                        <td className={`${td} font-mono text-xs`}>{p.invoice_no}</td>
                                        <td className={td}>{p.factory?.name}</td>
                                        <td className={`${td} text-xs`}>{p.for_label}</td>
                                        <td className={`${td} text-right font-mono`}>{tk(p.amount_tk)}</td>
                                        <td className={`${td} text-xs`}>{METHODS[p.method] ?? p.method}</td>
                                        <td className={`${td} font-mono text-xs`}>{p.trx_id ?? '—'}</td>
                                        <td className={`${td} text-right`}>
                                            <button type="button" onClick={() => verify(p.id, 'ok')} className="mr-1.5 rounded-lg bg-brand px-3 py-1 text-xs font-semibold text-white">
                                                মিলেছে
                                            </button>
                                            <button type="button" onClick={() => verify(p.id, 'failed')} className="rounded-lg border border-rose-300 px-3 py-1 text-xs text-rose-600 dark:border-rose-800">
                                                মেলেনি
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>

                <Card title="বাকি আদায়" flush>
                    <div className="overflow-x-auto">
                        <table className={table}>
                            <thead>
                                <tr className="bg-slate-100 dark:bg-slate-800">
                                    <th className={th}>ফ্যাক্টরি</th>
                                    <th className={`${th} text-right`}>মাসে দিতে হবে</th>
                                    <th className={`${th} text-right`}>কত দিন আগে শেষ</th>
                                </tr>
                            </thead>
                            <tbody>
                                {overdue.length === 0 && (
                                    <tr>
                                        <td colSpan={3} className="px-3 py-8 text-center text-slate-500">
                                            কোনো ফ্যাক্টরির ট্রায়াল শেষ হয়ে পড়ে নেই
                                        </td>
                                    </tr>
                                )}
                                {overdue.map((f) => (
                                    <tr key={f.id} className="border-t border-slate-200 dark:border-slate-800">
                                        <td className={td}>
                                            <b>{f.name}</b>
                                            <div className="font-mono text-xs text-slate-500">
                                                {f.code} · {f.phone ?? '—'}
                                            </div>
                                        </td>
                                        <td className={`${td} text-right font-mono`}>{tk(f.amount_tk)}</td>
                                        <td className={`${td} text-right font-mono`}>{f.days_over}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>

                <Card title="সব পেমেন্ট" flush>
                    <div className="overflow-x-auto">
                        <table className={table}>
                            <thead>
                                <tr className="bg-slate-100 dark:bg-slate-800">
                                    <th className={th}>ইনভয়েস</th>
                                    <th className={th}>তারিখ</th>
                                    <th className={th}>ফ্যাক্টরি</th>
                                    <th className={th}>কিসের</th>
                                    <th className={`${th} text-right`}>টাকা</th>
                                    <th className={th}>মাধ্যম</th>
                                    <th className={th}>অবস্থা</th>
                                </tr>
                            </thead>
                            <tbody>
                                {payments.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                                            এখনও কোনো পেমেন্ট লেখা হয়নি
                                        </td>
                                    </tr>
                                )}
                                {payments.map((p) => (
                                    <tr key={p.id} className="border-t border-slate-200 dark:border-slate-800">
                                        <td className={`${td} font-mono text-xs`}>{p.invoice_no}</td>
                                        <td className={`${td} text-xs`}>{p.paid_on}</td>
                                        <td className={td}>{p.factory?.name}</td>
                                        <td className={`${td} text-xs`}>{p.for_label}</td>
                                        <td className={`${td} text-right font-mono`}>{tk(p.amount_tk)}</td>
                                        <td className={`${td} text-xs`}>{METHODS[p.method] ?? p.method}</td>
                                        <td className={td}>
                                            <Pill tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Pill>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/70 p-4">
                    <div className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <h3 className="font-display text-lg">পেমেন্ট লিখুন</h3>
                            <button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ করুন" className="text-slate-400 hover:text-slate-700">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <form onSubmit={submit} className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                            <label className="block sm:col-span-2">
                                <span className="mb-1 block font-semibold">ফ্যাক্টরি *</span>
                                <select className={fieldClass} value={form.data.factory_id} onChange={(e) => form.setData('factory_id', e.target.value)}>
                                    {factories.map((f) => (
                                        <option key={f.id} value={f.id}>
                                            {f.code} — {f.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">টাকা *</span>
                                <input required type="number" min={1} className={fieldClass} value={form.data.amount_tk} onChange={(e) => form.setData('amount_tk', e.target.value)} />
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">কিসের জন্য *</span>
                                <input required placeholder="নভেম্বর ২০২৬" className={fieldClass} value={form.data.for_label} onChange={(e) => form.setData('for_label', e.target.value)} />
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">মাধ্যম *</span>
                                <select className={fieldClass} value={form.data.method} onChange={(e) => form.setData('method', e.target.value)}>
                                    {Object.entries(METHODS).map(([k, v]) => (
                                        <option key={k} value={k}>
                                            {v}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">TrxID</span>
                                <input className={fieldClass} value={form.data.trx_id} onChange={(e) => form.setData('trx_id', e.target.value)} />
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">তারিখ *</span>
                                <input required type="date" className={fieldClass} value={form.data.paid_on} onChange={(e) => form.setData('paid_on', e.target.value)} />
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">অবস্থা *</span>
                                <select className={fieldClass} value={form.data.status} onChange={(e) => form.setData('status', e.target.value)}>
                                    <option value="verify">যাচাই বাকি</option>
                                    <option value="ok">মিলে গেছে (ফ্যাক্টরি চালু হবে)</option>
                                </select>
                            </label>
                            <FormErrors errors={form.errors} className="sm:col-span-2" />
                            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800 sm:col-span-2">
                                <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 dark:border-slate-700">
                                    বাতিল
                                </button>
                                <button type="submit" disabled={form.processing} className="rounded-xl bg-brand px-5 py-2 font-semibold text-white disabled:opacity-50">
                                    সেভ করুন
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
