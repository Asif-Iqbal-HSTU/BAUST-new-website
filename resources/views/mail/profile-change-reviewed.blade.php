@include('mail.partials.frame-top', ['heading' => $change->status === 'approved' ? 'Your profile update is live' : 'Your profile update was not approved'])
<p style="margin:0 0 12px;">Dear {{ $change->user->name }},</p>
@if ($change->status === 'approved')
    <p style="margin:0 0 14px;">Your changes to <strong>{{ $profileLabel }}</strong> have been approved and are <strong>now live</strong> on the BAUST website.</p>
@else
    <p style="margin:0 0 14px;">Your changes to <strong>{{ $profileLabel }}</strong> were reviewed but <strong>not approved</strong>, so your profile stays as it was.</p>
    @if ($change->review_note)
        <p style="margin:0 0 14px;padding:12px 14px;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;font-size:14px;color:#92400e;"><strong>Note from the reviewer:</strong><br>{{ $change->review_note }}</p>
    @endif
@endif
<p style="margin:0 0 6px;font-size:14px;color:#6b7280;">Fields:</p>
<p style="margin:0 0 18px;">@foreach ($fields as $f)<span style="display:inline-block;margin:0 6px 6px 0;padding:3px 10px;border-radius:999px;background:#f3f4f6;color:#374151;font-weight:600;font-size:12.5px;">{{ $f }}</span>@endforeach</p>
<p style="margin:0;text-align:center;"><a href="{{ $profileUrl }}" style="display:inline-block;background:#047857;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;padding:12px 28px;border-radius:999px;">Open My Profile &rarr;</a></p>
@include('mail.partials.frame-bottom')
