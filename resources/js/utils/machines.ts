export const MACHINE_STATUSES = [
    { value: 'idle', label: 'Idle' },
    { value: 'wait', label: 'Reserved (waiting)' },
    { value: 'run', label: 'Running' },
    { value: 'down', label: 'Down / Maintenance' },
    { value: 'free', label: 'Free (broadcast to marketplace)' },
];

/** Same label the server generates when the spec field is left blank. */
export function autoSpecLabel(knitType: string, dia: number | string | null, gauge: number | string): string {
    if (knitType === 'f') {
        return dia ? `${dia}" ফ্ল্যাট · ${gauge}G` : `ফ্ল্যাট · ${gauge}G`;
    }

    return dia ? `${dia}" × ${gauge}G` : `${gauge}G`;
}
