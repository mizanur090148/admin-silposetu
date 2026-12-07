import React, { FormEvent } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import FormErrors from '@/Components/FormErrors';
import PageHead from '@/Components/ui/PageHead';

interface Plan {
    code: string;
    bn_name: string;
    max_machines: number | null;
    monthly_tk: number;
    annual_tk: number;
    factories: number;
}

interface Props {
    plans: Plan[];
    groups: Record<string, Record<string, string>>;
    matrix: Record<string, Record<string, boolean>>;
    limits: Record<string, { users: number; gb: number }>;
}

const tk = (n: number) => `৳ ${n.toLocaleString('en-IN')}`;

export default function Index({ plans, groups, matrix, limits }: Props) {
    const form = useForm({ matrix, limits });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.put(route('admin.plans.update'), { preserveScroll: true });
    };

    const toggle = (plan: string, feature: string, on: boolean) =>
        form.setData('matrix', { ...form.data.matrix, [plan]: { ...form.data.matrix[plan], [feature]: on } });

    const setLimit = (plan: string, key: 'users' | 'gb', value: string) =>
        form.setData('limits', { ...form.data.limits, [plan]: { ...form.data.limits[plan], [key]: Number(value.replace(/\D/g, '')) } });

    const groupRow = (title: string) => (
        <tr className="bg-slate-100 dark:bg-slate-800">
            <td colSpan={plans.length + 1} className="px-3 py-1.5 text-xs font-semibold text-slate-500">
                {title}
            </td>
        </tr>
    );

    return (
        <AdminLayout title="প্যাকেজ ও দাম">
            <Head title="প্যাকেজ ও দাম" />

            <form onSubmit={submit} className="flex flex-col gap-4">
                <PageHead title="প্যাকেজ ও দাম" subtitle="কোন প্যাকেজে কত মেশিন, কত দাম আর কোন ফিচার। বার্ষিক পেমেন্টে ১০% ছাড়।" />

                <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
                    {plans.map((p) => (
                        <Card key={p.code} title={p.bn_name}>
                            <p className="font-mono text-2xl">{tk(p.monthly_tk)}</p>
                            <p className="text-xs text-slate-500">মাসে · বার্ষিক {tk(p.annual_tk)}</p>
                            <p className="mt-2 text-sm">{p.max_machines ? `সর্বোচ্চ ${p.max_machines}টা মেশিন` : 'যত খুশি মেশিন'}</p>
                            <p className="text-xs text-slate-500">এখন {p.factories}টা ফ্যাক্টরি</p>
                        </Card>
                    ))}
                </div>

                <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                    দাম আর মেশিন সীমা কোডে ঠিক করা (অ্যাডমিন আর KnitKhata দুই জায়গায়), এখান থেকে বদলানো যায় না। ফিচার আর সীমার টিক এখানে সেভ হয়, কিন্তু KnitKhata অ্যাপ এখনও এগুলো পড়ে না।
                </p>

                <Card title="কোন প্যাকেজে কোন ফিচার" flush>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="text-xs">
                                    <th className="px-3 py-2 text-left font-semibold">ফিচার</th>
                                    {plans.map((p) => (
                                        <th key={p.code} className="px-3 py-2 text-center font-semibold">
                                            {p.bn_name}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(groups).map(([title, features]) => (
                                    <React.Fragment key={title}>
                                        {groupRow(title)}
                                        {Object.entries(features).map(([key, label]) => (
                                            <tr key={key} className="border-t border-slate-200 dark:border-slate-800">
                                                <td className="px-3 py-2">{label}</td>
                                                {plans.map((p) => (
                                                    <td key={p.code} className="px-3 py-2 text-center">
                                                        <input
                                                            type="checkbox"
                                                            aria-label={`${p.bn_name} — ${label}`}
                                                            checked={form.data.matrix[p.code]?.[key] ?? false}
                                                            onChange={(e) => toggle(p.code, key, e.target.checked)}
                                                        />
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </React.Fragment>
                                ))}
                                {groupRow('সীমা (০ = সীমা নেই)')}
                                {(
                                    [
                                        ['users', 'ইউজার কতজন'],
                                        ['gb', 'ছবি ও ভয়েসের জায়গা (GB)'],
                                    ] as const
                                ).map(([key, label]) => (
                                    <tr key={key} className="border-t border-slate-200 dark:border-slate-800">
                                        <td className="px-3 py-2">{label}</td>
                                        {plans.map((p) => (
                                            <td key={p.code} className="px-3 py-2 text-center">
                                                <input
                                                    inputMode="numeric"
                                                    aria-label={`${p.bn_name} — ${label}`}
                                                    value={form.data.limits[p.code]?.[key] ?? 0}
                                                    onChange={(e) => setLimit(p.code, key, e.target.value)}
                                                    className="w-20 rounded-md border border-slate-200 bg-white px-2 py-1 text-center text-sm dark:border-slate-700 dark:bg-slate-900"
                                                />
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>

                <FormErrors errors={form.errors} />
                <div>
                    <button type="submit" disabled={form.processing} className="rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
                        সেভ করুন
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
