import React from 'react';
import { Head } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BarChart from '@/Components/ui/BarChart';
import Card from '@/Components/ui/Card';
import Kpi from '@/Components/ui/Kpi';
import PageHead from '@/Components/ui/PageHead';

interface Props {
    summary: { conversion_pct: number | null; average_revenue_tk: number; total_machines: number; total_factories: number };
    byPlan: { name: string; factories: number; monthly_tk: number }[];
    byArea: { area: string; factories: number; machines: number }[];
    monthlyPayments: { label: string; value: number }[];
}

const tk = (n: number) => `৳ ${Math.round(n).toLocaleString('en-IN')}`;
const th = 'px-3 py-2 text-xs font-semibold';

export default function Index({ summary, byPlan, byArea, monthlyPayments }: Props) {
    return (
        <AdminLayout title="রিপোর্ট">
            <Head title="রিপোর্ট" />

            <div className="flex flex-col gap-4">
                <PageHead title="রিপোর্ট" subtitle="ব্যবসা কেমন চলছে — আয়, কোন প্যাকেজে কারা আছে, কোন এলাকায় কত ফ্যাক্টরি।" />

                <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
                    <Kpi label="ট্রায়াল থেকে পেমেন্টে" value={summary.conversion_pct === null ? '—' : `${summary.conversion_pct}%`} tone="good" />
                    <Kpi label="ফ্যাক্টরিপ্রতি গড় মাসিক আয়" value={tk(summary.average_revenue_tk)} />
                    <Kpi label="মোট ফ্যাক্টরি" value={summary.total_factories} />
                    <Kpi label="মোট মেশিন নিটখাতায়" value={summary.total_machines} />
                </div>

                <Card title="পাওয়া পেমেন্ট" action={<span className="text-slate-500">গত ৬ মাস</span>}>
                    <BarChart data={monthlyPayments} label="মাস অনুযায়ী পাওয়া পেমেন্টের বার চার্ট" format={(v) => (v >= 1000 ? `৳${Math.round(v / 1000)}k` : `৳${Math.round(v)}`)} />
                </Card>

                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-3.5">
                    <Card title="প্যাকেজ অনুযায়ী" flush>
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-100 dark:bg-slate-800">
                                    <th className={`${th} text-left`}>প্যাকেজ</th>
                                    <th className={`${th} text-right`}>ফ্যাক্টরি</th>
                                    <th className={`${th} text-right`}>মাসিক আয়</th>
                                </tr>
                            </thead>
                            <tbody>
                                {byPlan.map((r) => (
                                    <tr key={r.name} className="border-t border-slate-200 dark:border-slate-800">
                                        <td className="px-3 py-2">{r.name}</td>
                                        <td className="px-3 py-2 text-right font-mono">{r.factories}</td>
                                        <td className="px-3 py-2 text-right font-mono">{tk(r.monthly_tk)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Card>

                    <Card title="এলাকা অনুযায়ী" flush>
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-100 dark:bg-slate-800">
                                    <th className={`${th} text-left`}>এলাকা</th>
                                    <th className={`${th} text-right`}>ফ্যাক্টরি</th>
                                    <th className={`${th} text-right`}>মেশিন</th>
                                </tr>
                            </thead>
                            <tbody>
                                {byArea.map((r) => (
                                    <tr key={r.area} className="border-t border-slate-200 dark:border-slate-800">
                                        <td className="px-3 py-2">{r.area}</td>
                                        <td className="px-3 py-2 text-right font-mono">{r.factories}</td>
                                        <td className="px-3 py-2 text-right font-mono">{r.machines}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
