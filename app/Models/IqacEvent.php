<?php

namespace App\Models;

use App\Models\Concerns\HasIqacPage;
use Illuminate\Database\Eloquent\Model;

class IqacEvent extends Model
{
    use HasIqacPage;

    protected $fillable = ['date_label', 'title', 'slug', 'body', 'image', 'photos', 'attachment', 'order'];

    /** photos: the gallery shown below the details, besides the cover image. */
    protected $casts = ['photos' => 'array'];

    public function pageTitle(): string
    {
        return (string) $this->title;
    }
}
