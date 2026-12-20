import { AlertTriangle } from 'lucide-react';

export const ADMISSION_DISCLAIMER =
    'University authority reserves the right to amend the admission terms and conditions at any time.';

/** Notice shown at the bottom (above the footer) on every /admission/* page. */
export default function AdmissionDisclaimer() {
    return (
        <div className="w-full bg-amber-50 border-t border-amber-200">
            <div
                role="note"
                className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-start sm:items-center gap-3 text-amber-900"
            >
                <AlertTriangle size={20} className="flex-shrink-0 text-amber-600 mt-0.5 sm:mt-0" aria-hidden="true" />
                <p className="text-sm md:text-base font-semibold leading-snug">{ADMISSION_DISCLAIMER}</p>
            </div>
        </div>
    );
}
