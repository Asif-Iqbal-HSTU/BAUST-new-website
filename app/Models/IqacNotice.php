<?php

namespace App\Models;

use App\Models\Concerns\HasIqacPage;
use Illuminate\Database\Eloquent\Model;

class IqacNotice extends Model
{
    use HasIqacPage;

    /** `text` is the notice's title. */
    protected $fillable = ['text', 'date_label', 'slug', 'body', 'image', 'attachment', 'order'];

    public function pageTitle(): string
    {
        return (string) $this->text;
    }
}
