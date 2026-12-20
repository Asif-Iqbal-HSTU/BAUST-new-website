<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A document or captioned photo attached to a notice (besides its main attachment). */
class NoticeFile extends Model
{
    public const DOCUMENT = 'document';

    public const PHOTO = 'photo';

    protected $fillable = ['notice_id', 'kind', 'path', 'name', 'caption', 'extension', 'size', 'order'];

    protected $casts = ['size' => 'integer', 'order' => 'integer'];

    public function notice(): BelongsTo
    {
        return $this->belongsTo(Notice::class);
    }
}
