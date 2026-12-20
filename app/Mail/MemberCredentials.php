<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** A person's login for editing their own profile on the BAUST website. */
class MemberCredentials extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * @param  list<string>  $loginEmails  every address that logs in to the account
     * @param  list<string>  $profiles  e.g. "Lecturer, Department of CSE"
     */
    public function __construct(
        public string $name,
        public string $recipient,
        public array $loginEmails,
        public string $password,
        public array $profiles = [],
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Your BAUST website login — edit your own profile',
            replyTo: [new Address(config('mail.from.address'), 'BAUST Website')],
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.member-credentials',
            text: 'mail.member-credentials-text',
            with: [
                'loginUrl' => rtrim(config('app.url'), '/').'/login',
                'profileUrl' => rtrim(config('app.url'), '/').'/my-profile',
                'logoUrl' => rtrim(config('app.url'), '/').'/images/logo.png',
            ],
        );
    }
}
