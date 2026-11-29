<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('created_cvs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('title')->default('Mon Nouveau CV');
            $table->string('template')->default('classic'); // classic | modern | minimal | creative
            $table->string('status')->default('draft');     // draft | generated
            $table->json('data');                           // Full structured CV data + section order
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('created_cvs');
    }
};
