<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobMatch;
use App\Models\Resume;
use App\Models\ResumeAnalysis;
use App\Services\PythonAiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __construct(
        protected PythonAiService $aiService
    ) {}

    public function stats(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $totalResumes = Resume::where('user_id', $userId)->count();
        $totalAnalyses = ResumeAnalysis::where('user_id', $userId)->count();
        $totalMatches = JobMatch::where('user_id', $userId)->count();

        $latestAnalysis = ResumeAnalysis::where('user_id', $userId)
            ->with('resume')
            ->orderBy('created_at', 'desc')
            ->first();

        $bestScore = ResumeAnalysis::where('user_id', $userId)->max('score') ?? 0;
        $avgScore = (int) round(ResumeAnalysis::where('user_id', $userId)->avg('score') ?? 0);

        $latestMatch = JobMatch::where('user_id', $userId)
            ->with(['resume', 'jobDescription'])
            ->orderBy('created_at', 'desc')
            ->first();

        $recentAnalyses = ResumeAnalysis::where('user_id', $userId)
            ->with('resume')
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get();

        // Chronological score history for charts (ordered asc)
        $scoreHistory = ResumeAnalysis::where('user_id', $userId)
            ->with('resume')
            ->orderBy('created_at', 'asc')
            ->limit(15)
            ->get()
            ->map(function ($item) {
                return [
                    'id' => $item->id,
                    'date' => $item->created_at->format('d/m'),
                    'full_date' => $item->created_at->format('d/m/Y H:i'),
                    'score' => $item->score,
                    'filename' => $item->resume?->original_filename ?? 'CV',
                ];
            });

        // Collect top detected skills across all analyses
        $allSkills = [];
        foreach (ResumeAnalysis::where('user_id', $userId)->get() as $analysis) {
            foreach ($analysis->technical_skills ?? [] as $skill) {
                $allSkills[$skill] = ($allSkills[$skill] ?? 0) + 1;
            }
        }
        arsort($allSkills);
        $topSkills = array_slice($allSkills, 0, 10, true);

        // Health & ConFit status
        $aiHealth = $this->aiService->checkHealth();

        return response()->json([
            'metrics' => [
                'total_resumes' => $totalResumes,
                'total_analyses' => $totalAnalyses,
                'total_matches' => $totalMatches,
                'latest_score' => $latestAnalysis?->score,
                'best_score' => $bestScore,
                'average_score' => $avgScore,
                'latest_match_score' => $latestMatch?->compatibility_score,
            ],
            'recent_analyses' => $recentAnalyses,
            'latest_match' => $latestMatch,
            'score_history' => $scoreHistory,
            'top_skills' => $topSkills,
            'ai_health' => $aiHealth,
        ]);
    }
}
