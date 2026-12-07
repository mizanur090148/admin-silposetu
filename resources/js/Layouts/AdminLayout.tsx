import React, { useState, useEffect, PropsWithChildren } from 'react';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { Link, usePage, router } from '@inertiajs/react';
import {
    LayoutDashboard,
    Building2,
    Cpu,
    Users,
    Briefcase,
    LogOut,
    Menu as MenuIcon,
    X,
    CheckCircle2,
    AlertCircle,
    Sun,
    Moon,
    Radio,
    FileSpreadsheet,
    Handshake,
    Megaphone,
    UserSearch,
    MessageSquareText,
    Receipt,
    ClipboardList,
    ClipboardCheck,
    UserCheck,
    BadgeCheck,
    BarChart3,
    Bell,
    CreditCard,
    Gift,
    Layers,
    LifeBuoy,
    ListChecks,
    Settings2,
    ShieldCheck,
    UsersRound,
    UserRound,
    type LucideIcon,
} from 'lucide-react';
import { PageProps } from '@/types';

interface AdminLayoutProps extends PropsWithChildren {
    title?: string;
}

interface NavItem {
    module: string;
    label: string;
    href: string;
    active: boolean;
    icon: LucideIcon;
    badge?: number;
}

interface NavGroup {
    title: string;
    items: NavItem[];
}

export default function AdminLayout({ children, title }: AdminLayoutProps) {
    const { auth, badges, flash, permissions } = usePage<PageProps>().props;
    const currentUrl = usePage().url;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        setIsDark(document.documentElement.classList.contains('dark'));
    }, []);

    const toggleTheme = () => {
        const nextDark = !isDark;
        setIsDark(nextDark);
        if (nextDark) {
            document.documentElement.classList.add('dark');
            localStorage.theme = 'dark';
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.theme = 'light';
        }
    };

    useEffect(() => {
        if (flash?.success) {
            setToast({ type: 'success', message: flash.success });
            const timer = setTimeout(() => setToast(null), 5000);
            return () => clearTimeout(timer);
        }
        if (flash?.error) {
            setToast({ type: 'error', message: flash.error });
            const timer = setTimeout(() => setToast(null), 5000);
            return () => clearTimeout(timer);
        }
    }, [flash]);

    const navGroups: NavGroup[] = [
        {
            title: 'প্রতিদিনের কাজ',
            items: [
                { module: 'dash', label: 'ড্যাশবোর্ড', href: route('admin.dashboard'), active: currentUrl === '/' || currentUrl.startsWith('/dashboard'), icon: LayoutDashboard },
                { module: 'tenants', label: 'ফ্যাক্টরি, ভেন্ডর, সাপ্লায়ার', href: route('admin.factories.index'), active: currentUrl.startsWith('/factories') || currentUrl.startsWith('/vendors') || currentUrl.startsWith('/suppliers'), icon: Building2 },
                { module: 'billing', label: 'সাবস্ক্রিপশন ও পেমেন্ট', href: route('admin.subscriptions.index'), active: currentUrl.startsWith('/subscriptions'), icon: CreditCard },
                { module: 'support', label: 'সাপোর্ট টিকিট', href: route('admin.support.index'), active: currentUrl.startsWith('/support'), icon: LifeBuoy },
                { module: 'mod', label: 'অনুমোদন ও অভিযোগ', href: route('admin.approvals.index'), active: currentUrl.startsWith('/approvals'), icon: BadgeCheck, badge: badges?.pendingAds || 0 },
            ],
        },
        {
            title: 'ব্যবসা',
            items: [
                { module: 'plans', label: 'প্যাকেজ ও দাম', href: route('admin.plans.index'), active: currentUrl.startsWith('/plans'), icon: Layers },
                { module: 'partners', label: 'পার্টনার ও কমিশন', href: route('admin.partners.index'), active: currentUrl.startsWith('/partners'), icon: Handshake },
                { module: 'gifts', label: 'ওয়েবসাইট ও ইমেইল উপহার', href: route('admin.gifts.index'), active: currentUrl.startsWith('/gifts'), icon: Gift },
                { module: 'comms', label: 'ঘোষণা ও SMS', href: route('admin.announcements.index'), active: currentUrl.startsWith('/announcements'), icon: Bell },
                { module: 'reports', label: 'রিপোর্ট', href: route('admin.reports.index'), active: currentUrl.startsWith('/reports'), icon: BarChart3 },
            ],
        },
        {
            title: 'কনফিগারেশন',
            items: [
                { module: 'master', label: 'মাস্টার ডেটা', href: route('admin.master-data.index'), active: currentUrl.startsWith('/master-data'), icon: ListChecks },
                { module: 'team', label: 'অ্যাডমিন টিম ও অনুমতি', href: route('admin.team.index'), active: currentUrl.startsWith('/team'), icon: UsersRound },
                { module: 'security', label: 'নিরাপত্তা ও অডিট লগ', href: route('admin.security.index'), active: currentUrl.startsWith('/security'), icon: ShieldCheck },
                { module: 'system', label: 'সিস্টেম ও ব্যাকআপ', href: route('admin.system.index'), active: currentUrl.startsWith('/system'), icon: Settings2 },
            ],
        },
        {
            title: 'ফ্যাক্টরির ডেটা',
            items: [
                { module: 'erp', label: 'সাবকন্ট্রাক্ট অর্ডার', href: route('admin.orders.index'), active: currentUrl.startsWith('/orders'), icon: ClipboardList },
                { module: 'erp', label: 'ফ্লোর প্রোডাকশন ও QC', href: route('admin.floor-erp.index'), active: currentUrl.startsWith('/floor-erp'), icon: ClipboardCheck, badge: badges?.pendingQc || 0 },
                { module: 'erp', label: 'বিলিং, খরচ ও স্টোর', href: route('admin.bills.index'), active: currentUrl.startsWith('/billing'), icon: Receipt },
                { module: 'erp', label: 'স্টাফ ও হাজিরা', href: route('admin.workforce.index'), active: currentUrl.startsWith('/workforce'), icon: UserCheck },
                { module: 'erp', label: 'অর্ডার থ্রেড', href: route('admin.threads.index'), active: currentUrl.startsWith('/threads'), icon: MessageSquareText, badge: badges?.unreadThreads || 0 },
                { module: 'erp', label: 'ফ্যাক্টরির মেশিন', href: route('admin.factory-machines.index'), active: currentUrl.startsWith('/factory-machines'), icon: Cpu },
            ],
        },
        {
            title: 'অ্যাকাউন্ট ও মার্কেটপ্লেস',
            items: [
                { module: 'tenants', label: 'ইউজার ও অ্যাকাউন্ট', href: route('admin.users.index'), active: currentUrl.startsWith('/users'), icon: Users },
                { module: 'market', label: 'বিজ্ঞাপন', href: route('admin.advertisements.index'), active: currentUrl.startsWith('/advertisements'), icon: Megaphone },
                { module: 'market', label: 'চাকরির বোর্ড', href: route('admin.jobs.index'), active: currentUrl.startsWith('/jobs'), icon: UserSearch },
                { module: 'market', label: 'সাব-কন্ট্রাক্ট পোস্ট', href: route('admin.posts.index'), active: currentUrl.startsWith('/posts'), icon: Briefcase },
                { module: 'market', label: 'খালি মেশিনের অনুরোধ', href: route('admin.free-machine-requests.index'), active: currentUrl.startsWith('/free-machine-requests'), icon: Radio, badge: badges?.newMachineRequests || 0 },
                { module: 'market', label: 'সাপ্লায়ার RFQ', href: route('admin.supplier-rfqs.index'), active: currentUrl.startsWith('/supplier-rfqs'), icon: FileSpreadsheet, badge: badges?.newRfqs || 0 },
            ],
        },
    ]
        .map((group) => ({ ...group, items: group.items.filter((item) => !permissions || permissions[item.module] !== 'none') }))
        .filter((group) => group.items.length > 0);

    // "System Administrator" -> "SA"
    const initials =
        (auth.user?.name ?? '')
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((word) => Array.from(word)[0] ?? '')
            .join('')
            .toUpperCase() || 'A';

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
            <header className="sticky top-0 z-30 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
                <button
                    onClick={() => setSidebarOpen(true)}
                    aria-label="মেনু খুলুন"
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white lg:hidden"
                >
                    <MenuIcon className="h-5 w-5" />
                </button>

                <Link href={route('admin.dashboard')} className="flex items-center gap-2.5">
                    <span className="grid h-[34px] w-[34px] place-items-center rounded-[9px] bg-brand">
                        <Cpu className="h-[18px] w-[18px] text-white" />
                    </span>
                    <span className="leading-tight">
                        <b className="block font-display text-xl font-normal">নিটখাতা</b>
                        <small className="block text-xs text-slate-500">কন্ট্রোল প্যানেল</small>
                    </span>
                </Link>

                {title && (
                    <h1 className="hidden border-l border-slate-200 pl-4 text-base font-normal text-slate-500 dark:border-slate-700 md:block">{title}</h1>
                )}

                <div className="ml-auto flex items-center gap-2">
                    <button
                        onClick={toggleTheme}
                        aria-label="থিম বদলান"
                        className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    </button>
                    <Menu>
                        <MenuButton
                            aria-label={`অ্যাকাউন্ট মেনু — ${auth.user?.name ?? ''}`}
                            title={auth.user?.name}
                            className="grid h-9 w-9 place-items-center rounded-full bg-brand text-xs font-bold tracking-wide text-white transition-shadow hover:shadow-accent"
                        >
                            {initials}
                        </MenuButton>
                        <MenuItems
                            anchor="bottom end"
                            className="z-50 w-60 rounded-xl border border-slate-200 bg-white p-1.5 text-sm text-slate-900 shadow-card [--anchor-gap:8px] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                            <div className="border-b border-slate-200 px-2.5 pb-2.5 pt-1.5 dark:border-slate-700">
                                <p className="truncate font-semibold">{auth.user?.name}</p>
                                <p className="truncate text-xs text-slate-500">{auth.user?.email || auth.user?.phone}</p>
                            </div>
                            <MenuItem>
                                <Link href={route('admin.profile.edit')} className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 data-[focus]:bg-slate-100 dark:data-[focus]:bg-slate-800">
                                    <UserRound className="h-4 w-4 text-slate-500" /> প্রোফাইল
                                </Link>
                            </MenuItem>
                            <MenuItem>
                                <button
                                    type="button"
                                    onClick={() => router.post(route('admin.logout'))}
                                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-rose-600 data-[focus]:bg-rose-50 dark:data-[focus]:bg-rose-950/40"
                                >
                                    <LogOut className="h-4 w-4" /> লগআউট
                                </button>
                            </MenuItem>
                        </MenuItems>
                    </Menu>
                </div>
            </header>

            {sidebarOpen && <div className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />}

            <div className="lg:grid lg:grid-cols-[230px_minmax(0,1fr)]">
                <nav
                    className={`fixed inset-y-0 left-0 z-50 w-64 transform overflow-y-auto border-r border-slate-200 bg-white px-2.5 pb-6 pt-2 transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-[53px] lg:z-20 lg:h-[calc(100vh-53px)] lg:w-auto lg:translate-x-0 ${
                        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
                >
                    <div className="flex items-center justify-between px-2 py-2 lg:hidden">
                        <span className="font-display text-lg">নিটখাতা</span>
                        <button onClick={() => setSidebarOpen(false)} aria-label="মেনু বন্ধ করুন" className="p-1 text-slate-500">
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {navGroups.map((group) => (
                        <div key={group.title}>
                            <div className="nav-group">{group.title}</div>
                            <div className="space-y-0.5">
                                {group.items.map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={() => setSidebarOpen(false)}
                                            className={`nav-item ${item.active ? 'nav-item-active' : ''}`}
                                        >
                                            <span className="flex items-center gap-2.5 truncate">
                                                <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.7} />
                                                <span className="truncate">{item.label}</span>
                                            </span>
                                            {item.badge !== undefined && item.badge > 0 && (
                                                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950">{item.badge}</span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                <div className="min-w-0">
                    {toast && (
                        <div className="fixed bottom-4 right-4 z-50 max-w-md">
                            <div
                                role="status"
                                className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-card ${
                                    toast.type === 'success'
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-200'
                                        : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/90 dark:text-rose-200'
                                }`}
                            >
                                {toast.type === 'success' ? (
                                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                                ) : (
                                    <AlertCircle className="h-5 w-5 shrink-0 text-rose-500" />
                                )}
                                <span className="flex-1">{toast.message}</span>
                                <button onClick={() => setToast(null)} aria-label="বন্ধ করুন" className="text-current opacity-70 hover:opacity-100">
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    )}

                    <main className="overflow-x-hidden px-4 pb-14 pt-5 sm:px-6">{children}</main>
                </div>
            </div>
        </div>
    );
}
