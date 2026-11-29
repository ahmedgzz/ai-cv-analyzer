<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JobMatch extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'resume_id',
        'resume_analysis_id',
        'job_description_id',
        'compatibility_score',
        'matching_skills',
        'missing_skills',
        'partial_skills',
        'relevant_experiences',
        'adaptation_recommendations',
        'summary_reasons',
        'matching_engine',
    ];

    protected function casts(): array
    {
        return [
            'compatibility_score' => 'integer',
            'matching_skills' => 'array',
            'missing_skills' => 'array',
            'partial_skills' => 'array',
            'relevant_experiences' => 'array',
            'adaptation_recommendations' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function resume(): BelongsTo
    {
        return $this->belongsTo(Resume::class);
    }

    public function resumeAnalysis(): BelongsTo
    {
        return $this->belongsTo(ResumeAnalysis::class);
    }

    public function jobDescription(): BelongsTo
    {
        return $this->belongsTo(JobDescription::class);
    }
}
