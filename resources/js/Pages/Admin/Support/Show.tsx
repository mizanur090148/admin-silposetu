import React, { FormEvent } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import FormErrors from '@/Components/FormErrors';
import PageHead from '@/Components/ui/PageHead';
import Pill from '@/Components/ui/Pill';
import { ArrowLeft } from 'lucide-react';
import { PRIORITY, STATUS } from '@/utils/tickets';

interface Props {
    ticket: {
        id: number;
        ticket_no: string;
        from_name: string;
        contact_name: string | null;
        subject: string;
        priority: 'high' | 'normal' | 'low';
        status: 'open' | 'pending' | 'closed';
        messages_json: { s: 'a' | 'f'; who: string; txt: string; at: string }[] | null;
    };
}

export default function Show({ ticket }: Props) {
    const form = useForm({ message: '' });

    const send = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('admin.support.reply', ticket.id), { preserveScroll: true, onSuccess: () => form.reset() });
    };

    return (
        <AdminLayout title={ticket.subject}>
            <Head title={ticket.ticket_no} />

            <div className="flex flex-col gap-4">
                <div>
                    <Link href={route('admin.support.index')} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-sm hover:border-blue-600 dark:border-slate-700 dark:bg-slate-900">
                        <ArrowLeft className="h-3.5 w-3.5" /> সব টিকিট
                    </Link>
                </div>

                <PageHead
                    title={ticket.subject}
                    subtitle={`${ticket.ticket_no} · ${ticket.from_name}${ticket.contact_name ? ` · ${ticket.contact_name}` : ''}`}
                    actions={
                        <>
                            <Pill tone={PRIORITY[ticket.priority].tone}>{PRIORITY[ticket.priority].label}</Pill>
                            <Pill tone={STATUS[ticket.status].tone}>{STATUS[ticket.status].label}</Pill>
                        </>
                    }
                />

                <Card>
                    <div className="flex flex-col gap-3">
                        {(ticket.messages_json ?? []).map((m, i) => (
                            <div key={i} className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-sm ${m.s === 'a' ? 'self-end bg-blue-100 dark:bg-blue-950/60' : 'bg-slate-100 dark:bg-slate-800'}`}>
                                <p className="mb-0.5 text-xs text-slate-500">
                                    <b>{m.s === 'a' ? 'নিটখাতা সাপোর্ট' : ticket.from_name}</b> · {m.who} ·{' '}
                                    {new Date(m.at).toLocaleString('bn-BD', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </p>
                                <p className="whitespace-pre-line">{m.txt}</p>
                            </div>
                        ))}

                        {ticket.status === 'closed' ? (
                            <Pill tone="ok">টিকিট বন্ধ</Pill>
                        ) : (
                            <form onSubmit={send} className="flex flex-col gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                                <label className="text-[13px] text-slate-500">
                                    উত্তর লিখুন
                                    <textarea
                                        required
                                        rows={3}
                                        value={form.data.message}
                                        onChange={(e) => form.setData('message', e.target.value)}
                                        placeholder="যেমন: আপনার পেমেন্ট মিলেছে, এখন চালু দেখাবে।"
                                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </label>
                                <FormErrors errors={form.errors} />
                                <div className="flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => router.post(route('admin.support.close', ticket.id), {}, { preserveScroll: true })}
                                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm hover:border-blue-600 dark:border-slate-700 dark:bg-slate-900"
                                    >
                                        সমাধান হয়েছে — বন্ধ করুন
                                    </button>
                                    <button type="submit" disabled={form.processing} className="rounded-lg bg-brand px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
                                        উত্তর যোগ করুন
                                    </button>
                                </div>
                                <p className="text-xs text-slate-500">উত্তরটা এখানে লেখা থাকে। ফ্যাক্টরিকে পাঠাতে হলে ফোন বা WhatsApp-এ আলাদা করে জানান।</p>
                            </form>
                        )}
                    </div>
                </Card>
            </div>
        </AdminLayout>
    );
}
