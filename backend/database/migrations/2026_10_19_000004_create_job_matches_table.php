<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('job_matches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('resume_id')->constrained()->cascadeOnDelete();
            $table->foreignId('resume_analysis_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('job_description_id')->constrained()->cascadeOnDelete();
            $table->integer('compatibility_score')->default(0);
            $table->json('matching_skills')->nullable();
            $table->json('missing_skills')->nullable();
            $table->json('partial_skills')->nullable();
            $table->json('relevant_experiences')->nullable();
            $table->json('adaptation_recommendations')->nullable();
            $table->text('summary_reasons')->nullable();
            $table->string('matching_engine')->default('default');
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
            $table->index('compatibility_score');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('job_matches');
    }
};
