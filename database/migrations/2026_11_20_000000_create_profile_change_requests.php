<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Changes people make to their own profile (My Profile) wait here until a
 * focal point / office admin approves them; only then do they go live.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('profile_change_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete(); // who asked
            $table->string('profile_type', 20); // department | office
            $table->unsignedBigInteger('profile_id');
            $table->string('scope', 100); // department slug or office slug (who reviews it)
            $table->json('proposed'); // field => new value
            $table->json('previous'); // field => value on the website when submitted
            $table->string('status', 20)->default('pending'); // pending | approved | rejected
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->text('review_note')->nullable();
            $table->timestamps();

            $table->index(['status', 'profile_type', 'scope']);
            $table->index(['profile_type', 'profile_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('profile_change_requests');
    }
};
