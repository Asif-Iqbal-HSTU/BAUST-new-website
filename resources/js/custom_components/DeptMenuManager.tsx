import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Loader2 } from 'lucide-react';
import { type MenuTab, menuKey, isHomeTab, setMenuHidden } from '@/lib/deptMenu';

/**
 * Show/hide switches for every item of a department's sub-navigation menu.
 * Used on the public department pages (for that department's admins) and in
 * the admin "Menu" tab. Hidden items stay listed here so they can be unhidden.
 */
export default function DeptMenuManager({ slug, tabs, hidden }: {
    slug: string;
    tabs: MenuTab[];
    hidden: Record<string, string>;
}) {
    const [busy, setBusy] = useState<string | null>(null);

    const toggle = (key: string, label: string, hide: boolean) => {
        setBusy(key);
        setMenuHidden(slug, key, label, hide, () => setBusy(null));
    };

    // Menu items that are hidden but no longer in the menu (e.g. a lab that was
    // removed) still get an Unhide button, so nothing is stuck hidden.
    const listed = new Set(tabs.flatMap((t) => [menuKey(t), ...(t.children ?? []).map((c) => c.href)]));
    const orphans = Object.entries(hidden).filter(([k]) => !listed.has(k));

    const row = ({ itemKey, label, indent = false, parentHidden = false, locked = false }: {
        itemKey: string; label: string; indent?: boolean; parentHidden?: boolean; locked?: boolean;
    }) => {
        const isHidden = !!hidden[itemKey];
        const effectivelyHidden = isHidden || parentHidden;
        return (
            <li key={itemKey} className={`flex items-center justify-between gap-3 py-2 ${indent ? 'pl-6 sm:pl-8' : ''}`}>
                <span className={`flex items-center gap-2 min-w-0 text-sm ${indent ? '' : 'font-semibold'} ${effectivelyHidden ? 'text-gray-400 line-through' : 'text-gray-800'}`}>
                    {indent && <span className="text-gray-300">└</span>}
                    <span className="truncate">{label}</span>
                    {parentHidden && !isHidden && <span className="no-underline text-[11px] font-normal text-gray-400">(menu above is hidden)</span>}
                </span>
                {locked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-400 flex-shrink-0">
                        <Lock className="w-3.5 h-3.5" /> Always shown
                    </span>
                ) : (
                    <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => toggle(itemKey, label, !isHidden)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors flex-shrink-0 disabled:opacity-60 ${
                            isHidden
                                ? 'bg-gray-100 text-gray-600 border-gray-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200'
                        }`}
                        title={isHidden ? 'Show this item in the menu again' : 'Hide this item from the menu'}
                    >
                        {busy === itemKey ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            : isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {isHidden ? 'Hidden · Unhide' : 'Shown · Hide'}
                    </button>
                )}
            </li>
        );
    };

    return (
        <div>
            <ul className="divide-y divide-gray-100">
                {tabs.map((tab) => {
                    const key = menuKey(tab);
                    return (
                        <React.Fragment key={key}>
                            {row({ itemKey: key, label: tab.name, locked: isHomeTab(tab, slug) })}
                            {tab.children?.map((c) => row({ itemKey: c.href, label: c.name, indent: true, parentHidden: !!hidden[key] }))}
                        </React.Fragment>
                    );
                })}
                {orphans.map(([k, label]) => row({ itemKey: k, label: `${label} (no longer in the menu)` }))}
            </ul>
        </div>
    );
}
