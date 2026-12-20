<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Extra files on a notice, besides its main attachment: documents (PDF, Word,
 * Excel, ...) and photos with captions (event and news galleries).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notice_files', function (Blueprint $table) {
            $table->id();
            $table->foreignId('notice_id')->constrained()->cascadeOnDelete();
            $table->string('kind', 10); // document | photo
            $table->string('path');      // /storage/notices/files/...
            $table->string('name')->nullable();    // display name (documents) / original file name
            $table->text('caption')->nullable();   // photos
            $table->string('extension', 10)->nullable();
            $table->unsignedBigInteger('size')->nullable();
            $table->unsignedInteger('order')->default(0);
            $table->timestamps();

            $table->index(['notice_id', 'kind', 'order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notice_files');
    }
};
