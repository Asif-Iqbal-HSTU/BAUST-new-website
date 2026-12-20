import React from 'react';
import { Head } from '@inertiajs/react';
import Navbar from '@/custom_components/Navbar';
import Footer from '@/custom_components/Footer';
import PageHero from '@/custom_components/PageHero';
import DeptSubNav from '@/custom_components/DeptSubNav';
import { CSE_TABS, CSE_DEPT_NAME, type DeptInfo } from '@/data/cseData';
import { pageText } from '@/lib/dept-icons';
import { Users, Briefcase, GraduationCap, Heart } from 'lucide-react';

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
    designation?: string | null;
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
    type: 'job_holder' | 'higher_study' | string;
    name: string;
    batch?: string | null;
    passing_year?: string | null;
    designation?: string | null;
    organization?: string | null;
    image?: string | null;
}

interface Props {
    department?: DeptInfo | null;
    alumni?: AlumniData | null;
    alumniMembers?: AlumnusItem[];
}

function AlumnusCard({ person }: { person: AlumnusItem }) {
    return (
        <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm hover:shadow-lg transition-all flex items-center gap-5 group">
            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-emerald-50 flex-shrink-0 flex items-center justify-center">
                {person.image ? (
                    <img src={person.image} alt={person.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                ) : (
                    <Users className="w-9 h-9 text-emerald-600" />
                )}
            </div>
            <div className="min-w-0">
                <h3 className="text-lg font-bold text-gray-900 leading-snug">{person.name}</h3>
                {person.designation && <p className="text-emerald-700 text-sm font-semibold">{person.designation}</p>}
                {person.organization && <p className="text-gray-500 text-sm">{person.organization}</p>}
                {(person.batch || person.passing_year) && (
                    <p className="text-gray-400 text-xs mt-1">
                        {[person.batch, person.passing_year && `Passed ${person.passing_year}`].filter(Boolean).join(' · ')}
                    </p>
                )}
            </div>
        </div>
    );
}

export default function Alumni({ department, alumni, alumniMembers = [] }: Props) {
    const title = alumni?.name || `${department?.short_name || 'CSE'} Alumni`;
    const description = alumni?.description;
    const activities = Array.isArray(alumni?.activities) ? alumni.activities : [];
    const president = hasPresident(alumni?.president) ? alumni.president : null;
    const committee = Array.isArray(alumni?.committee) ? alumni.committee : [];
    // Clicking an activity card opens its photos.
    const activityModal = useActivityModal();
    const jobHolders = alumniMembers.filter(a => a.type !== 'higher_study');
    const higherStudy = alumniMembers.filter(a => a.type === 'higher_study');

    return (
        <div className="min-h-screen flex flex-col font-sans" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #f8fafc 50%, #f0fdf4 100%)' }}>
            <Head title={`${title} - BAUST`} />
            <Navbar />
            <PageHero 
                title={title} 
                subtitle={pageText(department, 'alumni_intro', 'Fostering Connections, Empowering Future Leaders')} 
                compact={true} 
            />
            <DeptSubNav departmentName={department?.name || CSE_DEPT_NAME} activeTab="Alumni" tabs={CSE_TABS} />

            <main className="flex-grow w-full max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                {/* Introduction: label, heading, figures and jump buttons, with the President card beside */}
                {(description || alumni?.member_count || alumni?.established || president) && (
                    <AlumniHero
                        label={alumni?.name}
                        text={description}
                        memberCount={alumni?.member_count}
                        established={alumni?.established}
                        committeeCount={committee.filter((m) => m && (m.name || m.role)).length}
                        activityCount={activities.filter((a) => a && a.title).length}
                    >
                        {president && <PresidentCard president={president} association={alumni?.name} />}
                    </AlumniHero>
                )}

                {/* Alumni Directory */}
                {jobHolders.length > 0 && (
                    <section className="mb-24">
                        <div className="flex items-center gap-4 mb-12">
                            <Briefcase className="text-emerald-600 w-8 h-8" />
                            <h2 className="text-3xl font-bold text-gray-900">Alumni in Profession</h2>
                            <div className="h-px flex-grow bg-emerald-100" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {jobHolders.map(person => <AlumnusCard key={person.id} person={person} />)}
                        </div>
                    </section>
                )}

                {higherStudy.length > 0 && (
                    <section className="mb-24">
                        <div className="flex items-center gap-4 mb-12">
                            <GraduationCap className="text-emerald-600 w-8 h-8" />
                            <h2 className="text-3xl font-bold text-gray-900">Alumni in Higher Studies</h2>
                            <div className="h-px flex-grow bg-emerald-100" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {higherStudy.map(person => <AlumnusCard key={person.id} person={person} />)}
                        </div>
                    </section>
                )}

                {/* The committee (office bearers, then the roster), then the activities mosaic */}
                <CommitteeShowcase committee={committee} pdf={alumni?.committee_pdf} className="mb-24" />
                <ActivityMosaic activities={activities} cardProps={activityModal.cardProps} />

                {/* Footer Message */}
                <div className="mt-24 p-10 bg-white rounded-[2rem] border border-emerald-100 shadow-inner text-center">
                    <Heart className="mx-auto text-emerald-500 w-12 h-12 mb-6" />
                    <h3 className="text-2xl font-bold text-gray-900 mb-4">Join the Community</h3>
                    <p className="text-gray-600 max-w-2xl mx-auto mb-8">
                        Whether you are a fresh graduate or a seasoned professional, your journey with BAUST doesn't end at graduation. Stay connected and contribute to the next generation of engineers.
                    </p>
                    <a
                        href="/cse/cse-society"
                        className="inline-block px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg hover:shadow-emerald-200"
                    >
                        Learn More About Society
                    </a>
                </div>
            </main>

            {activityModal.modal}

            <Footer />
        </div>
    );
}
