import type { PillTone } from '@/Components/ui/Pill';

export const PRIORITY: Record<string, { tone: PillTone; label: string }> = {
    high: { tone: 'bad', label: 'জরুরি' },
    normal: { tone: 'acc', label: 'সাধারণ' },
    low: { tone: 'idle', label: 'কম' },
};

export const STATUS: Record<string, { tone: PillTone; label: string }> = {
    open: { tone: 'warn', label: 'খোলা' },
    pending: { tone: 'acc', label: 'উত্তরের অপেক্ষায়' },
    closed: { tone: 'ok', label: 'বন্ধ' },
};
