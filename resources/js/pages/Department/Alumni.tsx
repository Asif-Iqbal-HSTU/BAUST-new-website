import React from 'react';
import { Link } from '@inertiajs/react';
import DeptPageShell from '@/custom_components/DeptPageShell';
import { DeptInfo, DeptPageProps, avatarUrl, deptShort } from '@/data/departmentData';
import { pageText } from '@/lib/dept-icons';
import { Heart, Eye, Download, FileText } from 'lucide-react';

import PresidentCard, { hasPresident, type PresidentInfo } from '@/custom_components/PresidentCard';
import { useActivityModal } from '@/custom_components/AlumniExtras';
import AlumniHero from '@/custom_components/AlumniHero';
import { ActivityMosaic, CommitteeShowcase } from '@/custom_components/AlumniShowcase';
interface ActivityItem {
    title: string;
    icon?: string | null;
    description: string;
}

interface CommitteeMember {
    role: string;
    name: string;
    designation: string;
    image?: string | null;
}

interface AlumniData {
    id?: number;
    name: string;
    slug?: string;
    description?: string | null;
    member_count?: string | null;
    established?: string | null;
    committee_pdf?: string | null;
    activities?: ActivityItem[] | null;
    committee?: CommitteeMember[] | null;
    president?: PresidentInfo | null;
}

interface AlumnusItem {
    id: number;
    type?: string | null;
    name: string;
    batch?: string | null;
    passing_year?: string | null;
    designation?: string | null;
    organization?: string | null;
    image?: string | null;
}

interface Props extends DeptPageProps {
    department: DeptInfo & { page_texts?: Record<string, string> | null };
    alumni?: AlumniData | null;
    alumniList?: AlumnusItem[];
    society?: { name: string } | null;
}

export default function DepartmentAlumni({ department, tabs, alumni, alumniList = [], society }: Props) {
    const short = deptShort(department);
    const title = alumni?.name || `${short} Alumni`;
    const intro = pageText(
        department,
        'alumni_intro',
        `Graduates of the ${department.name} are building careers across Bangladesh and beyond. The alumni network connects graduates with current students through mentoring, career guidance and community events.`,
    );
    const pdfUrl = alumni?.committee_pdf || null;
    const activities = alumni?.activities ?? [];
    const president = hasPresident(alumni?.president) ? alumni.president : null;
    const committee = alumni?.committee ?? [];
    // Clicking an activity card opens its photos.
    const activityModal = useActivityModal();

    return (
        <DeptPageShell
            department={department}
            tabs={tabs}
            activeTab="Alumni"
            title={title}
            heroTitle={title}
            heroSubtitle={pageText(department, 'alumni_subtitle', "Fostering Connections, Empowering Future Leaders")}
        >

            <main className="flex-grow w-full max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                {/* Introduction: label, heading, figures and jump buttons, with the President card beside */}
                <AlumniHero
                    label={alumni?.name}
                    text={intro}
                    memberCount={alumni?.member_count}
                    established={alumni?.established}
                    committeeCount={committee.filter((m) => m && (m.name || m.role)).length}
                    activityCount={activities.filter((a) => a && a.title).length}
                >
                    {president && <PresidentCard president={president} association={alumni?.name} />}
                </AlumniHero>

                {/* Alumni Association */}
                {alumni && (alumni.description || pdfUrl) && (
                    <section className={`grid grid-cols-1 ${pdfUrl ? 'lg:grid-cols-2' : ''} gap-12 mb-24 items-center`}>
                        <div>
                            <h2 className="text-3xl font-bold text-gray-900 mb-4">{alumni.name}</h2>
                            {alumni.description && (
                                <p className="text-gray-600 text-lg leading-relaxed whitespace-pre-line">{alumni.description}</p>
                            )}
                        </div>
                        {pdfUrl && (
                            <div className="bg-white p-8 lg:p-10 rounded-[2.5rem] border border-gray-100 shadow-xl relative overflow-hidden group">
                                <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-125 transition-transform duration-700 text-emerald-600">
                                    <FileText size={150} />
                                </div>
                                <div className="relative z-10">
                                    <h3 className="text-2xl font-bold text-gray-900 mb-4">Executive Committee</h3>
                                    <p className="text-gray-500 mb-8 font-medium">View or download the complete list of the association's executive committee.</p>
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 px-8 py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg hover:shadow-emerald-200">
                                            <Eye size={18} /> View PDF
                                        </a>
                                        <a href={pdfUrl} download className="flex items-center justify-center gap-2 px-8 py-4 bg-white text-gray-700 border border-gray-200 rounded-2xl font-bold hover:bg-gray-50 transition-all">
                                            <Download size={18} /> Download
                                        </a>
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {/* Notable Alumni */}
                {alumniList.length > 0 && (
                    <section className="mb-24">
                        <div className="flex items-center justify-between mb-12">
                            <div>
                                <h2 className="text-3xl font-bold text-gray-900 mb-2">Notable Alumni</h2>
                                <p className="text-gray-500 font-medium">Where our graduates are making an impact</p>
                            </div>
                            <div className="hidden md:block h-px flex-grow ml-12 bg-gradient-to-r from-emerald-100 to-transparent" />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {alumniList.map((a) => (
                                <div key={a.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col items-center text-center">
                                    <img
                                        src={a.image || avatarUrl(a.name, 96)}
                                        alt={a.name}
                                        className="w-24 h-24 rounded-full object-cover object-top shadow-sm border-2 border-emerald-50 mb-4"
                                        onError={(e) => { e.currentTarget.src = avatarUrl(a.name, 96); }}
                                    />
                                    <h3 className="text-lg font-bold text-gray-900 mb-1">{a.name}</h3>
                                    {a.designation && <p className="text-sm font-semibold text-emerald-700">{a.designation}</p>}
                                    {a.organization && <p className="text-sm text-gray-500 mt-1">{a.organization}</p>}
                                    {(a.type === 'higher_study' || a.batch || a.passing_year) && (
                                        <span className="mt-3 inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase tracking-widest">
                                            {[a.type === 'higher_study' ? 'Higher Study' : null, a.batch, a.passing_year].filter(Boolean).join(' · ')}
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* The committee (office bearers, then the roster), then the activities mosaic */}
                <CommitteeShowcase committee={committee} className="mb-24" />
                <ActivityMosaic activities={activities} cardProps={activityModal.cardProps} />

                {/* Footer Message */}
                {society && <div className="mt-24 p-10 bg-white rounded-[2rem] border border-emerald-100 shadow-inner text-center">
                    <Heart className="mx-auto text-emerald-500 w-12 h-12 mb-6" />
                    <h3 className="text-2xl font-bold text-gray-900 mb-4">Join the Community</h3>
                    <p className="text-gray-600 max-w-2xl mx-auto mb-8">
                        Whether you are a fresh graduate or a seasoned professional, your journey with BAUST doesn't end at graduation. Stay connected and contribute to the next generation of graduates.
                    </p>
                    <Link
                        href={`/${department.slug}/clubs`}
                        className="inline-block px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg hover:shadow-emerald-200"
                    >
                        Learn More About {society.name}
                    </Link>
                </div>}
            </main>
            {activityModal.modal}
        </DeptPageShell>
    );
}
