import React, { FormEvent, useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import FormErrors from '@/Components/FormErrors';
import PageHead from '@/Components/ui/PageHead';
import Pill from '@/Components/ui/Pill';
import { Pencil, Plus, X } from 'lucide-react';
import { PageProps } from '@/types';

interface Member {
    id: number;
    name: string;
    email: string | null;
    phone: string;
    admin_role: string;
    is_active: boolean;
    last_login_label: string | null;
}

interface Props {
    members: Member[];
    roles: Record<string, { name: string; permissions: Record<string, 'none' | 'view' | 'edit'> }>;
    modules: Record<string, string>;
}

const LEVEL = {
    edit: { label: 'বদলাতে পারে', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
    view: { label: 'শুধু দেখে', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300' },
    none: { label: 'বন্ধ', cls: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400' },
};

const fieldClass = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800';

export default function Index({ members, roles, modules }: Props) {
    const { auth } = usePage<PageProps>().props;
    const [editing, setEditing] = useState<Member | null>(null);
    const [open, setOpen] = useState(false);

    const form = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        password_confirmation: '',
        admin_role: 'sup',
        is_active: true,
    });

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setOpen(true);
    };

    const openEdit = (m: Member) => {
        setEditing(m);
        form.clearErrors();
        form.setData({
            name: m.name,
            email: m.email || '',
            phone: m.phone,
            password: '',
            password_confirmation: '',
            admin_role: m.admin_role,
            is_active: m.is_active,
        });
        setOpen(true);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => setOpen(false) };
        if (editing) {
            form.put(route('admin.team.update', editing.id), options);
        } else {
            form.post(route('admin.team.store'), options);
        }
    };

    return (
        <AdminLayout title="অ্যাডমিন টিম ও অনুমতি">
            <Head title="অ্যাডমিন টিম" />

            <div className="flex flex-col gap-4">
                <PageHead
                    title="অ্যাডমিন টিম ও অনুমতি"
                    subtitle="কে এই প্যানেলে ঢুকতে পারে আর কী দেখতে বা বদলাতে পারে। প্রতিটা বদল অডিট লগে ওঠে।"
                    actions={
                        <button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white">
                            <Plus className="h-3.5 w-3.5" /> নতুন অ্যাডমিন
                        </button>
                    }
                />

                <Card flush>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-100 text-left text-xs dark:bg-slate-800">
                                    <th className="px-3 py-2 font-semibold">নাম</th>
                                    <th className="px-3 py-2 font-semibold">ভূমিকা</th>
                                    <th className="px-3 py-2 font-semibold">মোবাইল</th>
                                    <th className="px-3 py-2 font-semibold">শেষ লগইন</th>
                                    <th className="px-3 py-2 font-semibold">অবস্থা</th>
                                    <th className="px-3 py-2" />
                                </tr>
                            </thead>
                            <tbody>
                                {members.map((m) => (
                                    <tr key={m.id} className="border-t border-slate-200 dark:border-slate-800">
                                        <td className="whitespace-nowrap px-3 py-2.5">
                                            <b>{m.name}</b> {m.id === auth.user?.id && <span className="text-xs text-slate-500">(আপনি)</span>}
                                            <div className="text-xs text-slate-500">{m.email}</div>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2.5">{roles[m.admin_role]?.name ?? m.admin_role}</td>
                                        <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs">{m.phone}</td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-xs">{m.last_login_label || '—'}</td>
                                        <td className="whitespace-nowrap px-3 py-2.5">
                                            <Pill tone={m.is_active ? 'ok' : 'idle'}>{m.is_active ? 'চালু' : 'বন্ধ'}</Pill>
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                                            <button type="button" onClick={() => openEdit(m)} title="এডিট" aria-label="এডিট" className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40">
                                                <Pencil className="h-4 w-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>

                <Card title="কোন ভূমিকা কী পারে" flush>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-100 text-left text-xs dark:bg-slate-800">
                                    <th className="px-3 py-2 font-semibold">পাতা</th>
                                    {Object.values(roles).map((r) => (
                                        <th key={r.name} className="whitespace-nowrap px-3 py-2 font-semibold">
                                            {r.name}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(modules).map(([key, label]) => (
                                    <tr key={key} className="border-t border-slate-200 dark:border-slate-800">
                                        <td className="px-3 py-2">{label}</td>
                                        {Object.entries(roles).map(([roleKey, r]) => {
                                            const level = LEVEL[r.permissions[key] ?? 'none'];
                                            return (
                                                <td key={roleKey} className="px-3 py-2">
                                                    <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${level.cls}`}>{level.label}</span>
                                                </td>
                                            );
                                        })}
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
                            <h3 className="font-display text-lg">{editing ? `${editing.name} — এডিট` : 'নতুন অ্যাডমিন'}</h3>
                            <button type="button" onClick={() => setOpen(false)} aria-label="বন্ধ করুন" className="text-slate-400 hover:text-slate-700">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <form onSubmit={submit} className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                            <label className="block">
                                <span className="mb-1 block font-semibold">নাম *</span>
                                <input required className={fieldClass} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">ভূমিকা *</span>
                                <select className={fieldClass} value={form.data.admin_role} onChange={(e) => form.setData('admin_role', e.target.value)}>
                                    {Object.entries(roles).map(([key, r]) => (
                                        <option key={key} value={key}>
                                            {r.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">ইমেইল (লগইন) *</span>
                                <input required type="email" className={fieldClass} value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} />
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">মোবাইল *</span>
                                <input required className={fieldClass} value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">পাসওয়ার্ড {editing ? '(বদলাতে চাইলে)' : '*'}</span>
                                <input type="password" required={!editing} className={fieldClass} value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} />
                            </label>
                            <label className="block">
                                <span className="mb-1 block font-semibold">পাসওয়ার্ড আবার</span>
                                <input type="password" className={fieldClass} value={form.data.password_confirmation} onChange={(e) => form.setData('password_confirmation', e.target.value)} />
                            </label>
                            {editing && (
                                <label className="flex items-center gap-2 font-semibold sm:col-span-2">
                                    <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} />
                                    অ্যাকাউন্ট চালু
                                </label>
                            )}
                            <FormErrors errors={form.errors} className="sm:col-span-2" />
                            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800 sm:col-span-2">
                                <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 dark:border-slate-700">
                                    বাতিল
                                </button>
                                <button type="submit" disabled={form.processing} className="rounded-xl bg-brand px-5 py-2 font-semibold text-white disabled:opacity-50">
                                    {editing ? 'আপডেট করুন' : 'যোগ করুন'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
