// Department sub-navigation menu items that a department admin has hidden.
// Hidden items are stored per department as {menu key => label}
// (departments.hidden_menus) and filtered out here for every visitor.
import { router } from '@inertiajs/react';

export interface MenuTab {
    name: string;
    href?: string;
    children?: { name: string; href: string }[];
}

/** Shared Inertia prop `deptMenu` (HandleInertiaRequests::deptMenu()). */
export interface DeptMenuState {
    slug: string;
    hidden: Record<string, string>;
    canManage: boolean;
}

/** A link is keyed by its URL; a dropdown heading by its name. */
export function menuKey(tab: { name: string; href?: string; children?: unknown[] }): string {
    return tab.href && !(tab.children && tab.children.length) ? tab.href : `group:${tab.name}`;
}

/** The department's Home link (its base URL), which can never be hidden. */
export function isHomeTab(tab: MenuTab, slug: string): boolean {
    return tab.href === `/${slug}` && !(tab.children && tab.children.length);
}

/** The menu as visitors see it: hidden items removed, empty dropdowns dropped. */
export function visibleTabs<T extends MenuTab>(tabs: T[], hidden: Record<string, string> | null | undefined): T[] {
    if (!hidden || Object.keys(hidden).length === 0) return tabs;
    return tabs.flatMap((tab) => {
        if (hidden[menuKey(tab)]) return [];
        if (!tab.children || tab.children.length === 0) return [tab];
        const children = tab.children.filter((c) => !hidden[c.href]);
        return children.length ? [{ ...tab, children }] : [];
    });
}

/** Hide or unhide one menu item; the page reloads its props afterwards. */
export function setMenuHidden(slug: string, key: string, label: string, hidden: boolean, onFinish?: () => void) {
    router.post(`/admin/departments/${slug}/menu-visibility`, { key, label, hidden }, {
        preserveScroll: true,
        preserveState: true,
        onFinish,
    });
}
