Dear {{ $name }},

You now have your own login on the BAUST website (baust.edu.bd). With it you can keep your profile up to date yourself: photo, contact details, education, research, publications and more.
@if (count($profiles))

Profile{{ count($profiles) > 1 ? 's' : '' }} you can edit:
@foreach ($profiles as $p)
- {{ $p }}
@endforeach
@endif

YOUR LOGIN DETAILS
Login page: {{ $loginUrl }}
Email:      {{ $recipient }}
Password:   {{ $password }}
@if (count($loginEmails) > 1)

You can log in with any of these addresses, all with the same password:
@foreach ($loginEmails as $e)
- {{ $e }}
@endforeach
@endif

1. Open the login page and sign in with the email and password above.
2. You land on "My Profile". Update your details and press Save.
3. We recommend changing this password under Settings > Password.

Keep this password private. This login can only edit your own profile.
Questions? Reply to this email or write to {{ config('mail.from.address') }}.

BAUST, Saidpur Cantonment, Nilphamari — https://baust.edu.bd
