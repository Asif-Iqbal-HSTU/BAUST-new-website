<?php
 
namespace App\Http\Controllers\Admin;
 
use App\Http\Controllers\Controller;
use App\Models\Department;
use App\Models\Notice;
use App\Models\NoticeFile;
use App\Support\NoticeImage;
use App\Models\NoticeCategory;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;

class NoticeController extends Controller
{
    public function index(Request $request)
    {
        $user = auth()->user();
        $query = Notice::query()->with('categories');

        if ($user->isDeptAdmin()) {
            $query->whereIn('department', $user->manageableDepartmentSlugs());
        } elseif ($user->isAdmissionAdmin()) {
            $query->whereNull('department')->inCategory('admission-notice');
        } elseif ($user->isPro()) {
            $query->where(function ($q) {
                $q->whereNull('department')->orWhere('department', '')->orWhereHas('categories', function ($c) {
                    $c->whereIn('slug', Notice::PR_CATEGORY_SLUGS);
                });
            });
            if ($request->query('department')) {
                $query->where('department', $request->query('department'));
            }
        } elseif ($request->query('department')) {
            $query->where('department', $request->query('department'));
        }

        if ($request->query('search')) {
            $query->where('title', 'like', '%' . $request->query('search') . '%');
        }

        $notices = $query->with('pressCoverages')->latest('published_at')->paginate(20)->withQueryString();

        return Inertia::render('Admin/Notices/Index', [
            'notices' => $notices,
            'filters' => $request->only(['department', 'search']),
            'departments' => Department::orderBy('name')->get(['slug', 'name', 'short_name']),
        ]);
    }

    /** Departments offered in the notice form: all, or the ones a focal point manages. */
    private function departmentOptions($user)
    {
        $query = Department::orderBy('name');
        if ($user->isDeptAdmin()) {
            $query->whereIn('slug', $user->manageableDepartmentSlugs());
        }

        return $query->get(['slug', 'name', 'short_name']);
    }

    public function create()
    {
        $user = auth()->user();

        return Inertia::render('Admin/Notices/Form', [
            'notice' => null,
            'categories' => NoticeCategory::when($user->isAdmissionAdmin(), fn ($q) => $q->where('slug', 'admission-notice'))->orderBy('order')->get(),
            'departments' => $this->departmentOptions($user),
            'prCategorySlugs' => Notice::PR_CATEGORY_SLUGS,
            'canPickDepartment' => $user->isSuperAdmin() || $user->isPro() || count($user->manageableDepartmentSlugs()) > 1,
        ]);
    }
 
    public function store(Request $request)
    {
        $user = auth()->user();

        $rules = [
            'title' => 'required|string|max:255',
            'content' => 'nullable|string',
            'excerpt' => 'nullable|string',
            'is_pinned' => 'boolean',
            'is_active' => 'boolean',
            'published_at' => 'required|date',
            'category_ids' => 'nullable|array',
            'category_ids.*' => 'exists:notice_categories,id',
            'attachment_file' => 'nullable|file|max:10240', // 10MB
            'attachment_url' => 'nullable|string',
            // More documents and a photo gallery (with captions), besides the main attachment
            'new_documents' => 'nullable|array|max:50',
            'new_documents.*.file' => 'required|file|max:20480|mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,odt,ods,odp,csv,txt,rtf,zip,jpg,jpeg,png',
            'new_documents.*.name' => 'nullable|string|max:255',
            'new_photos' => 'nullable|array|max:50',
            'new_photos.*.file' => 'required|image|mimes:jpg,jpeg,png,gif,webp|max:15360',
            'new_photos.*.caption' => 'nullable|string|max:2000',
            'files' => 'nullable|array',
            'files.*.id' => 'required|integer',
            'files.*.name' => 'nullable|string|max:255',
            'files.*.caption' => 'nullable|string|max:2000',
            'files.*.remove' => 'nullable|boolean',
            'coverages' => 'nullable|array',
            'coverages.*.newspaper_name' => 'required_with:coverages|string|max:255',
            'coverages.*.url' => 'nullable|string|max:2048',
            'coverages.*.clipping_file' => 'nullable|file|max:10240',
            'coverages.*.existing_clipping_file' => 'nullable|string|max:500',
            'coverages.*.published_date' => 'nullable|date',
            'coverages.*.hardcopy_archive_page' => 'nullable|string|max:50',
            'coverages.*.remarks' => 'nullable|string',
            'location' => 'nullable|string|max:255',
            'chief_guest' => 'nullable|string|max:255',
            'special_guests' => 'nullable|string|max:255',
            'chairperson' => 'nullable|string|max:255',
            'press_release_no' => 'nullable|string|max:100|unique:notices,press_release_no',
        ];

        if ($user->isSuperAdmin() || $user->isPro()) {
            $rules['department'] = 'nullable|exists:departments,slug';
        }

        $validated = $request->validate($rules);

        if ($user->isAdmissionAdmin()) {
            // The Admission admin publishes university-wide Admission Notices only.
            $validated['category_ids'] = [NoticeCategory::where('slug', 'admission-notice')->value('id')];
            $validated['department'] = null;
        }

        if ($user->isPro() && !empty($validated['department'])) {
            $picksPrCategory = collect($validated['category_ids'] ?? [])
                ->intersect(NoticeCategory::whereIn('slug', Notice::PR_CATEGORY_SLUGS)->pluck('id'))
                ->isNotEmpty();

            if (!$picksPrCategory) {
                return back()->withErrors([
                    'category_ids' => 'Pick a News & Events / Upcoming Events / Achievements / Conferences category when scoping to a department.',
                ])->withInput();
            }
        }

        $data = $validated;
        unset($data['category_ids'], $data['attachment_file'], $data['attachment_url'], $data['coverages'], $data['new_documents'], $data['new_photos'], $data['files']);

        if ($user->isDeptAdmin()) {
            // Their department or a program of their faculty (e.g. MBA); never university-wide.
            $picked = $request->input('department');
            $data['department'] = in_array($picked, $user->manageableDepartmentSlugs(), true) ? $picked : $user->department;
        } elseif (($user->isSuperAdmin() || $user->isPro()) && empty($data['department'])) {
            $data['department'] = null;
        }

        // Auto generate slug
        $slugBase = Str::slug($validated['title']);
        $slug = $slugBase;
        $count = 1;
        while (Notice::where('slug', $slug)->exists()) {
            $slug = $slugBase . '-' . $count;
            $count++;
        }
        $data['slug'] = $slug;

        // Handle attachment
        if ($request->hasFile('attachment_file')) {
            $file = $request->file('attachment_file');
            $path = $file->store('notices', 'public');
            $data['attachment'] = '/storage/' . $path;
            $data['attachment_type'] = $file->getClientOriginalExtension();
        } elseif ($request->filled('attachment_url')) {
            $data['attachment'] = $validated['attachment_url'];
            $data['attachment_type'] = pathinfo($validated['attachment_url'], PATHINFO_EXTENSION) ?: 'url';
        }

        $data['author'] = $user->name;

        $notice = Notice::create($data);

        if (!empty($validated['category_ids'])) {
            $notice->categories()->sync($validated['category_ids']);
        }

        $this->syncCoverages($notice, $validated['coverages'] ?? []);
        $this->syncFiles($notice, $request);

        return redirect()->route('admin.notices.index')->with('success', 'Notice created successfully.');
    }

    /**
     * Additional documents and captioned photos: edits to existing ones (name, caption,
     * order, removal) come in `files`, new uploads in `new_documents` / `new_photos`.
     * Photos are resized on upload (NoticeImage).
     */
    private function syncFiles(Notice $notice, Request $request): void
    {
        $existing = $notice->files()->get()->keyBy('id');
        $order = ['document' => 0, 'photo' => 0];

        foreach ((array) $request->input('files', []) as $row) {
            $file = $existing->get((int) ($row['id'] ?? 0));
            if (! $file) {
                continue; // not this notice's file
            }
            if (filter_var($row['remove'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
                $this->deleteStored($file->path);
                $file->delete();
                continue;
            }
            $file->update([
                'name' => $file->kind === NoticeFile::DOCUMENT ? (trim((string) ($row['name'] ?? '')) ?: $file->name) : $file->name,
                'caption' => $file->kind === NoticeFile::PHOTO ? (trim((string) ($row['caption'] ?? '')) ?: null) : null,
                'order' => $order[$file->kind]++,
            ]);
        }
        // Files the form didn't mention keep their place after the ones it did.
        foreach ($existing->whereNotIn('id', collect($request->input('files', []))->pluck('id')->map(fn ($id) => (int) $id)) as $file) {
            if ($file->exists) {
                $file->update(['order' => $order[$file->kind]++]);
            }
        }

        foreach ((array) $request->file('new_documents', []) as $i => $upload) {
            $upload = $upload['file'] ?? null;
            if (! $upload instanceof \Illuminate\Http\UploadedFile) {
                continue;
            }
            $original = pathinfo($upload->getClientOriginalName(), PATHINFO_FILENAME);
            $notice->files()->create([
                'kind' => NoticeFile::DOCUMENT,
                'path' => '/storage/'.$upload->store('notices/files', 'public'),
                'name' => trim((string) $request->input("new_documents.{$i}.name", '')) ?: $original,
                'extension' => strtolower($upload->getClientOriginalExtension()),
                'size' => $upload->getSize(),
                'order' => $order['document']++,
            ]);
        }

        foreach ((array) $request->file('new_photos', []) as $i => $upload) {
            $upload = $upload['file'] ?? null;
            if (! $upload instanceof \Illuminate\Http\UploadedFile) {
                continue;
            }
            $stored = NoticeImage::store($upload, 'notices/photos');
            $notice->files()->create([
                'kind' => NoticeFile::PHOTO,
                'path' => $stored['path'],
                'name' => $upload->getClientOriginalName(),
                'caption' => trim((string) $request->input("new_photos.{$i}.caption", '')) ?: null,
                'extension' => $stored['extension'],
                'size' => $stored['size'],
                'order' => $order['photo']++,
            ]);
        }
    }

    /** An image placed inside the notice text by the editor's Insert image button. */
    public function uploadEditorImage(Request $request)
    {
        abort_unless($request->user()?->can('manage-notices'), 403);
        $request->validate(['image' => 'required|image|mimes:jpg,jpeg,png,gif,webp|max:15360']);

        return response()->json(['url' => NoticeImage::store($request->file('image'), 'notices/inline')['path']]);
    }

    private function deleteStored(?string $path): void
    {
        if ($path && str_starts_with($path, '/storage/')) {
            Storage::disk('public')->delete(substr($path, strlen('/storage/')));
        }
    }

    /**
     * Replace a notice's press coverage entries with the submitted list.
     * Existing clipping files are removed from disk before the row is dropped.
     */
    private function syncCoverages(Notice $notice, array $coverages): void
    {
        // Clippings this notice already has. A row that comes back with its
        // `existing_clipping_file` keeps that file; only clippings that are replaced
        // or whose row was removed are deleted from disk.
        $oldClippings = $notice->pressCoverages()->pluck('clipping_file')->filter()->all();
        $kept = [];
        $notice->pressCoverages()->delete();

        foreach (array_values($coverages) as $i => $coverage) {
            $hasFile = isset($coverage['clipping_file']) && $coverage['clipping_file'] instanceof \Illuminate\Http\UploadedFile;
            $existingClip = $coverage['existing_clipping_file'] ?? null;
            $existingClip = $existingClip && in_array($existingClip, $oldClippings, true) ? $existingClip : null;

            if (empty($coverage['newspaper_name']) || (empty($coverage['url']) && !$hasFile && !$existingClip)) {
                continue;
            }

            $clippingPath = $existingClip;
            if ($hasFile) {
                $clippingPath = '/storage/' . $coverage['clipping_file']->store('press-coverage', 'public');
            } elseif ($existingClip) {
                $kept[] = $existingClip;
            }

            $notice->pressCoverages()->create([
                'newspaper_name' => $coverage['newspaper_name'],
                'url' => $coverage['url'] ?? null,
                'clipping_file' => $clippingPath,
                'published_date' => $coverage['published_date'] ?? null,
                'hardcopy_archive_page' => $coverage['hardcopy_archive_page'] ?? null,
                'remarks' => $coverage['remarks'] ?? null,
                'order' => $i,
            ]);
        }

        foreach (array_diff($oldClippings, $kept) as $removed) {
            $this->deleteStored($removed);
        }
    }
 
    public function edit(Notice $notice)
    {
        $user = auth()->user();

        if (!$user->canManageNotice($notice)) {
            abort(403, 'Unauthorized action.');
        }

        return Inertia::render('Admin/Notices/Form', [
            'notice' => $notice->load(['categories', 'pressCoverages', 'files']),
            'categories' => NoticeCategory::when($user->isAdmissionAdmin(), fn ($q) => $q->where('slug', 'admission-notice'))->orderBy('order')->get(),
            'departments' => $this->departmentOptions($user),
            'prCategorySlugs' => Notice::PR_CATEGORY_SLUGS,
            'canPickDepartment' => $user->isSuperAdmin() || $user->isPro() || count($user->manageableDepartmentSlugs()) > 1,
        ]);
    }

    public function update(Request $request, Notice $notice)
    {
        $user = auth()->user();

        if (!$user->canManageNotice($notice)) {
            abort(403, 'Unauthorized action.');
        }

        $rules = [
            'title' => 'required|string|max:255',
            'content' => 'nullable|string',
            'excerpt' => 'nullable|string',
            'is_pinned' => 'boolean',
            'is_active' => 'boolean',
            'published_at' => 'required|date',
            'category_ids' => 'nullable|array',
            'category_ids.*' => 'exists:notice_categories,id',
            'attachment_file' => 'nullable|file|max:10240',
            'attachment_url' => 'nullable|string',
            // More documents and a photo gallery (with captions), besides the main attachment
            'new_documents' => 'nullable|array|max:50',
            'new_documents.*.file' => 'required|file|max:20480|mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,odt,ods,odp,csv,txt,rtf,zip,jpg,jpeg,png',
            'new_documents.*.name' => 'nullable|string|max:255',
            'new_photos' => 'nullable|array|max:50',
            'new_photos.*.file' => 'required|image|mimes:jpg,jpeg,png,gif,webp|max:15360',
            'new_photos.*.caption' => 'nullable|string|max:2000',
            'files' => 'nullable|array',
            'files.*.id' => 'required|integer',
            'files.*.name' => 'nullable|string|max:255',
            'files.*.caption' => 'nullable|string|max:2000',
            'files.*.remove' => 'nullable|boolean',
            'coverages' => 'nullable|array',
            'coverages.*.newspaper_name' => 'required_with:coverages|string|max:255',
            'coverages.*.url' => 'nullable|string|max:2048',
            'coverages.*.clipping_file' => 'nullable|file|max:10240',
            'coverages.*.existing_clipping_file' => 'nullable|string|max:500',
            'coverages.*.published_date' => 'nullable|date',
            'coverages.*.hardcopy_archive_page' => 'nullable|string|max:50',
            'coverages.*.remarks' => 'nullable|string',
            'location' => 'nullable|string|max:255',
            'chief_guest' => 'nullable|string|max:255',
            'special_guests' => 'nullable|string|max:255',
            'chairperson' => 'nullable|string|max:255',
            'press_release_no' => 'nullable|string|max:100|unique:notices,press_release_no,' . $notice->id,
        ];

        if ($user->isSuperAdmin() || $user->isPro()) {
            $rules['department'] = 'nullable|exists:departments,slug';
        }

        $validated = $request->validate($rules);

        if ($user->isAdmissionAdmin()) {
            // The Admission admin publishes university-wide Admission Notices only.
            $validated['category_ids'] = [NoticeCategory::where('slug', 'admission-notice')->value('id')];
            $validated['department'] = null;
        }

        if ($user->isPro() && !empty($validated['department'])) {
            $picksPrCategory = collect($validated['category_ids'] ?? [])
                ->intersect(NoticeCategory::whereIn('slug', Notice::PR_CATEGORY_SLUGS)->pluck('id'))
                ->isNotEmpty();

            if (!$picksPrCategory) {
                return back()->withErrors([
                    'category_ids' => 'Pick a News & Events / Upcoming Events / Achievements / Conferences category when scoping to a department.',
                ])->withInput();
            }
        }

        $data = $validated;
        unset($data['category_ids'], $data['attachment_file'], $data['attachment_url'], $data['coverages'], $data['new_documents'], $data['new_photos'], $data['files']);

        if ($user->isDeptAdmin()) {
            // Their department or a program of their faculty (e.g. MBA); never university-wide.
            $picked = $request->input('department');
            $data['department'] = in_array($picked, $user->manageableDepartmentSlugs(), true) ? $picked : $user->department;
        } elseif (($user->isSuperAdmin() || $user->isPro()) && empty($data['department'])) {
            $data['department'] = null;
        }

        // Regenerate slug if title changes
        if ($validated['title'] !== $notice->title) {
            $slugBase = Str::slug($validated['title']);
            $slug = $slugBase;
            $count = 1;
            while (Notice::where('slug', $slug)->where('id', '!=', $notice->id)->exists()) {
                $slug = $slugBase . '-' . $count;
                $count++;
            }
            $data['slug'] = $slug;
        }
 
        // Handle attachment
        if ($request->hasFile('attachment_file')) {
            // Delete old custom attachment if exists
            if ($notice->attachment && str_starts_with($notice->attachment, '/storage/')) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $notice->attachment));
            }
            $file = $request->file('attachment_file');
            $path = $file->store('notices', 'public');
            $data['attachment'] = '/storage/' . $path;
            $data['attachment_type'] = $file->getClientOriginalExtension();
        } elseif ($request->filled('attachment_url')) {
            $data['attachment'] = $validated['attachment_url'];
            $data['attachment_type'] = pathinfo($validated['attachment_url'], PATHINFO_EXTENSION) ?: 'url';
        } elseif ($request->boolean('clear_attachment')) {
            if ($notice->attachment && str_starts_with($notice->attachment, '/storage/')) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $notice->attachment));
            }
            $data['attachment'] = null;
            $data['attachment_type'] = null;
        }
 
        $notice->update($data);

        $notice->categories()->sync($validated['category_ids'] ?? []);
        $this->syncCoverages($notice, $validated['coverages'] ?? []);
        $this->syncFiles($notice, $request);

        return redirect()->route('admin.notices.index')->with('success', 'Notice updated successfully.');
    }

    /**
     * Press Release Archive Register (policy §4.1): serial, date, title,
     * number of media that published it, media names, publication dates,
     * hardcopy archive page, and preservation remarks.
     */
    public function archiveRegister(Request $request)
    {
        $user = auth()->user();
        abort_unless($user->isSuperAdmin() || $user->isPro(), 403);

        $query = Notice::query()->with('pressCoverages')->has('pressCoverages');

        if ($request->query('search')) {
            $query->where('title', 'like', '%' . $request->query('search') . '%');
        }

        $entries = $query->latest('published_at')->paginate(25)->withQueryString();

        return Inertia::render('Admin/Notices/ArchiveRegister', [
            'entries' => $entries,
            'filters' => $request->only(['search']),
        ]);
    }

    public function destroy(Notice $notice)
    {
        $user = auth()->user();

        if (!$user->canManageNotice($notice)) {
            abort(403, 'Unauthorized action.');
        }
 
        if ($notice->attachment && str_starts_with($notice->attachment, '/storage/')) {
            Storage::disk('public')->delete(str_replace('/storage/', '', $notice->attachment));
        }
 
        foreach ($notice->files as $file) {
            $this->deleteStored($file->path);
        }
        $notice->categories()->detach();
        $notice->delete();
 
        return redirect()->route('admin.notices.index')->with('success', 'Notice deleted successfully.');
    }
}
