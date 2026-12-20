<?php

namespace App\Http\Controllers;

use App\Models\LibraryEbook;
use Illuminate\Http\Request;
use Inertia\Inertia;

/** The public e-book catalogue: /facilities/library/e-books */
class LibraryEbookController extends Controller
{
    public function index(Request $request)
    {
        $filters = [
            'q' => mb_substr(trim((string) $request->query('q', '')), 0, 100),
            'publisher' => isset(LibraryEbook::PUBLISHERS[$request->query('publisher')]) ? (string) $request->query('publisher') : '',
            'subject' => mb_substr(trim((string) $request->query('subject', '')), 0, 255),
            'year' => ctype_digit((string) $request->query('year', '')) ? (string) $request->query('year') : '',
        ];

        $query = LibraryEbook::query();
        if ($filters['publisher'] !== '') {
            $query->where('publisher', $filters['publisher']);
        }
        if ($filters['subject'] !== '') {
            $query->where('subject', $filters['subject']);
        }
        if ($filters['year'] !== '') {
            $query->where('year', (int) $filters['year']);
        }
        // Every word must appear in the title, the author or the ISBN.
        foreach (array_slice(preg_split('/\s+/', $filters['q'], -1, PREG_SPLIT_NO_EMPTY), 0, 6) as $word) {
            $like = '%'.addcslashes($word, '%_\\').'%';
            $query->where(fn ($w) => $w->where('title', 'like', $like)->orWhere('author', 'like', $like)->orWhere('isbn', 'like', $like));
        }

        $books = $query->orderBy('title')->orderBy('id')
            ->paginate(24, ['id', 'publisher', 'isbn', 'title', 'author', 'year', 'edition', 'subject', 'pages', 'url'])
            ->withQueryString();

        // The subject list follows the chosen publisher (the two publishers name subjects differently).
        $subjects = LibraryEbook::query()
            ->when($filters['publisher'] !== '', fn ($q) => $q->where('publisher', $filters['publisher']))
            ->whereNotNull('subject')->distinct()->orderBy('subject')->pluck('subject');

        return Inertia::render('Facilities/EbookCatalogue', [
            'books' => $books,
            'filters' => $filters,
            'publishers' => LibraryEbook::PUBLISHERS,
            'counts' => LibraryEbook::query()->selectRaw('publisher, count(*) as total')->groupBy('publisher')->pluck('total', 'publisher'),
            'subjects' => $subjects,
            'years' => LibraryEbook::query()->whereNotNull('year')->distinct()->orderByDesc('year')->pluck('year'),
        ]);
    }
}
