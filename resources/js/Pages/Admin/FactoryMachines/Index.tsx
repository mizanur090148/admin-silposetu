import React, { useState, FormEvent } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import FormErrors from '@/Components/FormErrors';
import Pagination from '@/Components/Pagination';
import { Cpu, Search, Plus, Pencil, Trash2, Radio, Upload, Download, X, CheckCircle2, AlertCircle, Layers } from 'lucide-react';
import { FactoryMachine, FactoryRef, PageProps, PaginatedData } from '@/types';
import { parseMachineStatus } from '@/utils/labels';
import { MACHINE_STATUSES, autoSpecLabel } from '@/utils/machines';

interface Props {
    machines: PaginatedData<FactoryMachine>;
    stats: {
        total: number;
        idle: number;
        waiting: number;
        running: number;
        down: number;
        broadcast_free: number;
        total_capacity_kg: number;
    };
    factories: FactoryRef[];
    filters: {
        search: string;
        factory_id: string;
        knit_type: string;
        status_type: string;
        broadcast_free: string;
        per_page: number;
    };
}

export default function Index({ machines, stats, factories, filters }: Props) {
    const { flash } = usePage<PageProps>().props;
    const [search, setSearch] = useState(filters.search || '');
    const [editing, setEditing] = useState<FactoryMachine | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [showImport, setShowImport] = useState(false);
    const [showBulk, setShowBulk] = useState(false);

    const form = useForm({
        factory_id: factories[0]?.id ? String(factories[0].id) : '',
        code: '',
        knit_type: 'c' as 'c' | 'f',
        dia: '30',
        gauge: '24',
        spec_label: '',
        brand: 'Pailung',
        status: 'idle',
        current_order_no: '',
        broadcast_free: false,
        free_from: '',
        daily_capacity_kg: '190',
        rate_label: '৳১৩–১৫ / kg',
        supported_fabrics: 'Single Jersey, 1×1 Rib',
        note: '',
    });

    const bulkForm = useForm({
        factory_id: factories[0]?.id ? String(factories[0].id) : '',
        count: '6',
        prefix: '',
        knit_type: 'c' as 'c' | 'f',
        dia: '30',
        gauge: '24',
        brand: '',
        daily_capacity_kg: '190',
        rate_label: '',
        supported_fabrics: '',
        broadcast_free: false,
        free_from: '',
        note: '',
    });

    const importForm = useForm<{ file: File | null }>({ file: null });

    const openBulk = () => {
        bulkForm.reset();
        bulkForm.clearErrors();
        bulkForm.setData('factory_id', filters.factory_id !== 'all' ? filters.factory_id : (factories[0]?.id ? String(factories[0].id) : ''));
        setShowBulk(true);
    };

    const submitBulk = (e: FormEvent) => {
        e.preventDefault();
        bulkForm.post(route('admin.factory-machines.bulk'), {
            preserveScroll: true,
            onSuccess: () => setShowBulk(false),
        });
    };

    const changeBulkKnitType = (knitType: 'c' | 'f') => {
        bulkForm.setData((prev) => ({
            ...prev,
            knit_type: knitType,
            dia: knitType === 'c' ? '30' : '',
            gauge: knitType === 'c' ? '24' : '14',
            daily_capacity_kg: knitType === 'c' ? '190' : '80',
        }));
    };

    const applyFilter = (overrides: Record<string, string | number>) => {
        router.get(
            route('admin.factory-machines.index'),
            { ...filters, search, ...overrides },
            { preserveState: true, replace: true }
        );
    };

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            factory_id: filters.factory_id !== 'all' ? filters.factory_id : (factories[0]?.id ? String(factories[0].id) : ''),
            code: '',
            knit_type: 'c',
            dia: '30',
            gauge: '24',
            spec_label: '',
            brand: 'Pailung',
            status: 'idle',
            current_order_no: '',
            broadcast_free: false,
            free_from: '',
            daily_capacity_kg: '190',
            rate_label: '৳১৩–১৫ / kg',
            supported_fabrics: 'Single Jersey, 1×1 Rib',
            note: '',
        });
        setShowModal(true);
    };

    const openEdit = (m: FactoryMachine) => {
        setEditing(m);
        form.clearErrors();
        const status = m.status.startsWith('run') ? 'run' : m.status === 'maint' ? 'down' : m.status;
        const isAutoLabel = m.spec_label === autoSpecLabel(m.knit_type, m.dia, m.gauge);
        form.setData({
            factory_id: String(m.factory_id),
            code: m.code,
            knit_type: m.knit_type,
            dia: m.dia ? String(m.dia) : '',
            gauge: String(m.gauge),
            spec_label: isAutoLabel ? '' : m.spec_label || '',
            brand: m.brand || '',
            status,
            current_order_no: m.current_order_no || (m.status.startsWith('run:') ? m.status.slice(4) : ''),
            broadcast_free: m.broadcast_free,
            free_from: m.free_from ? m.free_from.slice(0, 10) : '',
            daily_capacity_kg: String(m.daily_capacity_kg),
            rate_label: m.rate_label || '',
            supported_fabrics: (m.supported_fabrics_json || []).join(', '),
            note: m.note || '',
        });
        setShowModal(true);
    };

    const submitForm = (e: FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(route('admin.factory-machines.update', editing.id), {
                preserveScroll: true,
                onSuccess: () => setShowModal(false),
            });
        } else {
            form.post(route('admin.factory-machines.store'), {
                preserveScroll: true,
                onSuccess: () => setShowModal(false),
            });
        }
    };

    const submitImport = (e: FormEvent) => {
        e.preventDefault();
        importForm.post(route('admin.factory-machines.import'), {
            forceFormData: true,
            onSuccess: () => {
                setShowImport(false);
                importForm.reset();
            },
        });
    };

    return (
        <AdminLayout title="Factory Machines">
            <Head title="Factory Machines" />

            <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                        <p className="text-[11px] text-slate-500">Total Machines</p>
                        <p className="text-xl font-bold mt-1">{stats.total}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                        <p className="text-[11px] text-slate-500">Running</p>
                        <p className="text-xl font-bold text-blue-600 mt-1">{stats.running}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                        <p className="text-[11px] text-slate-500">Idle Free</p>
                        <p className="text-xl font-bold text-emerald-600 mt-1">{stats.idle}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                        <p className="text-[11px] text-slate-500">Reserved</p>
                        <p className="text-xl font-bold text-amber-600 mt-1">{stats.waiting}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                        <p className="text-[11px] text-slate-500">Down / Maint.</p>
                        <p className="text-xl font-bold text-rose-600 mt-1">{stats.down}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                        <p className="text-[11px] text-slate-500">Broadcast Free</p>
                        <p className="text-xl font-bold text-amber-600 mt-1">{stats.broadcast_free}</p>
                    </div>
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                        <p className="text-[11px] text-slate-500">Daily Capacity</p>
                        <p className="text-xl font-bold mt-1">{stats.total_capacity_kg.toLocaleString()} kg</p>
                    </div>
                </div>

                {flash?.importReport && (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
                        <div className="flex items-center gap-2 font-bold text-sm">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Machine CSV Import Report
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-center">
                            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                                <p className="text-lg font-bold">{flash.importReport.created}</p>
                                <p>Created / Updated</p>
                            </div>
                            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                                <p className="text-lg font-bold">{flash.importReport.skipped}</p>
                                <p>Skipped</p>
                            </div>
                            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300">
                                <p className="text-lg font-bold">{flash.importReport.failed}</p>
                                <p>Failed</p>
                            </div>
                        </div>
                        {flash.importReport.errors.length > 0 && (
                            <ul className="space-y-1 text-rose-600 dark:text-rose-400">
                                {flash.importReport.errors.map((err, i) => (
                                    <li key={i} className="flex items-start gap-1.5">
                                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                        <span>{err}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}

                {/* Filters */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter({ page: 1 });
                        }}
                        className="flex flex-wrap items-center gap-2 flex-1"
                    >
                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search code, brand, spec, order or factory..."
                                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                            />
                        </div>

                        <select
                            value={filters.factory_id}
                            onChange={(e) => applyFilter({ factory_id: e.target.value, page: 1 })}
                            className="py-2 px-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                        >
                            <option value="all">All Factories</option>
                            {factories.map((f) => (
                                <option key={f.id} value={f.id}>
                                    {f.code} · {f.name}
                                </option>
                            ))}
                        </select>

                        <select
                            value={filters.knit_type}
                            onChange={(e) => applyFilter({ knit_type: e.target.value, page: 1 })}
                            className="py-2 px-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                        >
                            <option value="all">All Knit Types</option>
                            <option value="c">Circular (c)</option>
                            <option value="f">Flat (f)</option>
                        </select>

                        <select
                            value={filters.status_type}
                            onChange={(e) => applyFilter({ status_type: e.target.value, page: 1 })}
                            className="py-2 px-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                        >
                            <option value="all">All Statuses</option>
                            <option value="idle">Idle</option>
                            <option value="wait">Reserved</option>
                            <option value="run">Running</option>
                            <option value="down">Down / Maint.</option>
                        </select>

                        <select
                            value={filters.broadcast_free}
                            onChange={(e) => applyFilter({ broadcast_free: e.target.value, page: 1 })}
                            className="py-2 px-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                        >
                            <option value="all">Broadcast: Any</option>
                            <option value="1">Free Broadcast On</option>
                            <option value="0">Broadcast Off</option>
                        </select>

                        <button type="submit" className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-900 dark:bg-slate-700 text-white">
                            Apply
                        </button>
                    </form>

                    <div className="flex items-center gap-2 shrink-0">
                        <a
                            href={route('admin.factory-machines.template')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700"
                        >
                            <Download className="w-3.5 h-3.5" /> CSV
                        </a>
                        <button
                            type="button"
                            onClick={() => setShowImport(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700"
                        >
                            <Upload className="w-3.5 h-3.5" /> Import
                        </button>
                        <button
                            type="button"
                            onClick={openBulk}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700"
                        >
                            <Layers className="w-3.5 h-3.5" /> Bulk Add
                        </button>
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-500"
                        >
                            <Plus className="w-3.5 h-3.5" /> Add Machine
                        </button>
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500 bg-slate-50/70 dark:bg-slate-800/40">
                                    <th className="py-3 px-4">Factory & Code</th>
                                    <th className="py-3 px-4">Type & Spec</th>
                                    <th className="py-3 px-4">Status / Order</th>
                                    <th className="py-3 px-4">Capacity & Rate</th>
                                    <th className="py-3 px-4">Supported Fabrics</th>
                                    <th className="py-3 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {machines.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-slate-500">
                                            <Cpu className="w-8 h-8 mx-auto mb-2 opacity-40" />
                                            No factory machines found.
                                        </td>
                                    </tr>
                                ) : (
                                    machines.data.map((m) => {
                                        const st = parseMachineStatus(m.status);
                                        return (
                                            <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-2">
                                                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono font-bold">
                                                            {m.code}
                                                        </span>
                                                        {m.factory && (
                                                            <Link
                                                                href={route('admin.factories.show', m.factory.id)}
                                                                className="font-semibold hover:text-blue-600"
                                                            >
                                                                {m.factory.name}
                                                            </Link>
                                                        )}
                                                    </div>
                                                    {m.brand && <p className="text-[11px] text-slate-500 mt-0.5">Brand: {m.brand}</p>}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <p className="font-medium">{m.spec_label || `${m.dia || '—'}" × ${m.gauge}G`}</p>
                                                    <p className="text-[11px] text-slate-500">{m.knit_type === 'f' ? 'Flat (f)' : 'Circular (c)'}</p>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${st.badgeClass}`}>
                                                        {st.label}
                                                    </span>
                                                    {m.current_order_no && <p className="text-[11px] text-slate-500 mt-0.5">{m.current_order_no}</p>}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <p className="font-semibold">{m.daily_capacity_kg} kg/day</p>
                                                    <p className="text-[11px] text-slate-500">{m.rate_label || '—'}</p>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="flex flex-wrap gap-1 max-w-xs">
                                                        {(m.supported_fabrics_json || []).map((fab, i) => (
                                                            <span key={i} className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px]">
                                                                {fab}
                                                            </span>
                                                        ))}
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => router.post(route('admin.factory-machines.toggleBroadcast', m.id), {}, { preserveScroll: true })}
                                                        className={`mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                                            m.broadcast_free
                                                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                                                        }`}
                                                    >
                                                        <Radio className="w-3 h-3" /> {m.broadcast_free ? 'Broadcast Free' : 'Broadcast Off'}
                                                    </button>
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    <div className="inline-flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEdit(m)}
                                                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                                                        >
                                                            <Pencil className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (confirm(`Delete machine ${m.code}?`)) {
                                                                    router.delete(route('admin.factory-machines.destroy', m.id), { preserveScroll: true });
                                                                }
                                                            }}
                                                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination
                        links={machines.links}
                        from={machines.from}
                        to={machines.to}
                        total={machines.total}
                        perPage={filters.per_page}
                        onPerPageChange={(n) => applyFilter({ per_page: n, page: 1 })}
                        itemName="machines"
                    />
                </div>
            </div>

            {/* Create/Edit Machine Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
                    <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-base font-bold">{editing ? `Edit Machine ${editing.code}` : 'Add Factory Machine'}</h3>
                            <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-700">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={submitForm} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="sm:col-span-2">
                                <label className="block font-semibold mb-1">Factory *</label>
                                <select
                                    value={form.data.factory_id}
                                    onChange={(e) => form.setData('factory_id', e.target.value)}
                                    required
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                >
                                    {factories.map((f) => (
                                        <option key={f.id} value={f.id}>
                                            {f.code} · {f.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Machine Code</label>
                                <input
                                    type="text"
                                    value={form.data.code}
                                    onChange={(e) => form.setData('code', e.target.value.toUpperCase())}
                                    placeholder={form.data.knit_type === 'f' ? 'Auto (F-01…)' : 'Auto (M-01…)'}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Knit Type *</label>
                                <select
                                    value={form.data.knit_type}
                                    onChange={(e) => form.setData('knit_type', e.target.value as 'c' | 'f')}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                >
                                    <option value="c">Circular (c)</option>
                                    <option value="f">Flat (f)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Dia</label>
                                <input
                                    type="number"
                                    value={form.data.dia}
                                    onChange={(e) => form.setData('dia', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Gauge *</label>
                                <input
                                    type="number"
                                    value={form.data.gauge}
                                    onChange={(e) => form.setData('gauge', e.target.value)}
                                    required
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Spec Label</label>
                                <input
                                    type="text"
                                    value={form.data.spec_label}
                                    onChange={(e) => form.setData('spec_label', e.target.value)}
                                    placeholder='Auto e.g. 30" × 24G'
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Brand</label>
                                <input
                                    type="text"
                                    value={form.data.brand}
                                    onChange={(e) => form.setData('brand', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Status *</label>
                                <select
                                    value={form.data.status}
                                    onChange={(e) =>
                                        form.setData((prev) => ({
                                            ...prev,
                                            status: e.target.value,
                                            broadcast_free: e.target.value === 'free' ? true : prev.broadcast_free,
                                        }))
                                    }
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                >
                                    {MACHINE_STATUSES.map((o) => (
                                        <option key={o.value} value={o.value}>{o.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Current Order No</label>
                                <input
                                    type="text"
                                    value={form.data.current_order_no}
                                    onChange={(e) => form.setData('current_order_no', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Daily Capacity (kg) *</label>
                                <input
                                    type="number"
                                    value={form.data.daily_capacity_kg}
                                    onChange={(e) => form.setData('daily_capacity_kg', e.target.value)}
                                    required
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Rate Label</label>
                                <input
                                    type="text"
                                    value={form.data.rate_label}
                                    onChange={(e) => form.setData('rate_label', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Free From Date</label>
                                <input
                                    type="date"
                                    value={form.data.free_from}
                                    onChange={(e) => form.setData('free_from', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div className="flex items-center pt-5">
                                <label className="flex items-center gap-2 font-semibold">
                                    <input
                                        type="checkbox"
                                        checked={form.data.broadcast_free}
                                        onChange={(e) => form.setData('broadcast_free', e.target.checked)}
                                    />
                                    Broadcast Free
                                </label>
                            </div>
                            <div className="sm:col-span-2">
                                <label className="block font-semibold mb-1">Supported Fabrics (comma separated)</label>
                                <input
                                    type="text"
                                    value={form.data.supported_fabrics}
                                    onChange={(e) => form.setData('supported_fabrics', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="block font-semibold mb-1">Note</label>
                                <input
                                    type="text"
                                    value={form.data.note}
                                    onChange={(e) => form.setData('note', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <FormErrors errors={form.errors} className="sm:col-span-2" />
                            <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-500 disabled:opacity-50"
                                >
                                    {editing ? 'Update Machine' : 'Create Machine'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Bulk Add Modal */}
            {showBulk && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
                    <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-base font-bold">Bulk Add Identical Machines</h3>
                            <button type="button" onClick={() => setShowBulk(false)} className="text-slate-400 hover:text-slate-700">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={submitBulk} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                                <label className="block font-semibold mb-1">Factory *</label>
                                <select
                                    value={bulkForm.data.factory_id}
                                    onChange={(e) => bulkForm.setData('factory_id', e.target.value)}
                                    required
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                >
                                    {factories.map((f) => (
                                        <option key={f.id} value={f.id}>
                                            {f.code} · {f.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Knit Type *</label>
                                <select
                                    value={bulkForm.data.knit_type}
                                    onChange={(e) => changeBulkKnitType(e.target.value as 'c' | 'f')}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                >
                                    <option value="c">Circular (c)</option>
                                    <option value="f">Flat (f)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">How Many *</label>
                                <input
                                    type="number" min={1} max={50} required
                                    value={bulkForm.data.count}
                                    onChange={(e) => bulkForm.setData('count', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Code Prefix</label>
                                <input
                                    type="text" maxLength={6} placeholder={bulkForm.data.knit_type === 'f' ? 'F' : 'M'}
                                    value={bulkForm.data.prefix}
                                    onChange={(e) => bulkForm.setData('prefix', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Dia</label>
                                <input
                                    type="number" min={4} max={120}
                                    value={bulkForm.data.dia}
                                    onChange={(e) => bulkForm.setData('dia', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Gauge</label>
                                <input
                                    type="number" min={3} max={60}
                                    value={bulkForm.data.gauge}
                                    onChange={(e) => bulkForm.setData('gauge', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Brand</label>
                                <input
                                    type="text"
                                    value={bulkForm.data.brand}
                                    onChange={(e) => bulkForm.setData('brand', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Daily Capacity (kg)</label>
                                <input
                                    type="number" min={5} max={2000}
                                    value={bulkForm.data.daily_capacity_kg}
                                    onChange={(e) => bulkForm.setData('daily_capacity_kg', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Rate Label</label>
                                <input
                                    type="text"
                                    value={bulkForm.data.rate_label}
                                    onChange={(e) => bulkForm.setData('rate_label', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block font-semibold mb-1">Supported Fabrics (comma separated)</label>
                                <input
                                    type="text"
                                    value={bulkForm.data.supported_fabrics}
                                    onChange={(e) => bulkForm.setData('supported_fabrics', e.target.value)}
                                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="flex items-center gap-2 font-semibold">
                                    <input
                                        type="checkbox"
                                        checked={bulkForm.data.broadcast_free}
                                        onChange={(e) => bulkForm.setData('broadcast_free', e.target.checked)}
                                    />
                                    Broadcast as free from today
                                </label>
                            </div>
                            <FormErrors errors={bulkForm.errors} className="sm:col-span-2" />
                            <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                                <button type="button" onClick={() => setShowBulk(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                                    Cancel
                                </button>
                                <button type="submit" disabled={bulkForm.processing} className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold disabled:opacity-50">
                                    Create Machines
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Import Modal */}
            {showImport && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
                    <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 text-xs">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-bold">Import Factory Machines CSV</h3>
                            <button onClick={() => setShowImport(false)} className="text-slate-400 hover:text-slate-700">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <p className="text-slate-500">
                            Headers: <code className="font-mono">factory_code,code,knit_type,dia,gauge,spec_label,brand,status,daily_capacity_kg,rate_label,supported_fabrics,broadcast_free</code>
                        </p>
                        <form onSubmit={submitImport} className="space-y-4">
                            <input
                                type="file"
                                accept=".csv,.txt"
                                onChange={(e) => importForm.setData('file', e.target.files?.[0] ?? null)}
                                required
                                className="block w-full"
                            />
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setShowImport(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={importForm.processing || !importForm.data.file}
                                    className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold"
                                >
                                    Upload & Import
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
