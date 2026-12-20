<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Your BAUST website login</title>
</head>
<body style="margin:0;padding:0;background:#eef5f0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your personal login to keep your profile on baust.edu.bd up to date.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef5f0;padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 8px 30px rgba(6,78,59,0.10);">

    {{-- Header --}}
    <tr><td style="background:#064e3b;background-image:linear-gradient(135deg,#064e3b 0%,#047857 100%);padding:28px 32px;" align="left">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td style="background:#ffffff;border-radius:12px;padding:6px;" valign="middle">
                <img src="{{ $logoUrl }}" width="48" height="48" alt="BAUST" style="display:block;border:0;">
            </td>
            <td style="padding-left:14px;" valign="middle">
                <div style="color:#a7f3d0;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">BAUST Website</div>
                <div style="color:#ffffff;font-size:17px;font-weight:700;line-height:1.3;">Bangladesh Army University of<br>Science and Technology, Saidpur</div>
            </td>
        </tr></table>
    </td></tr>
    <tr><td style="height:4px;background:#34d399;line-height:4px;font-size:0;">&nbsp;</td></tr>

    {{-- Body --}}
    <tr><td style="padding:32px 32px 8px;">
        <h1 style="margin:0 0 6px;font-size:22px;color:#064e3b;">Dear {{ $name }},</h1>
        <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#374151;">
            You now have your own login on the BAUST website. With it you can keep your profile on
            <a href="https://baust.edu.bd" style="color:#047857;font-weight:600;text-decoration:none;">baust.edu.bd</a>
            up to date yourself — your photo, contact details, education, research, publications and more.
        </p>
        @if (count($profiles))
            <p style="margin:0 0 6px;font-size:13px;color:#6b7280;">Profile{{ count($profiles) > 1 ? 's' : '' }} you can edit:</p>
            <ul style="margin:0 0 14px;padding-left:20px;font-size:14px;line-height:1.6;color:#374151;">
                @foreach ($profiles as $p)<li>{{ $p }}</li>@endforeach
            </ul>
        @endif
    </td></tr>

    {{-- Credentials card --}}
    <tr><td style="padding:0 32px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:14px;">
            <tr><td style="padding:20px 22px;">
                <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#047857;margin-bottom:12px;">Your login details</div>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
                    <tr>
                        <td style="padding:6px 0;color:#6b7280;width:120px;" valign="top">Login page</td>
                        <td style="padding:6px 0;"><a href="{{ $loginUrl }}" style="color:#047857;font-weight:600;text-decoration:none;">{{ $loginUrl }}</a></td>
                    </tr>
                    <tr>
                        <td style="padding:6px 0;color:#6b7280;" valign="top">Email</td>
                        <td style="padding:6px 0;font-weight:600;color:#111827;word-break:break-all;">{{ $recipient }}</td>
                    </tr>
                    <tr>
                        <td style="padding:6px 0;color:#6b7280;" valign="top">Password</td>
                        <td style="padding:6px 0;">
                            <span style="display:inline-block;font-family:Consolas,'Courier New',monospace;font-size:18px;font-weight:700;letter-spacing:2px;color:#064e3b;background:#ffffff;border:1px dashed #34d399;border-radius:8px;padding:6px 12px;">{{ $password }}</span>
                        </td>
                    </tr>
                </table>
                @if (count($loginEmails) > 1)
                    <p style="margin:12px 0 0;font-size:13px;line-height:1.55;color:#4b5563;">
                        You can log in with <strong>any</strong> of your email addresses on the website, all with this same password:
                        @foreach ($loginEmails as $e)<br><span style="color:#111827;">&bull; {{ $e }}</span>@endforeach
                    </p>
                @endif
            </td></tr>
        </table>
    </td></tr>

    {{-- Button --}}
    <tr><td align="center" style="padding:26px 32px 6px;">
        <a href="{{ $loginUrl }}" style="display:inline-block;background:#047857;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;padding:13px 30px;border-radius:999px;">Log in and edit my profile &rarr;</a>
    </td></tr>

    {{-- Steps --}}
    <tr><td style="padding:22px 32px 6px;">
        <div style="font-size:14px;font-weight:700;color:#064e3b;margin-bottom:8px;">How it works</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.55;color:#374151;">
            <tr><td width="28" valign="top" style="padding:4px 0;"><span style="display:inline-block;width:20px;height:20px;border-radius:50%;background:#d1fae5;color:#047857;font-size:12px;font-weight:700;text-align:center;line-height:20px;">1</span></td>
                <td style="padding:4px 0;">Open the login page and sign in with the email and password above.</td></tr>
            <tr><td width="28" valign="top" style="padding:4px 0;"><span style="display:inline-block;width:20px;height:20px;border-radius:50%;background:#d1fae5;color:#047857;font-size:12px;font-weight:700;text-align:center;line-height:20px;">2</span></td>
                <td style="padding:4px 0;">You land on <strong>My Profile</strong>. Update your details and press <strong>Save</strong> — changes appear on the website straight away.</td></tr>
            <tr><td width="28" valign="top" style="padding:4px 0;"><span style="display:inline-block;width:20px;height:20px;border-radius:50%;background:#d1fae5;color:#047857;font-size:12px;font-weight:700;text-align:center;line-height:20px;">3</span></td>
                <td style="padding:4px 0;">We recommend changing this password to one of your own under <strong>Settings &rarr; Password</strong>.</td></tr>
        </table>
    </td></tr>

    {{-- Security note --}}
    <tr><td style="padding:18px 32px 30px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;">
            <tr><td style="padding:12px 16px;font-size:12.5px;line-height:1.55;color:#92400e;">
                <strong>Keep this password private.</strong> This login can only edit your own profile. BAUST will never ask you for your password.
                If you did not expect this email or need help, reply to this message or write to
                <a href="mailto:{{ config('mail.from.address') }}" style="color:#92400e;">{{ config('mail.from.address') }}</a>.
            </td></tr>
        </table>
    </td></tr>

    {{-- Footer --}}
    <tr><td style="background:#f8faf9;border-top:1px solid #e5efe9;padding:18px 32px;font-size:12px;line-height:1.6;color:#6b7280;" align="center">
        Bangladesh Army University of Science and Technology (BAUST), Saidpur Cantonment, Nilphamari<br>
        <a href="https://baust.edu.bd" style="color:#047857;text-decoration:none;font-weight:600;">baust.edu.bd</a>
    </td></tr>
</table>
</td></tr>
</table>
</body>
</html>
