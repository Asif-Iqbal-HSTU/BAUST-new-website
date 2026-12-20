<?php

namespace App\Console\Commands;

use App\Models\LibraryEbook;
use App\Support\EbookImporter;
use Illuminate\Console\Command;

class ImportLibraryEbooks extends Command
{
    protected $signature = 'library:import-ebooks {publisher : wiley or taylor_francis} {file : Path to the publisher title list (.xlsx)}';

    protected $description = "Replace one publisher's e-books in the library catalogue with the titles in an Excel title list";

    public function handle(): int
    {
        $publisher = (string) $this->argument('publisher');
        $file = (string) $this->argument('file');
        if (! isset(LibraryEbook::PUBLISHERS[$publisher])) {
            $this->error('Publisher must be one of: '.implode(', ', array_keys(LibraryEbook::PUBLISHERS)));

            return self::FAILURE;
        }
        if (! is_file($file)) {
            $this->error("File not found: {$file}");

            return self::FAILURE;
        }
        try {
            $result = EbookImporter::import($publisher, $file);
        } catch (\RuntimeException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }
        $this->info(LibraryEbook::PUBLISHERS[$publisher].": {$result['imported']} books imported, {$result['skipped']} rows without a title skipped.");

        return self::SUCCESS;
    }
}
