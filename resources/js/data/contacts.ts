import { Briefcase, ClipboardCheck, GraduationCap, Wallet, type LucideIcon } from 'lucide-react';

/**
 * University contact details, shared by the footer and the Contact Us page so the
 * two always list the same offices and numbers.
 */
export interface ContactLine {
    office: string;
    Icon: LucideIcon;
    numbers: { number: string; note?: string }[];
}

export const CONTACT_LINES: ContactLine[] = [
    {
        office: 'Admission Support',
        Icon: GraduationCap,
        numbers: [{ number: '+8801769675588' }, { number: '+8801786278922' }, { number: '+8801769675554', note: 'Dy Reg Aca' }],
    },
    { office: 'Controller of Examinations', Icon: ClipboardCheck, numbers: [{ number: '+8801911368275', note: 'Dy Contr' }] },
    { office: 'Finance & Accounts', Icon: Wallet, numbers: [{ number: '+8801722521710', note: 'Act Dir Fin' }] },
    {
        office: 'Administration & HR',
        Icon: Briefcase,
        numbers: [{ number: '+8801769675559', note: 'Admin' }, { number: '+8801769662732', note: 'HR' }],
    },
];

export const CONTACT_EMAILS = ['registrar@baust.edu.bd', 'info@baust.edu.bd'];
