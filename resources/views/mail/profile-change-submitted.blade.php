@include('mail.partials.frame-top', ['heading' => 'Profile update waiting for your review'])
<p style="margin:0 0 12px;"><strong>{{ $change->user->name }}</strong> has updated their profile on the website:</p>
<p style="margin:0 0 14px;padding:10px 14px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;font-size:14px;">{{ $profileLabel }}</p>
<p style="margin:0 0 6px;font-size:14px;color:#6b7280;">Changed:</p>
<p style="margin:0 0 18px;font-size:14px;">
    @foreach ($fields as $f)<span style="display:inline-block;margin:0 6px 6px 0;padding:3px 10px;border-radius:999px;background:#d1fae5;color:#065f46;font-weight:600;font-size:12.5px;">{{ $f }}</span>@endforeach
</p>
<p style="margin:0 0 20px;">The changes are <strong>not on the website yet</strong>. Please review them and approve or reject.</p>
<p style="margin:0;text-align:center;"><a href="{{ $reviewUrl }}" style="display:inline-block;background:#047857;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;padding:12px 28px;border-radius:999px;">Review profile updates &rarr;</a></p>
@include('mail.partials.frame-bottom')
