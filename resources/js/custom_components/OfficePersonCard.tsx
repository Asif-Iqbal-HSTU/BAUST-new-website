import React from 'react';
import { Phone, Mail, GraduationCap } from 'lucide-react';

/** A public office staff member, as sent by OfficeMember::publicList(). */
export interface OfficeMember {
    id: number;
    name: string;
    designation: string | null;
    photo: string | null;
    phone: string | null;
    email: string | null;
    education?: string[];
    tier: number;
    /** Staff are grouped under this heading on the office page (null = no section). */
    section?: string | null;
}

/** Photo card for an office staff member (office pages, Library officials). */
export default function OfficePersonCard({ member, onClick, featured = false }: { member: OfficeMember; onClick?: () => void; featured?: boolean }) {
    return (
        <div
            onClick={onClick}
            className={`bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group flex flex-col h-full cursor-pointer ${featured ? 'ring-2 ring-emerald-500/20' : ''}`}
        >
            <div className={`h-1 bg-gradient-to-r from-emerald-400 to-green-500 ${featured ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity`} />
            <div className="p-5 flex flex-col items-center text-center flex-grow">
                <div className="relative mb-4">
                    <div className="absolute -inset-1 rounded-xl bg-gradient-to-br from-emerald-300 to-green-500 opacity-0 group-hover:opacity-25 transition-opacity" />
                    <img
                        src={member.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=059669&color=fff&size=160&font-size=0.33`}
                        alt={member.name}
                        className={`relative rounded-xl object-cover object-top shadow-sm z-10 bg-gray-50 ${featured ? 'w-40 h-40' : 'w-36 h-36'}`}
                        onError={(e) => {
                            e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name)}&background=059669&color=fff&size=160&font-size=0.33`;
                        }}
                    />
                </div>

                <h3 className="text-[15px] font-bold text-gray-900 leading-snug mb-1">{member.name}</h3>
                <div className="mb-3">
                    <span className="inline-block bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-widest px-3 py-0.5 rounded-full">
                        {member.designation}
                    </span>
                </div>

                <div className="w-full space-y-1.5 text-left border-t border-gray-100 pt-3 mt-1">
                    {member.phone && (
                        <div className="flex items-start gap-2">
                            <Phone className="w-3.5 h-3.5 text-gray-400 mt-0.5 flex-shrink-0" />
                            <p className="text-[11px] text-gray-500 break-words whitespace-pre-line">{member.phone}</p>
                        </div>
                    )}
                    {member.email && (
                        <div className="flex items-start gap-2">
                            <Mail className="w-3.5 h-3.5 text-gray-400 mt-0.5 flex-shrink-0" />
                            <p className="text-[11px] text-gray-500 break-words whitespace-pre-line">{member.email}</p>
                        </div>
                    )}
                </div>

                {member.education && member.education.length > 0 && (
                    <div className="w-full border-t border-gray-100 pt-3 mt-auto">
                        <div className="flex items-start gap-2">
                            <GraduationCap className="w-3.5 h-3.5 text-gray-400 mt-0.5 flex-shrink-0" />
                            <div className="flex flex-col">
                                {member.education.map((edu, idx) => (
                                    <p key={idx} className="text-[11px] text-gray-400 leading-relaxed italic text-left">{edu}</p>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
