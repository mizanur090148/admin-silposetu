import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import PageHead from '@/Components/ui/PageHead';
import Pill from '@/Components/ui/Pill';

interface Item {
    type: 'ad' | 'supplier' | 'vendor';
    id: number;
    kind: string;
    who: string;
    title: string;
    date: string | null;
    state: 'new' | 'ok' | 'no';
}

interface Props {
    items: Item[];
    pending: number;
    filter: 'new' | 'done' | 'all';
}

const FILTERS = { new: 'অপেক্ষায়', done: 'শেষ হয়েছে', all: 'সব' };

export default function Index({ items, pending, filter }: Props) {
    const decide = (item: Item, decision: 'ok' | 'no') =>
        router.post(route('admin.approvals.decide', [item.type, item.id]), { decision }, { preserveScroll: true });

    return (
        <AdminLayout title="অনুমোদন ও অভিযোগ">
            <Head title="অনুমোদন ও অভিযোগ" />

            <div className="flex flex-col gap-4">
                <PageHead
                    title="অনুমোদন ও অভিযোগ"
                    subtitle={`বিজ্ঞাপন আর ভেরিফায়েড ব্যাজ সবাই দেখার আগে এখানে যাচাই হয়। অপেক্ষায় আছে ${pending}টা।`}
                />

                <div className="flex flex-wrap gap-2">
                    {(Object.keys(FILTERS) as (keyof typeof FILTERS)[]).map((key) => (
                        <Link
                            key={key}
                            href={route('admin.approvals.index', { filter: key })}
                            className={`rounded-full border px-4 py-1.5 text-sm ${filter === key ? 'border-transparent bg-brand font-semibold text-white' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'}`}
                        >
                            {FILTERS[key]}
                        </Link>
                    ))}
                </div>

                <Card flush>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-100 text-left text-xs dark:bg-slate-800">
                                    <th className="px-3 py-2 font-semibold">ধরন</th>
                                    <th className="px-3 py-2 font-semibold">কে জমা দিয়েছে</th>
                                    <th className="px-3 py-2 font-semibold">বিষয়</th>
                                    <th className="px-3 py-2 font-semibold">কবে</th>
                                    <th className="px-3 py-2" />
                                </tr>
                            </thead>
                            <tbody>
                                {items.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-3 py-10 text-center text-slate-500">
                                            কিছু নেই
                                        </td>
                                    </tr>
                                )}
                                {items.map((item) => (
                                    <tr key={`${item.type}-${item.id}`} className="border-t border-slate-200 dark:border-slate-800">
                                        <td className="whitespace-nowrap px-3 py-2.5">
                                            <Pill tone={item.type === 'ad' ? 'acc' : 'yarn'}>{item.kind}</Pill>
                                        </td>
                                        <td className="px-3 py-2.5 text-xs font-semibold">{item.who}</td>
                                        <td className="px-3 py-2.5 text-xs">{item.title}</td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-500">{item.date ?? '—'}</td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                                            {item.state === 'new' ? (
                                                <>
                                                    <button type="button" onClick={() => decide(item, 'ok')} className="rounded-lg bg-brand px-3 py-1 text-xs font-semibold text-white">
                                                        অনুমোদন
                                                    </button>
                                                    {item.type === 'ad' && (
                                                        <button type="button" onClick={() => decide(item, 'no')} className="ml-1.5 rounded-lg border border-rose-300 px-3 py-1 text-xs text-rose-600 dark:border-rose-800">
                                                            বাতিল
                                                        </button>
                                                    )}
                                                </>
                                            ) : (
                                                <Pill tone={item.state === 'ok' ? 'ok' : 'idle'}>{item.state === 'ok' ? 'অনুমোদিত' : 'বাতিল'}</Pill>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>

                <p className="text-sm text-slate-500">
                    অভিযোগগুলো এখন{' '}
                    <Link href={route('admin.support.index')} className="font-semibold text-blue-600 hover:underline">
                        সাপোর্ট টিকিট
                    </Link>{' '}
                    হিসেবে রাখা হয়।
                </p>
            </div>
        </AdminLayout>
    );
}
