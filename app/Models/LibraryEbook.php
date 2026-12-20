<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LibraryEbook extends Model
{
    /** Publisher key => name shown on the website. */
    public const PUBLISHERS = [
        'wiley' => 'Wiley',
        'taylor_francis' => 'Taylor & Francis',
    ];

    protected $fillable = ['publisher', 'isbn', 'title', 'author', 'year', 'edition', 'subject', 'pages', 'url'];

    protected $casts = ['year' => 'integer', 'pages' => 'integer'];
}
