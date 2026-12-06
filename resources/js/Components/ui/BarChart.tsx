import React from 'react';

interface BarChartProps {
    data: { label: string; value: number }[];
    format?: (value: number) => string;
    label: string;
}

const WIDTH = 520;
const HEIGHT = 190;
const LEFT = 34;

export default function BarChart({ data, format = (v) => String(v), label }: BarChartProps) {
    const max = Math.max(1, ...data.map((d) => d.value)) * 1.15;
    const slot = (WIDTH - LEFT - 10) / Math.max(1, data.length);
    const y = (v: number) => HEIGHT - 24 - (v / max) * (HEIGHT - 44);
    const ticks = [0, max / 2, max].map((v) => Math.round(v));

    return (
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label} className="block h-auto w-full">
            {ticks.map((t) => (
                <g key={t}>
                    <line x1={LEFT} x2={WIDTH - 6} y1={y(t)} y2={y(t)} className="stroke-slate-200 dark:stroke-slate-800" />
                    <text x={LEFT - 6} y={y(t) + 4} textAnchor="end" className="fill-slate-500 font-mono text-[11px]">
                        {format(t)}
                    </text>
                </g>
            ))}
            {data.map((d, i) => {
                const x = LEFT + 8 + i * slot;
                const last = i === data.length - 1;
                return (
                    <g key={d.label}>
                        <rect
                            x={x}
                            y={y(d.value)}
                            width={slot - 16}
                            height={Math.max(1, HEIGHT - 24 - y(d.value))}
                            rx={4}
                            className={last ? 'fill-amber-600' : 'fill-blue-600 dark:fill-blue-400'}
                        />
                        <text x={x + (slot - 16) / 2} y={HEIGHT - 8} textAnchor="middle" className="fill-slate-500 font-mono text-[11px]">
                            {d.label}
                        </text>
                        <text x={x + (slot - 16) / 2} y={y(d.value) - 5} textAnchor="middle" className="fill-slate-500 font-mono text-[11px]">
                            {format(d.value)}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}
