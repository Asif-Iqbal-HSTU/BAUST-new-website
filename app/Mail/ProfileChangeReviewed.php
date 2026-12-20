<?php

namespace App\Mail;

use App\Models\ProfileChangeRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** To the person: their profile changes were approved (now live) or not. */
class ProfileChangeReviewed extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public ProfileChangeRequest $change, public string $profileLabel) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->change->status === 'approved'
            ? 'Your profile update is now live on the BAUST website'
            : 'Your profile update was not approved');
    }

    public function content(): Content
    {
        return new Content(view: 'mail.profile-change-reviewed', with: [
            'fields' => array_values(array_intersect_key(ProfileChangeRequest::LABELS, $this->change->proposed)),
            'profileUrl' => rtrim(config('app.url'), '/').'/my-profile',
            'logoUrl' => rtrim(config('app.url'), '/').'/images/logo.png',
        ]);
    }
}
