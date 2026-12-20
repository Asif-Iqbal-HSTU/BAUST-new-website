<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A log of website updates made by admins: one row per save and per area it
 * touched (a department, an office, a section's pages, ...). Feeds the
 * Department Updates dashboard (Admin > Department Updates).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admin_activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('user_name');
            $table->string('user_role')->nullable();
            // department | office | section | notices | iqac | other
            $table->string('area_type', 20);
            $table->string('area_key')->nullable(); // department/office slug, section key, ...
            $table->unsignedInteger('changes_count')->default(0);
            $table->json('summary')->nullable(); // [{action, model, label}], at most 10
            $table->string('route')->nullable();
            $table->timestamp('created_at')->useCurrent()->index();

            $table->index(['area_type', 'area_key', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_activities');
    }
};
