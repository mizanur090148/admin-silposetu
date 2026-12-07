import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import Kpi from '@/Components/ui/Kpi';
import PageHead from '@/Components/ui/PageHead';

interface Row {
    id: number;
    code: string;
    name: string;
    plan_code: string;
    billing_cycle: string;
    domain: string;
    step: number;
}

interface Props {
    factories: Row[];
    steps: string[];
    summary: { eligible: number; live: number };
}

const PLAN: Record<string, string> = { s: 'স্টার্টার', g: 'গ্রোথ', p: 'প্রো', e: 'এন্টারপ্রাইজ' };

export default function Index({ factories, steps, summary }: Props) {
    const [domains, setDomains] = useState<Record<number, string>>({});
    const [error, setError] = useState('');

    const save = (row: Row, step: number) => {
        setError('');
        router.put(
            route('admin.gifts.update', row.id),
            { domain: domains[row.id] ?? row.domain, step },
            { preserveScroll: true, onError: (errors) => setError(`${row.name}: ${Object.values(errors).join(' ')}`) }
        );
    };

    return (
        <AdminLayout title="ওয়েবসাইট ও ইমেইল উপহার">
            <Head title="ওয়েবসাইট ও ইমেইল উপহার" />

            <div className="flex flex-col gap-4">
                <PageHead title="ওয়েবসাইট ও ইমেইল উপহার" subtitle="প্রো আর এন্টারপ্রাইজ বার্ষিক পেমেন্ট দিলে ফ্রি ওয়েবসাইট আর কোম্পানির নামে ৩টা ইমেইল পায়।" />

                <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
                    <Kpi label="পাওয়ার যোগ্য" value={summary.eligible} />
                    <Kpi label="চালু হয়েছে" value={summary.live} tone="good" />
                </div>

                {error && <p className="rounded-lg bg-rose-100 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">{error}</p>}

                <Card title="কাজের অগ্রগতি" flush>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-100 text-left text-xs dark:bg-slate-800">
                                    <th className="px-3 py-2 font-semibold">ফ্যাক্টরি</th>
                                    <th className="px-3 py-2 font-semibold">ডোমেইন</th>
                                    <th className="px-3 py-2 font-semibold">ধাপ</th>
                                    <th className="px-3 py-2" />
                                </tr>
                            </thead>
                            <tbody>
                                {factories.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="px-3 py-10 text-center text-slate-500">
                                            এখনও কোনো ফ্যাক্টরি উপহার পাওয়ার যোগ্য হয়নি
                                        </td>
                                    </tr>
                                )}
                                {factories.map((row) => (
                                    <tr key={row.id} className="border-t border-slate-200 dark:border-slate-800">
                                        <td className="whitespace-nowrap px-3 py-2.5">
                                            <Link href={route('admin.factories.show', row.id)} className="font-semibold hover:text-blue-600">
                                                {row.name}
                                            </Link>
                                            <div className="text-xs text-slate-500">
                                                {PLAN[row.plan_code] ?? row.plan_code} · {row.billing_cycle === 'y' ? 'বার্ষিক' : 'এখন মাসিক'}
                                            </div>
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <input
                                                value={domains[row.id] ?? row.domain}
                                                onChange={(e) => setDomains((d) => ({ ...d, [row.id]: e.target.value.trim() }))}
                                                placeholder="example.com"
                                                aria-label={`${row.name} ডোমেইন`}
                                                className="w-44 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-sm dark:border-slate-700 dark:bg-slate-900"
                                            />
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <div className="flex flex-wrap gap-1">
                                                {steps.map((label, i) => (
                                                    <span
                                                        key={label}
                                                        className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] ${
                                                            i < row.step
                                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                                : i === row.step
                                                                  ? 'bg-blue-100 font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                                                                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                                                        }`}
                                                    >
                                                        {label}
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                                            <button type="button" onClick={() => save(row, row.step)} className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs hover:border-blue-600 dark:border-slate-700 dark:bg-slate-900">
                                                সেভ
                                            </button>
                                            {row.step < steps.length && (
                                                <button type="button" onClick={() => save(row, row.step + 1)} className="ml-1.5 rounded-lg bg-brand px-3 py-1 text-xs font-semibold text-white">
                                                    পরের ধাপ
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
        </AdminLayout>
    );
}
