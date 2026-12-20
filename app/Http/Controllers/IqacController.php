<?php

namespace App\Http\Controllers;

use App\Models\IqacEvent;
use App\Models\IqacMember;
use App\Models\IqacNotice;
use App\Models\IqacObePoint;
use App\Models\IqacQaArea;
use App\Models\IqacSetting;
use App\Models\IqacSlide;
use App\Models\IqacStat;
use Inertia\Inertia;
use Inertia\Response;

class IqacController extends Controller
{
    private const TYPES = [
        'events' => ['model' => IqacEvent::class, 'label' => 'Activities & Events'],
        'notices' => ['model' => IqacNotice::class, 'label' => 'Notices'],
    ];

    /** One IQAC event or notice on its own page, with the rest of that list beside it. */
    public function show(string $type, string $slug): Response
    {
        $model = self::TYPES[$type]['model'];
        $item = $model::where('slug', $slug)->firstOrFail();

        return Inertia::render('Iqac/Show', [
            'type' => $type,
            'typeLabel' => self::TYPES[$type]['label'],
            'item' => $item->page(),
            'others' => $model::whereKeyNot($item->getKey())->orderBy('order')->get()->map->summary(),
        ]);
    }

    /**
     * Activities & Highlights: one photo from each of the latest events (newest
     * first, linking to the event), topped up with the hand-made slides, 10 in all.
     */
    private function slides(int $total = 10)
    {
        $fromEvents = IqacEvent::orderBy('order')->get()
            ->filter(fn ($e) => $e->image || ! empty($e->photos))
            ->take($total)
            ->map(fn ($e) => [
                'img' => $e->image ?: $e->photos[0],
                'title' => $e->title,
                'date' => $e->date_label,
                'href' => "/iqac/events/{$e->slug}",
            ]);

        $extra = IqacSlide::orderBy('order')->take(max(0, $total - $fromEvents->count()))->get()->map(fn ($sl) => [
            'img' => $sl->image,
            'title' => $sl->title,
            'date' => $sl->date_label,
            'href' => null,
        ]);

        return $fromEvents->concat($extra)->unique('img')->values();
    }

    public function index(): Response
    {
        $s = IqacSetting::allDecoded();

        return Inertia::render('Iqac/Index', [
            'iqac' => [
                'about' => [
                    'heading' => $s['about_heading'] ?? '',
                    'paragraphs' => $s['about_paragraphs'] ?? [],
                ],
                'stats' => IqacStat::orderBy('order')->get(['value', 'label']),
                'director' => [
                    'name' => $s['director_name'] ?? '',
                    'role' => $s['director_role'] ?? '',
                    'affiliation' => $s['director_affiliation'] ?? '',
                    'credentials' => $s['director_credentials'] ?? '',
                    'photo' => $s['director_photo'] ?? null,
                    'message' => $s['director_message'] ?? [],
                ],
                'vision' => $s['vision_text'] ?? '',
                'mission' => $s['mission_text'] ?? '',
                'qaAreas' => IqacQaArea::orderBy('order')->get(['icon', 'label']),
                'obe' => [
                    'heading' => $s['obe_heading'] ?? '',
                    'description' => $s['obe_description'] ?? '',
                    'points' => IqacObePoint::orderBy('order')->pluck('text'),
                ],
                'members' => IqacMember::orderBy('order')->get()->map(fn ($m) => [
                    'name' => $m->name,
                    'role' => $m->role,
                    'affiliation' => $m->affiliation,
                    'credentials' => $m->credentials,
                    'mobile' => $m->mobile,
                    'email' => $m->email,
                    'photo' => $m->photo,
                    'lead' => (bool) $m->is_lead,
                ]),
                'events' => IqacEvent::orderBy('order')->get()->map->summary(),
                'notices' => IqacNotice::orderBy('order')->get()->map->summary(),
                'slides' => $this->slides(),
                'contact' => [
                    'address' => $s['contact_address'] ?? '',
                    'email' => $s['contact_email'] ?? '',
                    'office' => $s['contact_office'] ?? '',
                ],
            ],
        ]);
    }
}
