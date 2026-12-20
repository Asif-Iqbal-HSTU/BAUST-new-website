<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Google Scholar and ResearchGate profile links, shown as icons on faculty cards and profiles. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('department_members', function (Blueprint $table) {
            $table->string('google_scholar_url', 500)->nullable()->after('personal_email');
            $table->string('researchgate_url', 500)->nullable()->after('google_scholar_url');
        });
    }

    public function down(): void
    {
        Schema::table('department_members', function (Blueprint $table) {
            $table->dropColumn(['google_scholar_url', 'researchgate_url']);
        });
    }
};
