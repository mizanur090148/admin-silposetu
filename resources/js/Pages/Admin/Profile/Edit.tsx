import React, { FormEvent, InputHTMLAttributes } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Card from '@/Components/ui/Card';
import PageHead from '@/Components/ui/PageHead';
import Pill from '@/Components/ui/Pill';

interface Props {
    profile: { name: string; email: string | null; phone: string; designation: string | null; last_login_label: string | null };
    roleName: string;
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    error?: string;
}

function Field({ label, error, ...input }: FieldProps) {
    return (
        <label className="block text-[13px] text-slate-500">
            {label}
            <input
                {...input}
                aria-invalid={Boolean(error)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}
        </label>
    );
}

const submitClass = 'rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white disabled:opacity-50';

export default function Edit({ profile, roleName }: Props) {
    const info = useForm({
        name: profile.name,
        email: profile.email ?? '',
        phone: profile.phone,
        designation: profile.designation ?? '',
        current_password: '',
    });
    const password = useForm({ current_password: '', password: '', password_confirmation: '' });

    const emailChanges = info.data.email !== (profile.email ?? '');

    const saveInfo = (e: FormEvent) => {
        e.preventDefault();
        info.put(route('admin.profile.update'), { preserveScroll: true, onSuccess: () => info.setData('current_password', '') });
    };

    const savePassword = (e: FormEvent) => {
        e.preventDefault();
        password.put(route('admin.profile.password'), {
            preserveScroll: true,
            onSuccess: () => password.reset(),
            onError: () => password.reset('current_password'),
        });
    };

    return (
        <AdminLayout title="প্রোফাইল">
            <Head title="প্রোফাইল" />

            <div className="flex max-w-4xl flex-col gap-4">
                <PageHead
                    title="আমার প্রোফাইল"
                    subtitle={profile.last_login_label ? `শেষ লগইন: ${profile.last_login_label}` : 'নিজের তথ্য আর পাসওয়ার্ড বদলান।'}
                    actions={<Pill tone="acc">{roleName}</Pill>}
                />

                <div className="grid items-start gap-3.5 lg:grid-cols-2">
                    <Card title="ব্যক্তিগত তথ্য">
                        <form onSubmit={saveInfo} className="flex flex-col gap-3">
                            <Field label="নাম *" required autoComplete="name" value={info.data.name} onChange={(e) => info.setData('name', e.target.value)} error={info.errors.name} />
                            <Field label="ইমেইল (লগইন) *" type="email" required autoComplete="email" value={info.data.email} onChange={(e) => info.setData('email', e.target.value)} error={info.errors.email} />
                            <Field label="মোবাইল *" required autoComplete="tel" value={info.data.phone} onChange={(e) => info.setData('phone', e.target.value)} error={info.errors.phone} />
                            <Field label="পদবি" value={info.data.designation} onChange={(e) => info.setData('designation', e.target.value)} error={info.errors.designation} />
                            {emailChanges && (
                                <Field
                                    label="ইমেইল বদলাতে বর্তমান পাসওয়ার্ড দিন *"
                                    type="password"
                                    required
                                    autoComplete="current-password"
                                    value={info.data.current_password}
                                    onChange={(e) => info.setData('current_password', e.target.value)}
                                    error={info.errors.current_password}
                                />
                            )}
                            <div className="flex justify-end">
                                <button type="submit" disabled={info.processing || !info.isDirty} className={submitClass}>
                                    তথ্য সেভ করুন
                                </button>
                            </div>
                        </form>
                    </Card>

                    <Card title="পাসওয়ার্ড বদলান">
                        <form onSubmit={savePassword} className="flex flex-col gap-3">
                            <Field
                                label="বর্তমান পাসওয়ার্ড *"
                                type="password"
                                required
                                autoComplete="current-password"
                                value={password.data.current_password}
                                onChange={(e) => password.setData('current_password', e.target.value)}
                                error={password.errors.current_password}
                            />
                            <Field
                                label="নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর) *"
                                type="password"
                                required
                                minLength={8}
                                autoComplete="new-password"
                                value={password.data.password}
                                onChange={(e) => password.setData('password', e.target.value)}
                                error={password.errors.password}
                            />
                            <Field
                                label="নতুন পাসওয়ার্ড আবার *"
                                type="password"
                                required
                                minLength={8}
                                autoComplete="new-password"
                                value={password.data.password_confirmation}
                                onChange={(e) => password.setData('password_confirmation', e.target.value)}
                            />
                            <p className="text-xs text-slate-500">পাসওয়ার্ড বদলালে অন্য সব ডিভাইস থেকে লগআউট হয়ে যাবে।</p>
                            <div className="flex justify-end">
                                <button type="submit" disabled={password.processing} className={submitClass}>
                                    পাসওয়ার্ড বদলান
                                </button>
                            </div>
                        </form>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
