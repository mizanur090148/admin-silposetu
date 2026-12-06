import React, { PropsWithChildren, ReactNode } from 'react';

interface CardProps extends PropsWithChildren {
    title?: ReactNode;
    action?: ReactNode;
    className?: string;
    flush?: boolean;
}

export default function Card({ title, action, className = '', flush = false, children }: CardProps) {
    return (
        <section className={`min-w-0 rounded-[10px] border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${className}`}>
            {(title || action) && (
                <header className={`flex items-center justify-between gap-3 ${flush ? 'border-b border-slate-200 px-4 py-3 dark:border-slate-800' : 'px-4 pt-4'}`}>
                    {title && <h3 className="font-display text-lg font-normal">{title}</h3>}
                    {action && <div className="text-xs">{action}</div>}
                </header>
            )}
            <div className={flush ? '' : 'p-4 pt-3'}>{children}</div>
        </section>
    );
}
