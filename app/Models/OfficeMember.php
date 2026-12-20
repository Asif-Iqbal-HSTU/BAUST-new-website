<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;

class OfficeMember extends Model
{
    protected $fillable = ['office', 'name', 'designation', 'photo', 'phone', 'email', 'education', 'tier', 'section', 'order', 'is_hidden'];

    protected $casts = ['education' => 'array', 'is_hidden' => 'boolean'];

    /** An office's visible members in display order, shaped for the public pages. */
    public static function publicList(string $office): array
    {
        return self::where('office', $office)
            ->where('is_hidden', false) // hidden in Admin > Offices, kept for later
            ->orderBy('tier')->orderBy('order')->get()
            ->map(fn (self $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'designation' => $m->designation,
                'photo' => $m->photo,
                'phone' => $m->phone,
                'email' => $m->email,
                'education' => $m->education ?? [],
                'tier' => $m->tier,
                'section' => $m->section,
            ])->all();
    }

    /** Catalog of administrative offices: slug => [name, subtitle]. */
    public static function offices(): array
    {
        $static = [
            'vc' => ['name' => 'Office of the Vice Chancellor', 'subtitle' => 'Leadership & Governance of the University'],
            'pro-vc' => ['name' => "Office of the Pro-Vice Chancellor", 'subtitle' => 'Academic Leadership of the University'],
            'treasurer' => ['name' => 'Office of the Treasurer', 'subtitle' => 'Financial Management of the University'],
            'registrar' => ['name' => 'Office of the Registrar', 'subtitle' => 'Administrative Nerve Center of the University'],
            'hr-office' => ['name' => 'HR Office', 'subtitle' => 'Human Resource Management of the University'],
            'controller-of-examination' => ['name' => 'Controller of Examination', 'subtitle' => 'Examinations & Results'],
            'ict-wing-archive' => ['name' => 'ICT Wing & Archive', 'subtitle' => 'Technology, Systems & Records'],
            'deans-of-faculties' => ['name' => 'Deans of Faculties', 'subtitle' => 'Academic Leadership of the Faculties'],
            'proctors-office' => ['name' => "Proctor's Office", 'subtitle' => 'Discipline & Student Conduct'],
            'asw' => ['name' => "Office of the Adviser of Students' Welfare (ASW)", 'subtitle' => 'Student Welfare & Support'],
            'admission-office' => ['name' => 'Admission Office', 'subtitle' => 'Admissions & Enrolment'],
            'librarian' => ['name' => 'Office of the Librarian', 'subtitle' => 'Central Library Services'],
            'complaint-committee' => ['name' => 'Complaint Committee', 'subtitle' => 'Grievance & Redressal'],
        ];

        // Guarded: offices() is called from routes/web.php at file-load time,
        // which also runs during artisan bootstrapping (e.g. build-time
        // `package:discover`) before a real database connection exists.
        $faculties = [];
        try {
            if (Schema::hasTable('faculties')) {
                $faculties = Faculty::orderBy('order')->get()->mapWithKeys(fn (Faculty $f) => [
                    $f->slug => [
                        'name' => $f->office_name,
                        'subtitle' => $f->office_subtitle,
                        'faculty_code' => $f->code,
                        'faculty_name' => $f->name,
                    ],
                ])->toArray();
            }
        } catch (\Throwable $e) {
            $faculties = [];
        }

        return $faculties + $static;
    }

    /** Detailed faculty profiles and metadata for Dean's office portals, sourced from the faculties table. */
    public static function facultyMeta(string $slug): ?array
    {
        $faculty = Faculty::where('slug', $slug)->first();

        if (! $faculty) {
            return null;
        }

        return [
            'code' => $faculty->code,
            'name' => $faculty->name,
            'title' => $faculty->title,
            'tagline' => $faculty->tagline,
            'about' => $faculty->about,
            'location' => $faculty->location,
            'phone' => $faculty->phone,
            'email' => $faculty->email,
            'department_slugs' => $faculty->department_slugs ?? [],
        ];
    }

    /** The person's website login (set by `php artisan members:send-credentials`). */
    public function user(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
