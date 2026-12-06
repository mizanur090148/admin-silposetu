import React, { FormEvent, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import PageHead from '@/Components/ui/PageHead';

interface Props {
    lists: Record<string, { title: string; items: { id: number; value: string }[] }>;
}

export default function Index({ lists }: Props) {
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});

    const add = (e: FormEvent, list: string) => {
        e.preventDefault();
        router.post(
            route('admin.master-data.store'),
            { list, value: drafts[list] ?? '' },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setDrafts((d) => ({ ...d, [list]: '' }));
                    setErrors((er) => ({ ...er, [list]: '' }));
                },
                onError: (errs) => setErrors((er) => ({ ...er, [list]: errs.value ?? 'যোগ করা গেল না' })),
            }
        );
    };

    return (
        <AdminLayout title="মাস্টার ডেটা">
            <Head title="মাস্টার ডেটা" />

            <div className="flex flex-col gap-4">
                <PageHead title="মাস্টার ডেটা" subtitle="অ্যাপের ড্রপডাউনের তালিকা। কোনো আইটেম বাদ দিলে পুরোনো রেকর্ডে সেটা থেকে যায়, শুধু নতুন এন্ট্রিতে আর দেখায় না।" />

                <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                    এই তালিকা এখন শুধু অ্যাডমিন প্যানেলে সংরক্ষিত। KnitKhata অ্যাপের ড্রপডাউন এখনও নিজের তালিকা থেকে চলে, তাই এখানের বদল অ্যাপে দেখা যাবে না।
                </p>

                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-3.5">
                    {Object.entries(lists).map(([key, list]) => (
                        <Card key={key} title={`${list.title} (${list.items.length})`}>
                            <div className="flex flex-wrap gap-1.5">
                                {list.items.map((item) => (
                                    <span key={item.id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-3 pr-1.5 text-sm dark:bg-slate-800">
                                        {item.value}
                                        <button
                                            type="button"
                                            onClick={() => router.delete(route('admin.master-data.destroy', item.id), { preserveScroll: true })}
                                            aria-label={`${item.value} বাদ দিন`}
                                            className="grid h-5 w-5 place-items-center rounded-full text-slate-500 hover:bg-rose-100 hover:text-rose-600"
                                        >
                                            ×
                                        </button>
                                    </span>
                                ))}
                            </div>
                            <form onSubmit={(e) => add(e, key)} className="mt-3 flex gap-2">
                                <input
                                    value={drafts[key] ?? ''}
                                    onChange={(e) => setDrafts((d) => ({ ...d, [key]: e.target.value }))}
                                    placeholder="নতুন যোগ করুন"
                                    aria-label={`${list.title}-এ নতুন`}
                                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                                />
                                <button type="submit" className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm hover:border-blue-600 dark:border-slate-700 dark:bg-slate-900">
                                    যোগ করুন
                                </button>
                            </form>
                            {errors[key] && <p className="mt-1 text-xs text-rose-600">{errors[key]}</p>}
                        </Card>
                    ))}
                </div>
            </div>
        </AdminLayout>
    );
}
