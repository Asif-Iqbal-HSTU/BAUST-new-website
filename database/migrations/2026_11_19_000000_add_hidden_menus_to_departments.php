<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Department admins can hide items of their department's sub-navigation menu
 * (and unhide them later). Stored as {menu key => label}, where the key is the
 * item's link (e.g. "/eng/alumni") or "group:<name>" for a dropdown heading.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('departments', function (Blueprint $table) {
            $table->json('hidden_menus')->nullable()->after('page_texts');
        });
    }

    public function down(): void
    {
        Schema::table('departments', function (Blueprint $table) {
            $table->dropColumn('hidden_menus');
        });
    }
};
