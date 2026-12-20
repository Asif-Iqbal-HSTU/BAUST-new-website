<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\HomeEventSlide;
use App\Support\NoticeImage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** Home page "Important Events" slides (super admin and PRO; gate manage-home-events). */
class HomeEventSlideController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/HomeEvents/Index', [
            'slides' => HomeEventSlide::orderBy('order')->orderBy('id')->get(),
            'colors' => HomeEventSlide::BADGE_COLORS,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request, true);
        $data['image'] = NoticeImage::store($request->file('image_file'), 'home-events')['path'];
        $data['order'] = (int) HomeEventSlide::max('order') + 1;
        HomeEventSlide::create($data);

        return back()->with('success', 'Slide added.');
    }

    public function update(Request $request, HomeEventSlide $slide): RedirectResponse
    {
        $data = $this->validated($request, false);
        if ($request->hasFile('image_file')) {
            $this->deleteStored($slide->image);
            $data['image'] = NoticeImage::store($request->file('image_file'), 'home-events')['path'];
        }
        $slide->update($data);

        return back()->with('success', 'Slide saved.');
    }

    /** Show or hide a slide on the home page without deleting it. */
    public function toggle(HomeEventSlide $slide): RedirectResponse
    {
        $slide->update(['is_active' => ! $slide->is_active]);

        return back()->with('success', $slide->is_active ? 'Slide shown on the home page.' : 'Slide hidden from the home page.');
    }

    /** Drag-and-drop order: `ordered_ids` become order 0..n. */
    public function reorder(Request $request): RedirectResponse
    {
        $ids = $request->validate(['ordered_ids' => 'required|array', 'ordered_ids.*' => 'integer'])['ordered_ids'];
        DB::transaction(function () use ($ids) {
            foreach (array_values($ids) as $i => $id) {
                HomeEventSlide::whereKey($id)->update(['order' => $i]);
            }
        });

        return back()->with('success', 'Order updated.');
    }

    public function destroy(HomeEventSlide $slide): RedirectResponse
    {
        $this->deleteStored($slide->image);
        $slide->delete();

        return back()->with('success', 'Slide deleted.');
    }

    private function validated(Request $request, bool $creating): array
    {
        $v = $request->validate([
            'title' => 'required|string|max:255',
            'date_label' => 'nullable|string|max:100',
            'category' => 'nullable|string|max:100',
            'badge_color' => ['required', Rule::in(HomeEventSlide::BADGE_COLORS)],
            'description' => 'nullable|string|max:500',
            'link' => ['nullable', 'string', 'max:500', 'regex:#^(/|https?://)#i'],
            'is_active' => 'nullable|boolean',
            'image_file' => [$creating ? 'required' : 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:15360'],
        ], [
            'link.regex' => 'The link must be a page on this site (starting with /) or a full web address (https://…).',
            'image_file.required' => 'Please choose an image for the slide.',
        ]);
        unset($v['image_file']);
        $v['is_active'] = $request->boolean('is_active', true);

        return $v;
    }

    /** Uploaded images only; the original slides' images ship with the code in /images/sliders. */
    private function deleteStored(?string $path): void
    {
        if ($path && str_starts_with($path, '/storage/')) {
            Storage::disk('public')->delete(substr($path, strlen('/storage/')));
        }
    }
}
