<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ResumeAnalysis extends Model
{
    use HasFactory;

    protected $fillable = [
        'resume_id',
        'user_id',
        'score',
        'subscores',
        'personal_info',
        'technical_skills',
        'soft_skills',
        'education',
        'experience',
        'languages',
        'certifications',
        'projects',
        'strengths',
        'weaknesses',
        'recommendations',
        'raw_data',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'integer',
            'subscores' => 'array',
            'personal_info' => 'array',
            'technical_skills' => 'array',
            'soft_skills' => 'array',
            'education' => 'array',
            'experience' => 'array',
            'languages' => 'array',
            'certifications' => 'array',
            'projects' => 'array',
            'strengths' => 'array',
            'weaknesses' => 'array',
            'recommendations' => 'array',
            'raw_data' => 'array',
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

    public function jobMatches(): HasMany
    {
        return $this->hasMany(JobMatch::class);
    }
}
