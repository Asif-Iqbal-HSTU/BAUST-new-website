<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\DepartmentAchievement;
use App\Models\DepartmentCurriculum;
use App\Models\DepartmentHighlight;
use App\Models\DepartmentLaboratory;
use App\Models\DepartmentObe;
use App\Models\DepartmentSlide;
use App\Models\DepartmentSociety;
use App\Models\DepartmentStat;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

class DepartmentController extends Controller
{
    private function collections(): array
    {
        return [
            'slides' => [
                'model' => DepartmentSlide::class,
                'image' => 'image',
                'rules' => ['title' => 'nullable|string|max:255', 'caption' => 'nullable|string|max:255', 'order' => 'nullable|integer'],
            ],
            'stats' => [
                'model' => DepartmentStat::class,
                'rules' => ['value' => 'required|string|max:100', 'label' => 'required|string|max:150', 'order' => 'nullable|integer'],
            ],
            'highlights' => [
                'model' => DepartmentHighlight::class,
                'rules' => ['icon' => 'required|string|max:50', 'title' => 'required|string|max:150', 'text' => 'nullable|string|max:255', 'order' => 'nullable|integer'],
            ],
            'curricula' => [
                'model' => DepartmentCurriculum::class,
                'toggle' => true,
                'file' => 'file',
                'json' => ['highlights'],
                'rules' => [
                    'title' => 'required|string|max:255',
                    'year' => 'nullable|string|max:20',
                    'description' => 'nullable|string',
                    'highlights' => 'nullable|string',
                    'duration' => 'nullable|string|max:100',
                    'credits' => 'nullable|string|max:100',
                    'degree' => 'nullable|string|max:150',
                    'order' => 'nullable|integer',
                ],
            ],
            'laboratories' => [
                'model' => DepartmentLaboratory::class,
                'toggle' => true,
                'json' => ['equipment', 'objectives', 'images'],
                'uploads' => ['images'],
                'rules' => [
                    'name' => 'required|string|max:255',
                    'slug' => 'nullable|string|max:100',
                    'description' => 'nullable|string',
                    'equipment' => 'nullable|string',
                    'objectives' => 'nullable|string',
                    'images' => 'nullable|string',
                    'order' => 'nullable|integer',
                ],
            ],
            'achievements' => [
                'model' => DepartmentAchievement::class,
                'toggle' => true,
                'json' => ['team_members'],
                'columns' => ['team_members' => ['name', 'batch']],
                'rules' => [
                    'title' => 'required|string|max:255',
                    'type' => 'nullable|string|max:100',
                    'icon' => 'nullable|string|max:50',
                    'color' => 'nullable|string|max:50',
                    'description' => 'nullable|string',
                    'details' => 'nullable|string',
                    'team_title' => 'nullable|string|max:150',
                    'team_members' => 'nullable|string',
                    'link' => 'nullable|string|max:500',
                    'order' => 'nullable|integer',
                ],
            ],
            'societies' => [
                'model' => DepartmentSociety::class,
                'toggle' => true,
                'file' => 'committee_pdf',
                'json' => ['activities', 'committee'],
                'columns' => [
                    'activities' => ['title', 'icon', 'description'],
                    'committee' => ['role', 'name', 'designation', 'image'],
                ],
                // committee_photo[i] uploads become committee[i].image
                'row_images' => ['committee' => 'image'],
                // activities_photo[i][j] uploads become activities[i].photos[j].image
                'nested_images' => ['activities' => 'photos'],
                // A single card sent as a JSON object, with its photo uploaded as president_photo
                'cards' => ['president' => [
                    'keys' => ['name', 'batch', 'department', 'current_organization', 'current_designation', 'message', 'image'],
                    'lists' => ['former' => ['organization', 'designation']],
                ]],
                'rules' => [
                    'name' => 'required|string|max:255',
                    'slug' => 'nullable|string|max:100',
                    'type' => 'required|string|in:society,club,alumni',
                    'activities' => 'nullable|string',
                    'committee' => 'nullable|string',
                    'description' => 'nullable|string',
                    'member_count' => 'nullable|string|max:100',
                    'established' => 'nullable|string|max:50',
                    'order' => 'nullable|integer',
                ],
            ],
            'obes' => [
                'model' => DepartmentObe::class,
                'toggle' => true,
                'rules' => [
                    'type' => 'required|string|in:peo,plo',
                    'code' => 'required|string|max:50',
                    'title' => 'nullable|string|max:255',
                    'description' => 'required|string',
                    'order' => 'nullable|integer',
                ],
            ],
            'online_resources' => [
                'model' => \App\Models\DepartmentOnlineResource::class,
                'toggle' => true,
                'rules' => [
                    'title' => 'required|string|max:255',
                    'link' => 'required|url|max:1000',
                    'category' => 'nullable|string|max:100',
                    'description' => 'nullable|string',
                    'order' => 'nullable|integer',
                ],
            ],
            'researches' => [
                'model' => \App\Models\DepartmentResearch::class,
                'toggle' => true,
                'file' => 'pdf_file',
                'rules' => [
                    'type' => 'required|string|in:publication,thesis',
                    'category' => 'nullable|string|max:100',
                    'title' => 'required|string|max:500',
                    'authors' => 'nullable|string',
                    'journal_conference' => 'nullable|string|max:500',
                    'year' => 'nullable|string|max:20',
                    'link' => 'nullable|string|max:1000',
                    'supervisor' => 'nullable|string|max:255',
                    'students_info' => 'nullable|string',
                    'order' => 'nullable|integer',
                ],
            ],
            'student_voices' => [
                'model' => \App\Models\DepartmentStudentVoice::class,
                'toggle' => true,
                'image' => 'image',
                'rules' => [
                    'student_name' => 'required|string|max:255',
                    'student_id' => 'nullable|string|max:50',
                    'batch' => 'nullable|string|max:100',
                    'title' => 'nullable|string|max:255',
                    'profile_link' => 'nullable|string|max:500',
                    'quote' => 'nullable|string',
                    'order' => 'nullable|integer',
                ],
            ],
            'galleries' => [
                'model' => \App\Models\DepartmentGallery::class,
                'toggle' => true,
                'json' => ['images'],
                'uploads' => ['images'],
                'rules' => [
                    'type' => 'required|string|in:photo,video',
                    'title' => 'required|string|max:255',
                    'category' => 'nullable|string|max:100',
                    'description' => 'nullable|string',
                    'images' => 'nullable|string',
                    'video_url' => 'nullable|string|max:500',
                    'order' => 'nullable|integer',
                ],
            ],
            'lab_people' => [
                'model' => \App\Models\DepartmentLabPerson::class,
                'toggle' => true,
                'image' => 'photo',
                'rules' => [
                    'laboratory_id' => 'required|integer',
                    'member_id' => 'nullable|integer',
                    'role' => 'required|string|max:150',
                    'name' => 'nullable|string|max:255',
                    'designation' => 'nullable|string|max:255',
                    'phone' => 'nullable|string|max:100',
                    'email' => 'nullable|string|max:255',
                    'order' => 'nullable|integer',
                ],
            ],
            'alumni' => [
                'model' => \App\Models\DepartmentAlumnus::class,
                'toggle' => true,
                'image' => 'image',
                'rules' => [
                    'type' => 'required|string|in:job_holder,higher_study',
                    'name' => 'required|string|max:255',
                    'batch' => 'nullable|string|max:100',
                    'passing_year' => 'nullable|string|max:50',
                    'designation' => 'nullable|string|max:255',
                    'organization' => 'nullable|string|max:255',
                    'order' => 'nullable|integer',
                ],
            ],
        ];
    }

    public function index()
    {
        $user = auth()->user();
        if ($user->isDeptAdmin()) {
            if ($user->department) {
                return redirect()->route('admin.departments.manage', $user->department);
            }
            abort(403, 'No department assigned to your account.');
        }

        return Inertia::render('Admin/Departments/Index', [
            'departments' => Department::orderBy('order')->get(['id', 'slug', 'name', 'short_name', 'faculty']),
        ]);
    }

    public function manage(string $slug)
    {
        $user = auth()->user();
        abort_unless($user->canManageDepartment($slug), 403, 'Unauthorized access to this department.');

        $dept = Department::where('slug', $slug)->firstOrFail();

        return Inertia::render('Admin/Departments/Manage', [
            'department' => $dept,
            'slides' => $dept->slides,
            'stats' => $dept->stats,
            'highlights' => $dept->highlights,
            'curricula' => $dept->curricula,
            'laboratories' => $dept->laboratories,
            'achievements' => $dept->achievements,
            'societies' => $dept->societies,
            'obes' => $dept->obes,
            'onlineResources' => $dept->onlineResources,
            'researches' => $dept->researches,
            'studentVoices' => $dept->studentVoices,
            'galleries' => $dept->galleries,
            'alumni' => $dept->alumni,
            'labPeople' => $dept->labPeople()->get(),
            'memberOptions' => \App\Models\DepartmentMember::where('department', $dept->slug)->where('status', '!=', 'ex_faculty')
                ->orderBy('employment_type')->orderBy('order')->get(['id', 'name', 'designation']),
            'pageTextDefaults' => (object) $dept->pageTextDefaults(),
            // Full sub-navigation menu for the "Menu" tab. Departments with
            // hand-built pages (CSE, EEE, ...) define theirs in resources/js/data.
            'menuTabs' => in_array($dept->slug, self::CUSTOM_MENU_DEPARTMENTS, true)
                ? null : app(\App\Http\Controllers\DepartmentController::class)->getTabs($dept),
            'iconOptions' => [
                'GraduationCap', 'Users', 'Building2', 'Handshake', 'Sparkles', 'Target', 'Eye',
                'Cpu', 'BookOpen', 'Award', 'Briefcase', 'FlaskConical', 'Globe', 'Lightbulb',
                'Layers', 'Trophy', 'ShieldCheck', 'Code', 'Star', 'Zap', 'Heart', 'Coffee', 'Megaphone',
                'Flame', 'Wrench', 'Bot', 'TrendingUp', 'Network', 'Activity', 'Sliders'
            ],
        ]);
    }

    /**
     * Departments whose public pages are hand-built and take their menu from
     * resources/js/data/<slug>Data.ts instead of DepartmentController::getTabs().
     */
    public const CUSTOM_MENU_DEPARTMENTS = ['cse', 'ict', 'eee', 'me', 'ipe', 'ce', 'dba'];

    /** Hide or unhide one item of the department's sub-navigation menu. */
    public function updateMenuVisibility(Request $request, string $slug)
    {
        abort_unless(auth()->user()->canManageDepartment($slug), 403, 'Unauthorized access to this department.');
        $dept = Department::where('slug', $slug)->firstOrFail();

        $data = $request->validate([
            'key' => ['required', 'string', 'max:255'],
            'label' => ['required', 'string', 'max:255'],
            'hidden' => ['required', 'boolean'],
        ]);

        // The Home link always stays, so visitors can get back to the department.
        if ($data['key'] === "/{$dept->slug}") {
            return back()->with('error', 'The Home menu cannot be hidden.');
        }

        $hidden = $dept->hidden_menus ?? [];
        if ($data['hidden']) {
            $hidden[$data['key']] = $data['label'];
        } else {
            unset($hidden[$data['key']]);
        }
        $dept->hidden_menus = $hidden ?: null;
        $dept->save();

        return back()->with('success', $data['hidden'] ? "\"{$data['label']}\" is now hidden from the menu." : "\"{$data['label']}\" is visible in the menu again.");
    }

    public function updateProfile(Request $request, string $slug)
    {
        $user = auth()->user();
        abort_unless($user->canManageDepartment($slug), 403, 'Unauthorized access to this department.');

        $dept = Department::where('slug', $slug)->firstOrFail();
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'short_name' => 'required|string|max:50',
            'faculty' => 'nullable|string|max:100',
            'tagline' => 'nullable|string|max:255',
            'established' => 'nullable|string|max:50',
            'accreditation_badge' => 'nullable|string|max:100',
            'accreditation_title' => 'nullable|string|max:255',
            'accreditation_text' => 'nullable|string',
            'about' => 'nullable|string',
            'vision' => 'nullable|string',
            'mission' => 'nullable|string',
            'hod_name' => 'nullable|string|max:255',
            'hod_designation' => 'nullable|string|max:255',
            'hod_message' => 'nullable|string',
            'hod_photo_file' => 'nullable|image|max:2048',
            'page_texts' => 'nullable|array',
            'page_texts.*' => 'nullable|string|max:5000',
        ]);
        if (array_key_exists('page_texts', $data)) {
            $data['page_texts'] = $this->mergedPageTexts($dept, $data['page_texts'] ?? []);
        }
        if ($request->hasFile('hod_photo_file')) {
            $data['hod_photo'] = '/storage/'.$request->file('hod_photo_file')->store('members', 'public');
        }
        unset($data['hod_photo_file']);
        $dept->update($data);

        return back()->with('success', 'Department profile updated.');
    }

    public function storeItem(Request $request, string $slug, string $type)
    {
        $user = auth()->user();
        abort_unless($user->canManageDepartment($slug), 403, 'Unauthorized access to this department.');

        $dept = Department::where('slug', $slug)->firstOrFail();
        $config = $this->configFor($type);
        $data = $this->validated($request, $config);
        $data['department_id'] = $dept->id;
        if ($type === 'lab_people') {
            $this->prepareLabPerson($dept, $data);
        }
        $data['order'] ??= (int) $config['model']::where('department_id', $dept->id)->max('order') + 1;
        $this->applyImage($request, $config, $data, null);
        $this->applyFile($request, $config, $data, null);
        $this->applyUploads($request, $config, $data);

        if (isset($config['rules']['slug']) && empty($data['slug']) && ! empty($data['name'])) {
            $data['slug'] = Str::slug($data['name']);
        }

        $config['model']::create($data);

        return back()->with('success', 'Item added.');
    }

    public function updateItem(Request $request, string $slug, string $type, int $id)
    {
        $user = auth()->user();
        abort_unless($user->canManageDepartment($slug), 403, 'Unauthorized access to this department.');

        $dept = Department::where('slug', $slug)->firstOrFail();
        $config = $this->configFor($type);
        $item = $config['model']::where('department_id', $dept->id)->findOrFail($id);
        $data = $this->validated($request, $config);
        if ($type === 'lab_people') {
            $this->prepareLabPerson($dept, $data, $item);
        }
        $this->applyImage($request, $config, $data, $item);
        $this->applyFile($request, $config, $data, $item);
        $this->applyUploads($request, $config, $data);

        if (isset($config['rules']['slug']) && empty($data['slug']) && ! empty($data['name'])) {
            $data['slug'] = Str::slug($data['name']);
        }

        $item->update($data);

        return back()->with('success', 'Item updated.');
    }

    /**
     * A tab's page texts merged into the department's others. Only real overrides are
     * kept: text left equal to the page's default isn't stored, so the default (e.g. a
     * live lab count) keeps applying.
     */
    private function mergedPageTexts(Department $dept, array $submitted): array
    {
        $defaults = $dept->pageTextDefaults();
        $normalize = fn (?string $v) => trim(preg_replace('/\s+/', ' ', (string) $v));
        $texts = $dept->page_texts ?? [];
        foreach (array_intersect_key($submitted, array_flip(Department::PAGE_TEXT_KEYS)) as $key => $value) {
            if ($normalize($value) === '' || $normalize($value) === $normalize($defaults[$key] ?? null)) {
                unset($texts[$key]);
            } else {
                $texts[$key] = $value;
            }
        }

        return $texts;
    }

    /**
     * The Alumni tab's single Save: page texts, the alumni association(s) (details,
     * President, activities, committee) and the alumni list, all or nothing.
     *
     *   page_texts[key]           the tab's texts
     *   associations[i][...]      the fields of the "societies" collection, plus `id` to update
     *   alumni                    JSON list of {id?, type, name, batch, passing_year, designation,
     *                             organization, image, is_active}; alumni_photo[i] uploads
     */
    public function saveAlumniTab(Request $request, string $slug)
    {
        abort_unless(auth()->user()->canManageDepartment($slug), 403, 'Unauthorized access to this department.');
        $dept = Department::where('slug', $slug)->firstOrFail();

        $request->validate([
            'page_texts' => 'nullable|array',
            'page_texts.*' => 'nullable|string|max:5000',
            'associations' => 'nullable|array|max:5',
            'alumni' => 'nullable|string',
            'alumni_photo' => 'nullable|array|max:200',
            'alumni_photo.*' => 'image|max:4096',
        ]);

        $alumniRows = null;
        if ($request->has('alumni')) {
            $alumniRows = json_decode((string) $request->input('alumni'), true);
            $alumniRows = is_array($alumniRows) ? array_values($alumniRows) : [];
            validator(['alumni' => $alumniRows], [
                'alumni.*.type' => 'required|string|in:job_holder,higher_study',
                'alumni.*.name' => 'required|string|max:255',
                'alumni.*.batch' => 'nullable|string|max:100',
                'alumni.*.passing_year' => 'nullable|string|max:50',
                'alumni.*.designation' => 'nullable|string|max:255',
                'alumni.*.organization' => 'nullable|string|max:255',
                'alumni.*.image' => 'nullable|string|max:500',
            ], [], collect($alumniRows)->keys()->flatMap(fn ($i) => [
                "alumni.{$i}.name" => 'name of alumnus '.($i + 1),
                "alumni.{$i}.type" => 'type of alumnus '.($i + 1),
            ])->all())->validate();
        }

        \DB::transaction(function () use ($request, $dept, $alumniRows) {
            if ($request->has('page_texts')) {
                $dept->update(['page_texts' => $this->mergedPageTexts($dept, (array) $request->input('page_texts', []))]);
            }

            $config = $this->configFor('societies');
            foreach ((array) $request->input('associations', []) as $i => $fields) {
                $fields = (array) $fields;
                $sub = Request::create('/', 'POST', $fields, [], (array) $request->file("associations.{$i}", []));
                try {
                    $data = $this->validated($sub, $config);
                } catch (\Illuminate\Validation\ValidationException $e) {
                    throw \Illuminate\Validation\ValidationException::withMessages(
                        collect($e->errors())->mapWithKeys(fn ($messages, $key) => ["associations.{$i}.{$key}" => $messages])->all()
                    );
                }
                $data['type'] = 'alumni';
                $existing = empty($fields['id']) ? null
                    : DepartmentSociety::where('department_id', $dept->id)->where('type', 'alumni')->findOrFail((int) $fields['id']);
                $this->applyFile($sub, $config, $data, $existing);
                if (empty($data['slug']) && ! empty($data['name'])) {
                    $data['slug'] = Str::slug($data['name']);
                }
                if ($existing) {
                    $existing->update($data);
                } else {
                    $data['department_id'] = $dept->id;
                    $data['order'] = (int) DepartmentSociety::where('department_id', $dept->id)->max('order') + 1;
                    DepartmentSociety::create($data);
                }
            }

            if ($alumniRows !== null) {
                $existing = \App\Models\DepartmentAlumnus::where('department_id', $dept->id)->get()->keyBy('id');
                $kept = [];
                foreach ($alumniRows as $i => $row) {
                    $clean = fn ($key) => ($value = trim((string) ($row[$key] ?? ''))) === '' ? null : $value;
                    $data = [
                        'type' => $row['type'],
                        'name' => trim((string) $row['name']),
                        'batch' => $clean('batch'),
                        'passing_year' => $clean('passing_year'),
                        'designation' => $clean('designation'),
                        'organization' => $clean('organization'),
                        'image' => $clean('image'),
                        'is_active' => filter_var($row['is_active'] ?? true, FILTER_VALIDATE_BOOLEAN),
                        'order' => $i + 1,
                    ];
                    if ($request->hasFile("alumni_photo.{$i}")) {
                        $data['image'] = \App\Support\NoticeImage::store($request->file("alumni_photo.{$i}"), 'departments/alumni')['path'];
                    }
                    $item = $existing->get((int) ($row['id'] ?? 0));
                    if ($item) {
                        $item->update($data);
                        $kept[] = $item->id;
                    } else {
                        $kept[] = \App\Models\DepartmentAlumnus::create($data + ['department_id' => $dept->id])->id;
                    }
                }
                \App\Models\DepartmentAlumnus::where('department_id', $dept->id)->whereNotIn('id', $kept)->get()->each->delete();
            }
        });

        return $request->wantsJson()
            ? response()->json(['ok' => true, 'message' => 'Alumni page saved.'])
            : back()->with('success', 'Alumni page saved.');
    }

    /** Save a drag-and-drop order: `ordered_ids` (this department's items) become order 1..n. */
    public function reorderItems(Request $request, string $slug, string $type)
    {
        $user = auth()->user();
        abort_unless($user->canManageDepartment($slug), 403, 'Unauthorized access to this department.');

        $dept = Department::where('slug', $slug)->firstOrFail();
        $config = $this->configFor($type);
        $ids = $request->validate(['ordered_ids' => 'required|array', 'ordered_ids.*' => 'integer'])['ordered_ids'];

        \DB::transaction(function () use ($ids, $config, $dept) {
            foreach (array_values($ids) as $i => $id) {
                $config['model']::where('department_id', $dept->id)->whereKey($id)->update(['order' => $i + 1]);
            }
        });

        return back()->with('success', 'Order updated.');
    }

    public function destroyItem(string $slug, string $type, int $id)
    {
        $user = auth()->user();
        abort_unless($user->canManageDepartment($slug), 403, 'Unauthorized access to this department.');

        $dept = Department::where('slug', $slug)->firstOrFail();
        $config = $this->configFor($type);
        $config['model']::where('department_id', $dept->id)->findOrFail($id)->delete();

        return back()->with('success', 'Item deleted.');
    }

    private function configFor(string $type): array
    {
        $c = $this->collections();
        abort_unless(isset($c[$type]), 404);

        return $c[$type];
    }

    private function validated(Request $request, array $config): array
    {
        $rules = $config['rules'];
        if (! empty($config['image'])) {
            $rules[$config['image'].'_file'] = 'nullable|image|max:2048';
        }
        if (! empty($config['file'])) {
            $rules[$config['file'].'_file'] = 'nullable|file|max:20480';
        }
        foreach ($config['uploads'] ?? [] as $field) {
            $rules[$field.'_upload'] = 'nullable|array|max:20';
            $rules[$field.'_upload.*'] = 'image|max:4096';
        }
        if (! empty($config['toggle'])) {
            $rules['is_active'] = 'nullable|boolean';
        }
        foreach (array_keys($config['row_images'] ?? []) as $field) {
            $rules[$field.'_photo'] = 'nullable|array|max:100';
            $rules[$field.'_photo.*'] = 'image|max:4096';
        }
        foreach (array_keys($config['nested_images'] ?? []) as $field) {
            $rules[$field.'_photo'] = 'nullable|array|max:100';
            $rules[$field.'_photo.*'] = 'array|max:50';
            $rules[$field.'_photo.*.*'] = 'image|max:8192';
        }
        foreach (array_keys($config['cards'] ?? []) as $field) {
            $rules[$field] = 'nullable|string|max:5000';
            $rules[$field.'_photo'] = 'nullable|image|max:4096';
        }
        $v = $request->validate($rules);
        foreach (array_keys($config['row_images'] ?? []) as $field) {
            unset($v[$field.'_photo']);
        }
        foreach (array_keys($config['cards'] ?? []) as $field) {
            unset($v[$field.'_photo']);
        }
        foreach (array_keys($config['nested_images'] ?? []) as $field) {
            unset($v[$field.'_photo']);
        }
        unset($v[($config['image'] ?? '').'_file']);
        unset($v[($config['file'] ?? '').'_file']);
        foreach ($config['uploads'] ?? [] as $field) {
            unset($v[$field.'_upload']);
        }
        if (! isset($v['order'])) {
            unset($v['order']); // ordering is done by drag and drop (reorderItems)
        }
        if (! empty($config['toggle'])) {
            $v['is_active'] = $request->boolean('is_active', true);
        }

        // Process json text fields (convert newline-separated text into array)
        if (! empty($config['json'])) {
            foreach ($config['json'] as $jsonField) {
                if (isset($v[$jsonField]) && is_string($v[$jsonField])) {
                    $raw = trim($v[$jsonField]);
                    if (str_starts_with($raw, '[') && str_ends_with($raw, ']')) {
                        $decoded = json_decode($raw, true);
                        if (is_array($decoded)) {
                            $v[$jsonField] = $decoded;
                            continue;
                        }
                    }
                    $lines = array_values(array_filter(array_map('trim', explode("\n", $raw))));
                    $columns = $config['columns'][$jsonField] ?? null;
                    $v[$jsonField] = array_map(fn ($line) => $this->parseLine($line, $columns), $lines);
                }
            }
        }

        // Photos inside each row of a list (an activity's event photos): the upload
        // activities_photo[i][j] becomes activities[i].photos[j].image. Photos left without an
        // image (nothing uploaded, nothing stored) are dropped.
        foreach ($config['nested_images'] ?? [] as $field => $listKey) {
            if (! isset($v[$field]) || ! is_array($v[$field])) {
                continue;
            }
            foreach ($request->file($field.'_photo', []) as $i => $uploads) {
                foreach ((array) $uploads as $j => $upload) {
                    if (isset($v[$field][$i][$listKey][$j]) && is_array($v[$field][$i][$listKey][$j])) {
                        $v[$field][$i][$listKey][$j]['image'] = \App\Support\NoticeImage::store($upload, 'departments/activities')['path'];
                    }
                }
            }
            foreach ($v[$field] as $i => $row) {
                if (is_array($row) && isset($row[$listKey]) && is_array($row[$listKey])) {
                    $v[$field][$i][$listKey] = array_values(array_filter($row[$listKey], fn ($photo) => is_array($photo) && ! empty($photo['image'])));
                }
            }
        }

        // A card ({name, designation, ...} as JSON) with its own photo upload. Left alone when the
        // form doesn't send it; an empty card clears it.
        foreach ($config['cards'] ?? [] as $field => $shape) {
            if (! $request->has($field)) {
                unset($v[$field]);
                continue;
            }
            $sent = json_decode((string) $request->input($field), true);
            $sent = is_array($sent) ? $sent : [];
            // Cards saved before "current/former" existed had one `designation`.
            if (! empty($sent['designation']) && empty($sent['current_designation'])) {
                $sent['current_designation'] = $sent['designation'];
            }
            $card = [];
            foreach ($shape['keys'] as $key) {
                $value = trim((string) (is_scalar($sent[$key] ?? null) ? $sent[$key] : ''));
                $card[$key] = $value === '' ? null : $value;
            }
            foreach ($shape['lists'] ?? [] as $listKey => $columns) {
                $rows = [];
                foreach ((array) ($sent[$listKey] ?? []) as $sentRow) {
                    $row = [];
                    foreach ($columns as $column) {
                        $value = is_array($sentRow) ? trim((string) ($sentRow[$column] ?? '')) : '';
                        $row[$column] = $value === '' ? null : $value;
                    }
                    if (array_filter($row)) {
                        $rows[] = $row;
                    }
                }
                $card[$listKey] = $rows;
            }
            if ($request->hasFile($field.'_photo')) {
                $card['image'] = \App\Support\NoticeImage::store($request->file($field.'_photo'), 'departments/committee')['path'];
            }
            // The department line is pre-filled, so on its own it doesn't make a card.
            $filled = array_filter(\Illuminate\Support\Arr::except($card, ['department']), fn ($x) => is_array($x) ? $x !== [] : $x !== null);
            $v[$field] = $filled ? $card : null;
        }

        // A photo uploaded for row i of a list (committee_photo[i]) becomes that row's image.
        foreach ($config['row_images'] ?? [] as $field => $imageKey) {
            foreach ($request->file($field.'_photo', []) as $i => $upload) {
                if (isset($v[$field][$i]) && is_array($v[$field][$i])) {
                    $v[$field][$i][$imageKey] = \App\Support\NoticeImage::store($upload, 'departments/committee')['path'];
                }
            }
        }

        return $v;
    }

    /**
     * A lab team entry must point at one of this department's labs (and members);
     * picking a member fills the blanks with their name, designation, photo and contacts.
     */
    private function prepareLabPerson(Department $dept, array &$data, $existing = null): void
    {
        $labOk = \App\Models\DepartmentLaboratory::where('department_id', $dept->id)->whereKey($data['laboratory_id'])->exists();
        $member = empty($data['member_id']) ? null
            : \App\Models\DepartmentMember::where('department', $dept->slug)->find($data['member_id']);

        if (! $labOk || (! empty($data['member_id']) && ! $member)) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                $labOk ? 'member_id' : 'laboratory_id' => $labOk ? 'Pick a member of this department.' : 'Pick one of this department\'s laboratories.',
            ]);
        }

        $data['member_id'] = $member?->id;
        if ($member) {
            foreach (['name' => 'name', 'designation' => 'designation', 'phone' => 'phone', 'email' => 'email'] as $field => $source) {
                if (blank($data[$field] ?? null)) {
                    $data[$field] = $member->{$source};
                }
            }
            if (blank($data['photo'] ?? null) && blank($existing?->photo)) {
                $data['photo'] = $member->photo;
            }
        }
        if (blank($data['name'] ?? null)) {
            throw \Illuminate\Validation\ValidationException::withMessages(['name' => 'Enter a name, or pick a member of the department.']);
        }
    }

    /**
     * One line of a list field: a JSON object (as the editor shows existing
     * structured rows), "a | b | c" for fields with named columns, or plain text.
     */
    private function parseLine(string $line, ?array $columns): mixed
    {
        if (str_starts_with($line, '{')) {
            $decoded = json_decode($line, true);
            if (is_array($decoded)) {
                return $decoded;
            }
        }
        if ($columns === null) {
            return $line;
        }
        $parts = array_map('trim', explode('|', $line, count($columns)));
        $row = [];
        foreach ($columns as $i => $column) {
            $value = $parts[$i] ?? '';
            $row[$column] = $value === '' ? null : $value;
        }

        return $row;
    }

    /** Append uploaded images to a JSON list field (e.g. lab or gallery photos). */
    private function applyUploads(Request $request, array $config, array &$data): void
    {
        foreach ($config['uploads'] ?? [] as $field) {
            foreach ($request->file($field.'_upload', []) as $upload) {
                $data[$field] = array_values(array_merge(
                    $data[$field] ?? [],
                    ['/storage/'.$upload->store('departments', 'public')]
                ));
            }
        }
    }

    private function applyImage(Request $request, array $config, array &$data, $existing): void
    {
        if (empty($config['image'])) {
            return;
        }
        $f = $config['image'];
        if ($request->hasFile($f.'_file')) {
            $data[$f] = '/storage/'.$request->file($f.'_file')->store('departments', 'public');
        } elseif ($existing && blank($data[$f] ?? null)) {
            $data[$f] = $existing->{$f};
        }
    }

    private function applyFile(Request $request, array $config, array &$data, $existing): void
    {
        if (empty($config['file'])) {
            return;
        }
        $f = $config['file'];
        if ($request->hasFile($f.'_file')) {
            $data[$f] = '/storage/'.$request->file($f.'_file')->store('departments', 'public');
        } elseif ($existing) {
            $data[$f] = $existing->{$f};
        }
    }
}
