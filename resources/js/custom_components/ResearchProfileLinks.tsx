import React from 'react';

/** The member fields this component reads (a faculty profile row). */
export interface ResearchProfileFields {
    name?: string;
    google_scholar_url?: string | null;
    researchgate_url?: string | null;
}

/** Google Scholar logo mark (mortarboard over a circle). */
export function GoogleScholarIcon({ className = 'w-4 h-4' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M5.242 13.769L0 9.5 12 0l12 9.5-5.242 4.269C17.548 11.249 14.978 9.5 12 9.5c-2.977 0-5.548 1.748-6.758 4.269zM12 10a7 7 0 1 0 0 14 7 7 0 0 0 0-14z" />
        </svg>
    );
}

/** ResearchGate "R^G" mark. */
export function ResearchGateIcon({ className = 'w-4 h-4' }: { className?: string }) {
    return (
        <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
            <text x="1" y="21" fontFamily="Arial, Helvetica, sans-serif" fontSize="19" fontWeight="700" fill="currentColor">R</text>
            <text x="14" y="11" fontFamily="Arial, Helvetica, sans-serif" fontSize="11" fontWeight="700" fill="currentColor">G</text>
        </svg>
    );
}

/** Only follow http(s) links, so a bad value can never become a javascript: URL. */
function safeUrl(url?: string | null): string | null {
    const v = (url || '').trim();

    return /^https?:\/\//i.test(v) ? v : null;
}

/**
 * Google Scholar / ResearchGate icon links for a faculty member. Renders
 * nothing when neither is set. Clicks don't bubble, so the icons work inside
 * cards that open the profile on click.
 *
 * - `icons`: plain icons, left-aligned with the card's phone/email icons
 * - `labeled`: icon + site name (profile modal)
 */
export default function ResearchProfileLinks({
    member,
    variant = 'icons',
    className = '',
}: {
    member: ResearchProfileFields;
    variant?: 'icons' | 'labeled';
    className?: string;
}) {
    const links = [
        { url: safeUrl(member.google_scholar_url), label: 'Google Scholar', Icon: GoogleScholarIcon, color: 'text-[#4285F4]', ring: 'hover:border-[#4285F4]/50 hover:bg-[#4285F4]/5' },
        { url: safeUrl(member.researchgate_url), label: 'ResearchGate', Icon: ResearchGateIcon, color: 'text-[#00CCBB]', ring: 'hover:border-[#00CCBB]/50 hover:bg-[#00CCBB]/5' },
    ].filter((l) => l.url);

    if (links.length === 0) return null;

    const stop = (e: React.SyntheticEvent) => e.stopPropagation();
    const who = member.name ? `${member.name} on ` : '';

    if (variant === 'labeled') {
        return (
            <div className={`flex flex-wrap gap-2 ${className}`}>
                {links.map(({ url, label, Icon, color, ring }) => (
                    <a
                        key={label}
                        href={url!}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={stop}
                        title={`${who}${label}`}
                        className={`inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition-colors ${ring}`}
                    >
                        <Icon className={`w-4 h-4 ${color}`} />
                        <span>{label}</span>
                    </a>
                ))}
            </div>
        );
    }

    return (
        <div className={`flex items-center justify-start gap-3 ${className}`}>
            {links.map(({ url, label, Icon, color }) => (
                <a
                    key={label}
                    href={url!}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={stop}
                    onKeyDown={stop}
                    title={`${who}${label}`}
                    aria-label={`${who}${label} (opens in a new tab)`}
                    className="inline-flex items-center rounded-sm opacity-90 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
                >
                    <Icon className={`w-[18px] h-[18px] ${color}`} />
                </a>
            ))}
        </div>
    );
}
