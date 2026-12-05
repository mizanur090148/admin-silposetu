import React from 'react';

export default function FormErrors({ errors, className = '' }: { errors: Partial<Record<string, string>>; className?: string }) {
    const messages = Object.values(errors).filter(Boolean);

    if (messages.length === 0) {
        return null;
    }

    return (
        <ul className={`rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-300 px-3 py-2 space-y-0.5 text-xs ${className}`}>
            {messages.map((message) => (
                <li key={message}>{message}</li>
            ))}
        </ul>
    );
}
