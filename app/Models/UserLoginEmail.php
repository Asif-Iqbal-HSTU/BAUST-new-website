<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One email address that logs in to a user's account (a person may have several). */
class UserLoginEmail extends Model
{
    protected $fillable = ['user_id', 'email', 'credentials_sent_at'];

    protected $casts = ['credentials_sent_at' => 'datetime'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Lower-cased, trimmed form used for storing and looking up addresses. */
    public static function normalize(?string $email): string
    {
        return strtolower(trim((string) $email));
    }
}
