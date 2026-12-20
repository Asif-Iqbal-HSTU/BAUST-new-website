import React from 'react';
import { Head } from '@inertiajs/react';
import Navbar from '@/custom_components/Navbar';
import Footer from '@/custom_components/Footer';
import PageHero from '@/custom_components/PageHero';
import OfficePersonCard, { type OfficeMember as StaffMember } from '@/custom_components/OfficePersonCard';
import ProfileModal, { getProfileSlug } from '@/custom_components/ProfileModal';

interface ExtendedStaffMember extends StaffMember {
    department: string;
    type: 'permanent' | 'adjunct' | 'staff';
    status: 'active' | 'study_leave';
    category: string | null;
    biography?: string | null;
    experience?: string | null;
    research?: string | null;
    publications?: string | null;
    specialization?: string | null;
}

interface Office { slug: string; name: string; subtitle: string }

function TierLabel({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex items-center justify-center gap-4 mb-8">
            <div className="h-px bg-emerald-200 w-12" />
            <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-emerald-800">{children}</h2>
            <div className="h-px bg-emerald-200 w-12" />
        </div>
    );
}

export default function OfficeShow({ office, members }: { office: Office; members: StaffMember[] }) {
    const [selectedMember, setSelectedMember] = React.useState<ExtendedStaffMember | null>(null);

    const extend = React.useCallback(
        (s: StaffMember): ExtendedStaffMember => ({
            ...s,
            department: office.slug,
            type: 'staff',
            status: 'active',
            category: 'staff',
            education: s.education || [],
            biography: `${s.name} serves as ${s.designation} at the ${office.name}, BAUST.`,
            experience: `• ${s.designation}, ${office.name}, BAUST`,
            research: '',
            publications: '',
            specialization: '',
        }),
        [office],
    );

    const tier = (t: number) => members.filter((m) => m.tier === t);
    const head = tier(1)[0];
    const secondTier = tier(2);
    const thirdTier = tier(3);
    const staff = members.filter((m) => m.tier >= 4);

    // Staff without a section come first, then one group per section in the order the sections first appear.
    const staffGroups: { section: string | null; members: StaffMember[] }[] = [];
    for (const m of staff) {
        const section = m.section?.trim() || null;
        let group = staffGroups.find((g) => g.section === section);
        if (!group) {
            group = { section, members: [] };
            if (section === null) staffGroups.unshift(group);
            else staffGroups.push(group);
        }
        group.members.push(m);
    }

    React.useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const profileSlug = params.get('profile');
        if (profileSlug) {
            const match = members.find((m) => getProfileSlug(m.name) === profileSlug);
            if (match) setSelectedMember(extend(match));
        }
    }, [members, extend]);

    const handleCloseModal = () => {
        setSelectedMember(null);
        const url = new URL(window.location.href);
        url.searchParams.delete('profile');
        window.history.replaceState({}, '', url.pathname + url.search);
    };

    return (
        <div className="min-h-screen flex flex-col font-sans" style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #f8fafc 50%, #f0fdf4 100%)' }}>
            <Head title={`${office.name} - BAUST`} />
            <Navbar />
            <PageHero title={office.name} subtitle={office.subtitle} compact={true} />

            <main className="flex-grow w-full max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
                {members.length === 0 && (
                    <div className="text-center text-gray-500 py-16"><p className="text-xl">Content is being updated. Please check back later.</p></div>
                )}

                {head && (
                    <section>
                        <TierLabel>Head of Office</TierLabel>
                        <div className="max-w-xs mx-auto">
                            <OfficePersonCard member={head} featured onClick={() => setSelectedMember(extend(head))} />
                        </div>
                    </section>
                )}

                {secondTier.length > 0 && (
                    <section>
                        <div className="max-w-xs mx-auto grid gap-6">
                            {secondTier.map((m) => (
                                <OfficePersonCard key={m.id} member={m} featured onClick={() => setSelectedMember(extend(m))} />
                            ))}
                        </div>
                    </section>
                )}

                {thirdTier.length > 0 && (
                    <section>
                        <TierLabel>Directorate &amp; Deputies</TierLabel>
                        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {thirdTier.map((m) => (
                                <OfficePersonCard key={m.id} member={m} onClick={() => setSelectedMember(extend(m))} />
                            ))}
                        </div>
                    </section>
                )}

                {staffGroups.map((group) => (
                    <section key={group.section ?? ''}>
                        {group.section ? (
                            <TierLabel>{group.section}</TierLabel>
                        ) : (
                            (head || thirdTier.length > 0) && <TierLabel>Officers &amp; Staff</TierLabel>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                            {group.members.map((m) => (
                                <OfficePersonCard key={m.id} member={m} onClick={() => setSelectedMember(extend(m))} />
                            ))}
                        </div>
                    </section>
                ))}
            </main>

            <Footer />

            <ProfileModal member={selectedMember} onClose={handleCloseModal} />
        </div>
    );
}
