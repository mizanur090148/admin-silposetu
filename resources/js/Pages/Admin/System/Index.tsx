import React, { FormEvent } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import FormErrors from '@/Components/FormErrors';
import PageHead from '@/Components/ui/PageHead';

interface Props {
    settings: { maintenance: boolean; maintenance_message: string; flags: Record<string, boolean> };
    flagLabels: Record<string, string>;
}

export default function Index({ settings, flagLabels }: Props) {
    const form = useForm({ maintenance: settings.maintenance, maintenance_message: settings.maintenance_message, flags: settings.flags });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.put(route('admin.system.update'), { preserveScroll: true });
    };

    return (
        <AdminLayout title="সিস্টেম">
            <Head title="সিস্টেম" />

            <div className="flex flex-col gap-4">
                <PageHead title="সিস্টেম" subtitle="রক্ষণাবেক্ষণের বার্তা আর সবার জন্য ফিচার চালু বা বন্ধ করার সুইচ।" />

                <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                    সুইচগুলো এখন শুধু এখানে সংরক্ষিত হয়। KnitKhata অ্যাপ এই সেটিং এখনও পড়ে না, তাই বদলালে অ্যাপে কোনো প্রভাব পড়বে না।
                </p>

                <form onSubmit={submit} className="grid items-start gap-3.5 lg:grid-cols-2">
                    <Card title="রক্ষণাবেক্ষণ">
                        <div className="flex flex-col gap-3">
                            <label className="flex items-center gap-2 text-sm font-semibold">
                                <input type="checkbox" checked={form.data.maintenance} onChange={(e) => form.setData('maintenance', e.target.checked)} />
                                রক্ষণাবেক্ষণ চলছে
                            </label>
                            <label className="text-[13px] text-slate-500">
                                ব্যবহারকারীদের যে বার্তা দেখাবে
                                <input
                                    value={form.data.maintenance_message}
                                    onChange={(e) => form.setData('maintenance_message', e.target.value)}
                                    placeholder="রাত ২টা থেকে ৩টা পর্যন্ত সার্ভার আপডেট চলবে।"
                                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                            </label>
                        </div>
                    </Card>

                    <Card title="সবার জন্য ফিচার সুইচ">
                        <div className="flex flex-col gap-2.5">
                            {Object.entries(flagLabels).map(([key, label]) => (
                                <label key={key} className="flex items-center justify-between gap-3 rounded-lg bg-slate-100 px-3 py-2 text-sm dark:bg-slate-800">
                                    {label}
                                    <input type="checkbox" checked={form.data.flags[key] ?? false} onChange={(e) => form.setData('flags', { ...form.data.flags, [key]: e.target.checked })} />
                                </label>
                            ))}
                        </div>
                    </Card>

                    <div className="flex flex-col gap-2 lg:col-span-2">
                        <FormErrors errors={form.errors} />
                        <div>
                            <button type="submit" disabled={form.processing} className="rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
                                সেভ করুন
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
