import React, { ReactNode } from 'react';
import { Link } from '@inertiajs/react';

type Tone = 'default' | 'good' | 'alert';

interface KpiProps {
    label: string;
    value: ReactNode;
    hint?: ReactNode;
    tone?: Tone;
    href?: string;
}

const TONES: Record<Tone, string> = {
    default: 'border-slate-200 dark:border-slate-800',
    good: 'border-emerald-300 dark:border-emerald-800',
    alert: 'border-rose-300 dark:border-rose-800',
};

export default function Kpi({ label, value, hint, tone = 'default', href }: KpiProps) {
    const body = (
        <>
            <span className="text-[13px] text-slate-500">{label}</span>
            <b className="mt-0.5 block font-mono text-[1.45rem] font-medium tabular-nums">{value}</b>
            {hint && <i className="text-[13px] not-italic text-slate-500">{hint}</i>}
        </>
    );
    const classes = `block rounded-[10px] border bg-white px-3.5 py-3 dark:bg-slate-900 ${TONES[tone]}`;

    return href ? (
        <Link href={href} className={`${classes} transition-colors hover:border-blue-600`}>
            {body}
        </Link>
    ) : (
        <div className={classes}>{body}</div>
    );
}
