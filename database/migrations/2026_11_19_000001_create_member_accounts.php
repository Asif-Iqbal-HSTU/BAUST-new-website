<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Every person on the website (faculty, staff, office members) gets a login
 * that edits only their own profile(s). A person may have several email
 * addresses; each one logs in to the same account with the same password.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_login_emails', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('email')->unique();
            // When the login credentials were last emailed to this address.
            $table->timestamp('credentials_sent_at')->nullable();
            $table->timestamps();
        });

        Schema::table('department_members', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->after('id')->constrained()->nullOnDelete();
        });

        Schema::table('office_members', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->after('id')->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('office_members', fn (Blueprint $table) => $table->dropConstrainedForeignId('user_id'));
        Schema::table('department_members', fn (Blueprint $table) => $table->dropConstrainedForeignId('user_id'));
        Schema::dropIfExists('user_login_emails');
    }
};
