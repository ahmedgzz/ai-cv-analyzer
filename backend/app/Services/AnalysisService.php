<?php

namespace App\Services;

use App\Models\Resume;
use App\Models\ResumeAnalysis;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class AnalysisService
{
    public function __construct(
        protected PythonAiService $aiService,
        protected ResumeService $resumeService
    ) {}

    /**
     * Process an uploaded resume file and persist the full analysis.
     */
    public function analyzeAndStore(User $user, UploadedFile $file): ResumeAnalysis
    {
        return DB::transaction(function () use ($user, $file) {
            // 1. Send to AI service
            $aiData = $this->aiService->analyzeResume($file);

            // 2. Store physical file and resume record
            $rawText = $aiData['raw_text'] ?? null;
            $resume = $this->resumeService->storeResume($user, $file, $rawText);

            // 3. Create analysis record
            return ResumeAnalysis::create([
                'resume_id' => $resume->id,
                'user_id' => $user->id,
                'score' => $aiData['score'] ?? 0,
                'subscores' => $aiData['subscores'] ?? [],
                'personal_info' => $aiData['personal_info'] ?? [],
                'technical_skills' => $aiData['technical_skills'] ?? [],
                'soft_skills' => $aiData['soft_skills'] ?? [],
                'education' => $aiData['education'] ?? [],
                'experience' => $aiData['experience'] ?? [],
                'languages' => $aiData['languages'] ?? [],
                'certifications' => $aiData['certifications'] ?? [],
                'projects' => $aiData['projects'] ?? [],
                'strengths' => $aiData['strengths'] ?? [],
                'weaknesses' => $aiData['weaknesses'] ?? [],
                'recommendations' => $aiData['recommendations'] ?? [],
                'raw_data' => $aiData,
            ]);
        });
    }

    /**
     * Delete an analysis and clean up associated files if no other analysis relies on it.
     */
    public function deleteAnalysis(User $user, ResumeAnalysis $analysis): bool
    {
        // Check ownership
        if ($analysis->user_id !== $user->id) {
            abort(403, "Action non autorisée.");
        }

        $resume = $analysis->resume;
        $deleted = $analysis->delete();

        // If resume has no other analyses, delete physical file as well
        if ($resume && $resume->analyses()->count() === 0) {
            $this->resumeService->deleteResume($resume);
        }

        return $deleted;
    }
}
