import React, { FormEvent, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import FormErrors from '@/Components/FormErrors';
import Kpi from '@/Components/ui/Kpi';
import PageHead from '@/Components/ui/PageHead';
import Pill from '@/Components/ui/Pill';
import { Plus, X } from 'lucide-react';
import { FactoryRef } from '@/types';
import { PRIORITY, STATUS } from '@/utils/tickets';

interface Ticket {
    id: number;
    ticket_no: string;
    from_name: string;
    contact_name: string | null;
    subject: string;
    priority: 'high' | 'normal' | 'low';
    status: 'open' | 'pending' | 'closed';
    created_at: string;
}

interface Props {
    tickets: Ticket[];
    factories: FactoryRef[];
    summary: { open: number; pending: number };
}

const fieldClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800';

export default function Index({ tickets, factories, summary }: Props) {
    const [open, setOpen] = useState(false);
    const form = useForm({ factory_id: '', from_name: '', contact_name: '', subject: '', priority: 'normal', message: '' });

    const pickFactory = (id: string) => {
        const factory = factories.find((x) => String(x.id) === id);
        form.setData((prev) => ({ ...prev, factory_id: id, from_name: factory ? factory.name : prev.from_name }));
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('admin.support.store'));
    };

    return (
        <AdminLayout title="সাপোর্ট টিকিট">
            <Head title="সাপোর্ট টিকিট" />

            <div className="flex flex-col gap-4">
                <PageHead
                    title="সাপোর্ট টিকিট"
                    subtitle="ফ্যাক্টরি, ভেন্ডর আর পার্টনারদের সমস্যা। ফোন বা WhatsApp-এ আসা সমস্যাও এখানে লিখে রাখুন।"
                    actions={
                        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white">
                            <Plus className="h-3.5 w-3.5" /> নতুন টিকিট
                        </button>
                    }
                />

                <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
                    <Kpi label="খোলা" value={summary.open} tone={summary.open > 0 ? 'alert' : 'default'} />
                    <Kpi label="উত্তরের অপেক্ষায়" value={summary.pending} />
                </div>

                <Card flush>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-100 text-left text-xs dark:bg-slate-800">
                                    <th className="px-3 py-2 font-semibold">টিকিট</th>
                                    <th className="px-3 py-2 font-semibold">কে</th>
                                    <th className="px-3 py-2 font-semibold">বিষয়</th>
                                    <th className="px-3 py-2 font-semibold">গুরুত্ব</th>
                                    <th className="px-3 py-2 font-semibold">অবস্থা</th>
                                    <th className="px-3 py-2 font-semibold">কবে</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tickets.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-3 py-10 text-center text-slate-500">
                                            কোনো টিকিট নেই
                                        </td>
                                    </tr>
                                )}
                                {tickets.map((t) => (
                                    <tr key={t.id} className="border-t border-slate-200 hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800">
                                        <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs">
                                            <Link href={route('admin.support.show', t.id)} className="font-semibold text-blue-600 hover:underline">
                                                {t.ticket_no}
                                            </Link>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-xs">
                                            <b>{t.from_name}</b>
                                            <div className="text-slate-500">{t.contact_name}</div>
                                        </td>
                                        <td className="px-3 py-2.5 text-xs">{t.subject}</td>
                                        <td className="px-3 py-2.5">
                                            <Pill tone={PRIORITY[t.priority].tone}>{PRIORITY[t.priority].label}</Pill>
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <Pill tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Pill>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-500">{t.created_at.slice(0, 10)}</td>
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
                            <h3 className="font-display text-lg">নতুন টিকিট</h3>
                            <button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ করুন" className="text-slate-400 hover:text-slate-700">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <form onSubmit={submit} className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                            <label className="block sm:col-span-2">
                                <span className="mb-1 block font-semibold">ফ্যাক্টরি (থাকলে)</span>
                                <select className={fieldClass} value={form.data.factory_id} onChange={(e) => pickFactory(e.target.value)}>
                                    <option value="">কোনো ফ্যাক্টরি নয়</option>
                                    {factories.map((f) => (
                                        <option key={f.id} value={f.id}>
                                            {f.code} — {f.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">কার পক্ষ থেকে *</span>
                                <input required className={fieldClass} value={form.data.from_name} onChange={(e) => form.setData('from_name', e.target.value)} />
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">যোগাযোগ করা ব্যক্তি</span>
                                <input className={fieldClass} value={form.data.contact_name} onChange={(e) => form.setData('contact_name', e.target.value)} />
                            </label>
                            <label className="block sm:col-span-2">
                                <span className="mb-1 block font-semibold">বিষয় *</span>
                                <input required className={fieldClass} value={form.data.subject} onChange={(e) => form.setData('subject', e.target.value)} />
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">গুরুত্ব *</span>
                                <select className={fieldClass} value={form.data.priority} onChange={(e) => form.setData('priority', e.target.value)}>
                                    {Object.entries(PRIORITY).map(([k, v]) => (
                                        <option key={k} value={k}>
                                            {v.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="block sm:col-span-2">
                                <span className="mb-1 block font-semibold">সমস্যা *</span>
                                <textarea required rows={4} className={fieldClass} value={form.data.message} onChange={(e) => form.setData('message', e.target.value)} />
                            </label>
                            <FormErrors errors={form.errors} className="sm:col-span-2" />
                            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800 sm:col-span-2">
                                <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 dark:border-slate-700">
                                    বাতিল
                                </button>
                                <button type="submit" disabled={form.processing} className="rounded-xl bg-brand px-5 py-2 font-semibold text-white disabled:opacity-50">
                                    টিকিট খুলুন
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
