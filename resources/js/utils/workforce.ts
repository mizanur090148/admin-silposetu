/** Lists shared with KnitKhata's Employees and Parties screens. */

export const EMPLOYEE_TYPES = [
    { value: 'operator', label: 'Operator' },
    { value: 'helper', label: 'Helper' },
    { value: 'supervisor', label: 'Supervisor' },
    { value: 'master', label: 'Knitting Master' },
    { value: 'qc', label: 'QC Inspector' },
    { value: 'staff', label: 'Office Staff' },
];

export const SHIFTS = [
    { value: 'A', label: 'Shift A' },
    { value: 'B', label: 'Shift B' },
    { value: 'C', label: 'Shift C' },
    { value: 'Day', label: 'Day' },
    { value: 'Night', label: 'Night' },
];

export const EMPLOYEE_STATUSES = [
    { value: 'active', label: 'Active' },
    { value: 'on_leave', label: 'On Leave' },
    { value: 'inactive', label: 'Inactive' },
];

export const PAYMENT_TERMS = [
    { value: 'বিলের ৩০ দিনের মধ্যে', label: 'বিলের ৩০ দিনের মধ্যে' },
    { value: 'বিলের ৪৫ দিনের মধ্যে', label: 'বিলের ৪৫ দিনের মধ্যে' },
    { value: 'বিলের ৬০ দিনের মধ্যে', label: 'বিলের ৬০ দিনের মধ্যে' },
    { value: 'নগদ', label: 'নগদ' },
];

const WORKING_DAYS_PER_MONTH = 26;

/** Keeps a value saved before the current list selectable while editing. */
export function withCurrent(options: { value: string; label: string }[], current: string) {
    return !current || options.some((o) => o.value === current) ? options : [...options, { value: current, label: current }];
}

export function optionLabel(options: { value: string; label: string }[], value: string): string {
    return options.find((o) => o.value === value)?.label ?? value;
}

export function monthlyEstimate(dailyWage: string | number, basicSalary: string | number): number {
    return Number(basicSalary) > 0 ? Number(basicSalary) : Number(dailyWage) * WORKING_DAYS_PER_MONTH;
}
