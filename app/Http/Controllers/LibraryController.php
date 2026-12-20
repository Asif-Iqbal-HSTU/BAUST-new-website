<?php

namespace App\Http\Controllers;

use App\Models\OfficeMember;
use App\Models\SitePage;
use Inertia\Inertia;
use Inertia\Response;

class LibraryController extends Controller
{
    /** Central Library page: its editable content plus the Office of the Librarian's staff. */
    public function show(): Response
    {
        return Inertia::render('Facilities/Library', [
            'content' => SitePage::contentFor('library.central-library'),
            'officials' => OfficeMember::publicList('librarian'),
        ]);
    }
}
