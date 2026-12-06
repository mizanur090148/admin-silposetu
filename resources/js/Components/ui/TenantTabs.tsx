import React from 'react';
import { Link } from '@inertiajs/react';

export interface TenantCounts {
    factories: number;
    vendors: number;
    suppliers: number;
}

interface TenantTabsProps {
    active: keyof TenantCounts;
    counts: TenantCounts;
}

export default function TenantTabs({ active, counts }: TenantTabsProps) {
    const tabs: { key: keyof TenantCounts; label: string; href: string }[] = [
        { key: 'factories', label: 'ফ্যাক্টরি', href: route('admin.factories.index') },
        { key: 'vendors', label: 'ভেন্ডর', href: route('admin.vendors.index') },
        { key: 'suppliers', label: 'সাপ্লায়ার', href: route('admin.suppliers.index') },
    ];

    return (
        <div role="tablist" className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800">
            {tabs.map((tab) => (
                <Link
                    key={tab.key}
                    href={tab.href}
                    role="tab"
                    aria-selected={tab.key === active}
                    className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm transition-colors ${
                        tab.key === active ? 'bg-brand font-semibold text-white shadow-accent' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                    {tab.label} ({counts[tab.key]})
                </Link>
            ))}
        </div>
    );
}
