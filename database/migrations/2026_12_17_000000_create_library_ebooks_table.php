<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** E-books the library subscribes to (Wiley, Taylor & Francis), imported from the publishers' title lists. */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('library_ebooks')) {
            return;
        }
        Schema::create('library_ebooks', function (Blueprint $table) {
            $table->id();
            $table->string('publisher', 30)->index();   // 'wiley' | 'taylor_francis'
            $table->string('isbn', 20)->nullable()->index();
            $table->string('title', 600);
            $table->string('author', 600)->nullable();
            $table->unsignedSmallInteger('year')->nullable()->index();
            $table->string('edition', 60)->nullable();
            $table->string('subject', 255)->nullable()->index();
            $table->unsignedInteger('pages')->nullable();
            $table->string('url', 1000)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('library_ebooks');
    }
};
