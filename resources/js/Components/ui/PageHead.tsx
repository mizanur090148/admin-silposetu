import React, { ReactNode } from 'react';

interface PageHeadProps {
    title: string;
    subtitle?: ReactNode;
    actions?: ReactNode;
}

export default function PageHead({ title, subtitle, actions }: PageHeadProps) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <div>
                <h2 className="text-[1.55rem] leading-tight">{title}</h2>
                {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}
