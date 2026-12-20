<?php

namespace App\Mail;

use App\Models\ProfileChangeRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** To focal points / office admins: someone changed their profile and it needs review. */
class ProfileChangeSubmitted extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public ProfileChangeRequest $change, public string $profileLabel) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "Profile update to review: {$this->change->user->name}");
    }

    public function content(): Content
    {
        return new Content(view: 'mail.profile-change-submitted', with: [
            'fields' => array_values(array_intersect_key(ProfileChangeRequest::LABELS, $this->change->proposed)),
            'reviewUrl' => rtrim(config('app.url'), '/').'/admin/profile-changes',
            'logoUrl' => rtrim(config('app.url'), '/').'/images/logo.png',
        ]);
    }
}
