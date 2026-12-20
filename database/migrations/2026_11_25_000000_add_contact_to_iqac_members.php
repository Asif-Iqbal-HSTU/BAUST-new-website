<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Mobile number and email for each IQAC team member, editable in the IQAC manager. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('iqac_members', function (Blueprint $table) {
            $table->string('mobile', 50)->nullable()->after('credentials');
            $table->string('email')->nullable()->after('mobile');
        });
    }

    public function down(): void
    {
        Schema::table('iqac_members', function (Blueprint $table) {
            $table->dropColumn(['mobile', 'email']);
        });
    }
};
