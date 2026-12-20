<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Stores an uploaded notice photo on the public disk, scaled down to at most
 * MAX_SIDE pixels and re-encoded, so phone photos don't weigh several MB on
 * the website. Falls back to the original file if it can't be processed.
 */
class NoticeImage
{
    private const MAX_SIDE = 1600;

    private const JPEG_QUALITY = 82;

    /** @return array{path: string, extension: string, size: int} path is the public URL (/storage/...) */
    public static function store(UploadedFile $file, string $dir): array
    {
        $ext = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'jpg');

        $resized = self::resize($file->getRealPath(), $ext);
        if ($resized === null) {
            $stored = $file->store($dir, 'public');

            return ['path' => '/storage/'.$stored, 'extension' => $ext, 'size' => (int) $file->getSize()];
        }

        [$bytes, $outExt] = $resized;
        $name = $dir.'/'.Str::random(40).'.'.$outExt;
        Storage::disk('public')->put($name, $bytes);

        return ['path' => '/storage/'.$name, 'extension' => $outExt, 'size' => strlen($bytes)];
    }

    /** @return array{0: string, 1: string}|null [bytes, extension] */
    private static function resize(string $source, string $ext): ?array
    {
        if (! function_exists('imagecreatefromstring') || in_array($ext, ['gif', 'svg', 'webp'], true)) {
            return null; // keep animations, vectors, and formats this GD build can't write
        }

        try {
            $data = @file_get_contents($source);
            $img = $data !== false ? @imagecreatefromstring($data) : false;
            if (! $img) {
                return null;
            }

            $img = self::applyExifRotation($img, $source, $ext);
            $w = imagesx($img);
            $h = imagesy($img);
            $scale = min(1, self::MAX_SIDE / max($w, $h));
            if ($scale < 1) {
                $nw = (int) round($w * $scale);
                $nh = (int) round($h * $scale);
                $dst = imagecreatetruecolor($nw, $nh);
                if ($ext === 'png') {
                    imagealphablending($dst, false);
                    imagesavealpha($dst, true);
                }
                imagecopyresampled($dst, $img, 0, 0, 0, 0, $nw, $nh, $w, $h);
                imagedestroy($img);
                $img = $dst;
            }

            ob_start();
            if ($ext === 'png') {
                imagepng($img, null, 8);
                $outExt = 'png';
            } else {
                imageinterlace($img, true); // progressive JPEG
                imagejpeg($img, null, self::JPEG_QUALITY);
                $outExt = 'jpg';
            }
            $bytes = (string) ob_get_clean();
            imagedestroy($img);

            // Never make a file bigger than it was.
            return $bytes !== '' && ($scale < 1 || strlen($bytes) < (int) @filesize($source)) ? [$bytes, $outExt] : null;
        } catch (\Throwable) {
            return null;
        }
    }

    /** Phone photos are often stored sideways with an EXIF orientation flag. */
    private static function applyExifRotation(\GdImage $img, string $source, string $ext): \GdImage
    {
        if (! in_array($ext, ['jpg', 'jpeg'], true) || ! function_exists('exif_read_data')) {
            return $img;
        }
        $orientation = (int) (@exif_read_data($source)['Orientation'] ?? 1);
        $angle = [3 => 180, 6 => -90, 8 => 90][$orientation] ?? 0;

        return $angle ? (imagerotate($img, $angle, 0) ?: $img) : $img;
    }
}
