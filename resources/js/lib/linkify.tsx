import React from 'react';

const DEFAULT_LINK = 'font-semibold text-[#0f5132] underline decoration-emerald-300 underline-offset-2 hover:text-emerald-700 break-all';

/** Render web addresses and email addresses inside plain content text as links. */
export function linkify(text: string, className = DEFAULT_LINK): React.ReactNode[] {
    return text.split(/(https?:\/\/[^\s]+[^\s.,;:)]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g).map((part, i) => {
        if (i % 2 === 0) return part;
        const isEmail = !part.startsWith('http');
        return (
            <a
                key={i}
                href={isEmail ? `mailto:${part}` : part}
                {...(isEmail ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                className={className}
            >
                {part}
            </a>
        );
    });
}
