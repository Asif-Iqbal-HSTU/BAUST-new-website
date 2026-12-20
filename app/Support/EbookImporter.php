<?php

namespace App\Support;

use App\Models\LibraryEbook;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Replaces one publisher's e-books with the titles in a publisher title list (.xlsx).
 * The header row is found by its "ISBN" column, and columns are matched by name, so
 * both the Wiley and the Taylor & Francis layouts (and reordered columns) are read.
 */
class EbookImporter
{
    /** Field => pattern its column heading matches; the first matching column wins. */
    private const COLUMNS = [
        'isbn' => '/isbn/i',
        'author' => '/author|editor/i',
        'title' => '/^title$|name of|book title|^title\b/i',
        'year' => '/year/i',
        'edition' => '/edition/i',
        'subject' => '/^subjects?$|subject group|^subject\b/i',
        'pages' => '/page/i',
        'url' => '/hyperlink|\burl\b|link/i',
    ];

    /** @return array{imported: int, skipped: int} */
    public static function import(string $publisher, string $path): array
    {
        if (! isset(LibraryEbook::PUBLISHERS[$publisher])) {
            throw new RuntimeException('Unknown publisher.');
        }

        $map = null;
        $books = [];
        $skipped = 0;
        $now = now();
        foreach (XlsxReader::rows($path) as $row) {
            if ($map === null) {
                // Title lines ("Book List", "Publisher: ...") come before the headings.
                $map = self::headerMap($row);
                continue;
            }
            $get = fn (string $field) => isset($map[$field]) ? trim((string) ($row[$map[$field]] ?? '')) : '';
            $title = rtrim($get('title'), " :\t");
            if ($title === '') {
                $skipped++;
                continue;
            }
            $url = $get('url');
            $year = (int) $get('year');
            $pages = (int) $get('pages');
            $books[] = [
                'publisher' => $publisher,
                'isbn' => mb_substr(preg_replace('/\.0+$/', '', $get('isbn')), 0, 20) ?: null,
                'title' => mb_substr($title, 0, 600),
                'author' => mb_substr($get('author'), 0, 600) ?: null,
                'year' => $year >= 1800 && $year <= 2200 ? $year : null,
                'edition' => mb_substr($get('edition'), 0, 60) ?: null,
                'subject' => mb_substr($get('subject'), 0, 255) ?: null,
                'pages' => $pages > 0 && $pages < 100000 ? $pages : null,
                'url' => preg_match('/^https?:\/\//i', $url) ? mb_substr($url, 0, 1000) : null,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        if ($map === null) {
            throw new RuntimeException('No heading row with an "ISBN" and a "Title" column was found in this file.');
        }
        if ($books === []) {
            throw new RuntimeException('No books were found under the headings in this file.');
        }

        DB::transaction(function () use ($publisher, $books) {
            LibraryEbook::where('publisher', $publisher)->delete();
            foreach (array_chunk($books, 500) as $chunk) {
                LibraryEbook::insert($chunk);
            }
        });

        return ['imported' => count($books), 'skipped' => $skipped];
    }

    /** Column positions by field, or null when this row is not the heading row. */
    private static function headerMap(array $row): ?array
    {
        $map = [];
        foreach (self::COLUMNS as $field => $pattern) {
            foreach ($row as $index => $heading) {
                if (! in_array($index, $map, true) && preg_match($pattern, trim((string) $heading))) {
                    $map[$field] = $index;
                    break;
                }
            }
        }

        return isset($map['isbn'], $map['title']) ? $map : null;
    }
}
