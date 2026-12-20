<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\LibraryEbook;
use App\Support\EbookImporter;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/** Admin: replace a publisher's e-book list by uploading its Excel title list. */
class LibraryEbookController extends Controller
{
    public function index()
    {
        $stats = LibraryEbook::query()->selectRaw('publisher, count(*) as total, max(updated_at) as updated_at')->groupBy('publisher')->get()->keyBy('publisher');

        return Inertia::render('Admin/LibraryEbooks/Index', [
            'publishers' => collect(LibraryEbook::PUBLISHERS)->map(fn ($name, $key) => [
                'key' => $key,
                'name' => $name,
                'total' => (int) ($stats[$key]->total ?? 0),
                'updated_at' => $stats[$key]->updated_at ?? null,
            ])->values(),
        ]);
    }

    public function import(Request $request)
    {
        $data = $request->validate([
            'publisher' => ['required', Rule::in(array_keys(LibraryEbook::PUBLISHERS))],
            'file' => 'required|file|max:20480|extensions:xlsx',
        ], ['file.extensions' => 'Upload the Excel file as .xlsx (in Excel: File > Save As > Excel Workbook).']);

        @set_time_limit(180);
        try {
            $result = EbookImporter::import($data['publisher'], $request->file('file')->getRealPath());
        } catch (\RuntimeException $e) {
            throw ValidationException::withMessages(['file' => $e->getMessage()]);
        }

        return back()->with('success', LibraryEbook::PUBLISHERS[$data['publisher']].": {$result['imported']} books imported.");
    }

    public function destroy(string $publisher)
    {
        abort_unless(isset(LibraryEbook::PUBLISHERS[$publisher]), 404);
        LibraryEbook::where('publisher', $publisher)->delete();

        return back()->with('success', LibraryEbook::PUBLISHERS[$publisher].' list removed.');
    }
}
