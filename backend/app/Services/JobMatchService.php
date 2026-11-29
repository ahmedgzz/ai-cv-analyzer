<?php

namespace App\Services;

use App\Models\JobDescription;
use App\Models\JobMatch;
use App\Models\Resume;
use App\Models\ResumeAnalysis;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class JobMatchService
{
    public function __construct(
        protected PythonAiService $aiService
    ) {}

    /**
     * Perform matching between a user's resume and a job description.
     */
    public function match(User $user, int $resumeId, string $jobDescriptionContent, ?string $jobTitle = null, ?string $company = null): JobMatch
    {
        $resume = Resume::with('analysis')->where('user_id', $user->id)->findOrFail($resumeId);

        $analysis = $resume->analysis;
        $resumeAnalysisData = $analysis ? $analysis->raw_data : [
            'technical_skills' => [],
            'soft_skills' => [],
            'experience' => [],
            'education' => [],
            'raw_text' => $resume->extracted_text,
        ];

        return DB::transaction(function () use ($user, $resume, $analysis, $jobDescriptionContent, $jobTitle, $company, $resumeAnalysisData) {
            // 1. Create or save Job Description
            $jobDesc = JobDescription::create([
                'user_id' => $user->id,
                'title' => $jobTitle ?: 'Offre d\'emploi',
                'company' => $company ?: 'Non spécifiée',
                'content' => $jobDescriptionContent,
            ]);

            // 2. Call AI Match endpoint
            $matchResult = $this->aiService->matchJob(
                resumeAnalysis: $resumeAnalysisData,
                jobDescription: $jobDescriptionContent,
                cvText: $resume->extracted_text,
                jobTitle: $jobTitle
            );

            // 3. Save JobMatch record
            return JobMatch::create([
                'user_id' => $user->id,
                'resume_id' => $resume->id,
                'resume_analysis_id' => $analysis?->id,
                'job_description_id' => $jobDesc->id,
                'compatibility_score' => $matchResult['compatibility_score'] ?? 0,
                'matching_skills' => $matchResult['matching_skills'] ?? [],
                'missing_skills' => $matchResult['missing_skills'] ?? [],
                'partial_skills' => $matchResult['partial_skills'] ?? [],
                'relevant_experiences' => $matchResult['relevant_experiences'] ?? [],
                'adaptation_recommendations' => $matchResult['adaptation_recommendations'] ?? [],
                'summary_reasons' => $matchResult['summary_reasons'] ?? '',
                'matching_engine' => $matchResult['matching_engine'] ?? 'default',
            ]);
        });
    }

    /**
     * Delete a job match record.
     */
    public function deleteMatch(User $user, JobMatch $jobMatch): bool
    {
        if ($jobMatch->user_id !== $user->id) {
            abort(403, "Action non autorisée.");
        }

        $jobDesc = $jobMatch->jobDescription;
        $deleted = $jobMatch->delete();

        if ($jobDesc && $jobDesc->jobMatches()->count() === 0) {
            $jobDesc->delete();
        }

        return $deleted;
    }
}
