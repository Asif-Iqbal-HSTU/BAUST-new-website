<?php

namespace App\Support;

use RuntimeException;
use XMLReader;
use ZipArchive;

/**
 * Reads the rows of the first worksheet of an .xlsx file (a zip of XML files),
 * streaming so a title list of tens of thousands of rows stays light on memory.
 * Cell values come back as strings, indexed by column (0 = A).
 */
class XlsxReader
{
    /** @return \Generator<int, array<int, string>> */
    public static function rows(string $path): \Generator
    {
        $zip = new ZipArchive;
        if ($zip->open($path) !== true) {
            throw new RuntimeException('This file is not a readable Excel (.xlsx) workbook.');
        }
        try {
            $sheet = self::firstSheetPath($zip);
            if ($sheet === null || $zip->locateName($sheet) === false) {
                throw new RuntimeException('No worksheet was found in this Excel file.');
            }
            $shared = self::sharedStrings($zip);
        } finally {
            $zip->close();
        }

        $reader = new XMLReader;
        if (! $reader->open('zip://'.$path.'#'.$sheet)) {
            throw new RuntimeException('The worksheet could not be read.');
        }
        try {
            $row = [];
            while ($reader->read()) {
                if ($reader->nodeType === XMLReader::ELEMENT && $reader->localName === 'row') {
                    $row = [];
                    if ($reader->isEmptyElement) {
                        continue;
                    }
                } elseif ($reader->nodeType === XMLReader::END_ELEMENT && $reader->localName === 'row') {
                    if ($row !== []) {
                        ksort($row);
                        yield $row;
                    }
                } elseif ($reader->nodeType === XMLReader::ELEMENT && $reader->localName === 'c') {
                    $column = self::columnIndex((string) $reader->getAttribute('r'), count($row));
                    $type = $reader->getAttribute('t');
                    if ($reader->isEmptyElement) {
                        continue;
                    }
                    $cell = simplexml_load_string($reader->readOuterXml());
                    if ($cell === false) {
                        continue;
                    }
                    if ($type === 's') {
                        $value = $shared[(int) $cell->v] ?? '';
                    } elseif ($type === 'inlineStr') {
                        $value = self::text($cell->is);
                    } else {
                        $value = (string) $cell->v;
                    }
                    if (trim($value) !== '') {
                        $row[$column] = trim($value);
                    }
                }
            }
        } finally {
            $reader->close();
        }
    }

    /** The workbook's first sheet, following its relationship to the worksheet file. */
    private static function firstSheetPath(ZipArchive $zip): ?string
    {
        $workbook = $zip->getFromName('xl/workbook.xml');
        $rels = $zip->getFromName('xl/_rels/workbook.xml.rels');
        if ($workbook !== false && $rels !== false && preg_match('/<sheet\b[^>]*\br:id="([^"]+)"/', $workbook, $m)
            && preg_match('/<Relationship\b[^>]*\bId="'.preg_quote($m[1], '/').'"[^>]*>/', $rels, $rel)
            && preg_match('/\bTarget="([^"]+)"/', $rel[0], $target)) {
            return str_starts_with($target[1], '/') ? ltrim($target[1], '/') : 'xl/'.$target[1];
        }

        return $zip->locateName('xl/worksheets/sheet1.xml') !== false ? 'xl/worksheets/sheet1.xml' : null;
    }

    /** @return array<int, string> */
    private static function sharedStrings(ZipArchive $zip): array
    {
        $xml = $zip->getFromName('xl/sharedStrings.xml');
        if ($xml === false) {
            return [];
        }
        $strings = [];
        $reader = new XMLReader;
        $reader->XML($xml);
        while ($reader->read()) {
            if ($reader->nodeType === XMLReader::ELEMENT && $reader->localName === 'si') {
                $si = simplexml_load_string($reader->readOuterXml());
                $strings[] = $si === false ? '' : self::text($si);
            }
        }
        $reader->close();

        return $strings;
    }

    /** The text of a string item: plain <t>, or rich text runs <r><t>; phonetic hints are skipped. */
    private static function text(?\SimpleXMLElement $node): string
    {
        if ($node === null) {
            return '';
        }
        $text = (string) $node->t;
        foreach ($node->r as $run) {
            $text .= (string) $run->t;
        }

        return $text;
    }

    /** "C7" -> 2. Cells without a reference follow the previous one. */
    private static function columnIndex(string $reference, int $fallback): int
    {
        if (! preg_match('/^[A-Z]+/', $reference, $m)) {
            return $fallback;
        }
        $index = 0;
        foreach (str_split($m[0]) as $letter) {
            $index = $index * 26 + (ord($letter) - 64);
        }

        return $index - 1;
    }
}
