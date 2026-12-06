import React, { FormEvent } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import FormErrors from '@/Components/FormErrors';
import PageHead from '@/Components/ui/PageHead';

interface Props {
    announcements: { id: number; audience: string; channels_json: string[]; message: string; reach_count: number; created_at: string; sender?: { name: string } | null }[];
    audiences: Record<string, { label: string; count: number }>;
}

const CHANNELS: Record<string, string> = { app: 'অ্যাপে', wa: 'WhatsApp', mail: 'ইমেইল', sms: 'SMS' };
const fieldClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800';

export default function Index({ announcements, audiences }: Props) {
    const form = useForm({ audience: 'all', channels: ['app'] as string[], message: '' });

    const toggle = (channel: string) =>
        form.setData('channels', form.data.channels.includes(channel) ? form.data.channels.filter((c) => c !== channel) : [...form.data.channels, channel]);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route('admin.announcements.store'), { preserveScroll: true, onSuccess: () => form.reset('message') });
    };

    return (
        <AdminLayout title="ঘোষণা">
            <Head title="ঘোষণা" />

            <div className="flex flex-col gap-4">
                <PageHead title="ঘোষণা" subtitle="সবাইকে বা নির্দিষ্ট দলকে খবর লিখে রাখুন। SMS-এ খরচ আছে, তাই জরুরি খবর ছাড়া অ্যাপ আর WhatsApp ভালো।" />

                <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                    এখন ঘোষণা শুধু এখানে সংরক্ষণ হয়। অ্যাপ, WhatsApp, ইমেইল বা SMS-এ নিজে থেকে পাঠানোর সংযোগ এখনও বসানো হয়নি।
                </p>

                <div className="grid items-start gap-3.5 lg:grid-cols-[380px_minmax(0,1fr)]">
                    <Card title="নতুন ঘোষণা">
                        <form onSubmit={submit} className="flex flex-col gap-3">
                            <label className="text-[13px] text-slate-500">
                                কাদের কাছে
                                <select className={`${fieldClass} mt-1`} value={form.data.audience} onChange={(e) => form.setData('audience', e.target.value)}>
                                    {Object.entries(audiences).map(([key, a]) => (
                                        <option key={key} value={key}>
                                            {a.label} ({a.count})
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <div>
                                <span className="text-[13px] text-slate-500">কোথায়</span>
                                <div className="mt-1 flex flex-wrap gap-2">
                                    {Object.entries(CHANNELS).map(([key, label]) => (
                                        <button
                                            key={key}
                                            type="button"
                                            onClick={() => toggle(key)}
                                            aria-pressed={form.data.channels.includes(key)}
                                            className={`rounded-full border px-3 py-1 text-sm ${form.data.channels.includes(key) ? 'border-transparent bg-brand text-white' : 'border-slate-200 dark:border-slate-700'}`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <label className="text-[13px] text-slate-500">
                                মেসেজ
                                <textarea
                                    required
                                    rows={4}
                                    className={`${fieldClass} mt-1`}
                                    value={form.data.message}
                                    onChange={(e) => form.setData('message', e.target.value)}
                                    placeholder="যেমন: শনিবার রাত ২টা থেকে ৩টা পর্যন্ত সার্ভার আপডেট চলবে।"
                                />
                            </label>
                            <FormErrors errors={form.errors} />
                            <button type="submit" disabled={form.processing} className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                                সংরক্ষণ করুন
                            </button>
                        </form>
                    </Card>

                    <Card title="আগের ঘোষণা" flush>
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-sm">
                                <thead>
                                    <tr className="bg-slate-100 text-left text-xs dark:bg-slate-800">
                                        <th className="px-3 py-2 font-semibold">তারিখ</th>
                                        <th className="px-3 py-2 font-semibold">কাদের</th>
                                        <th className="px-3 py-2 font-semibold">কোথায়</th>
                                        <th className="px-3 py-2 font-semibold">মেসেজ</th>
                                        <th className="px-3 py-2 text-right font-semibold">জন</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {announcements.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="px-3 py-10 text-center text-slate-500">
                                                এখনও কোনো ঘোষণা নেই
                                            </td>
                                        </tr>
                                    )}
                                    {announcements.map((a) => (
                                        <tr key={a.id} className="border-t border-slate-200 dark:border-slate-800">
                                            <td className="whitespace-nowrap px-3 py-2.5 text-xs">{a.created_at.slice(0, 10)}</td>
                                            <td className="px-3 py-2.5 text-xs">{audiences[a.audience]?.label ?? a.audience}</td>
                                            <td className="px-3 py-2.5 text-xs">{a.channels_json.map((c) => CHANNELS[c] ?? c).join(', ')}</td>
                                            <td className="px-3 py-2.5 text-xs">{a.message}</td>
                                            <td className="px-3 py-2.5 text-right font-mono">{a.reach_count}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
