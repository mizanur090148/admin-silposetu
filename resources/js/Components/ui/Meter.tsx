import React from 'react';

export default function Meter({ value, max }: { value: number; max: number }) {
    const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
    const tone = percent > 85 ? 'bg-rose-600' : percent > 70 ? 'bg-orange-600' : 'bg-blue-600 dark:bg-blue-400';

    return (
        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <i className={`block h-full ${tone}`} style={{ width: `${percent}%` }} />
        </div>
    );
}
