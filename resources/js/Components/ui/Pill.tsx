import React, { PropsWithChildren } from 'react';

export type PillTone = 'ok' | 'warn' | 'bad' | 'acc' | 'idle' | 'yarn';

const TONES: Record<PillTone, string> = {
    ok: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    warn: 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
    bad: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    acc: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
    idle: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
    yarn: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
};

export default function Pill({ tone = 'idle', children }: PropsWithChildren<{ tone?: PillTone }>) {
    return (
        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-medium ${TONES[tone]}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {children}
        </span>
    );
}
