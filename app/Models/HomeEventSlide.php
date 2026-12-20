<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/** A home page "Important Events" slide (Admin > Home Page Events). */
class HomeEventSlide extends Model
{
    /** Badge colours for the category label (keep in sync with BADGE_CLASSES in VCMessage.tsx). */
    public const BADGE_COLORS = ['emerald', 'green', 'blue', 'indigo', 'slate', 'amber', 'rose', 'red'];

    protected $fillable = ['image', 'title', 'date_label', 'category', 'badge_color', 'description', 'link', 'order', 'is_active'];

    protected $casts = ['is_active' => 'boolean', 'order' => 'integer'];

    public function scopeShown(Builder $query): Builder
    {
        return $query->where('is_active', true)->orderBy('order')->orderBy('id');
    }
}
