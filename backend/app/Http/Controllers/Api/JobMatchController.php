<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\MatchJobRequest;
use App\Models\JobMatch;
use App\Services\JobMatchService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JobMatchController extends Controller
{
    public function __construct(
        protected JobMatchService $matchService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $matches = JobMatch::where('user_id', $request->user()->id)
            ->with(['resume', 'jobDescription'])
            ->orderBy('created_at', 'desc')
            ->paginate($request->query('per_page', 15));

        return response()->json($matches);
    }

    public function match(MatchJobRequest $request): JsonResponse
    {
        $match = $this->matchService->match(
            user: $request->user(),
            resumeId: $request->resume_id,
            jobDescriptionContent: $request->job_description,
            jobTitle: $request->job_title,
            company: $request->company
        );

        return response()->json([
            'message' => 'Comparaison effectuée avec succès.',
            'match' => $match->load(['resume', 'jobDescription', 'resumeAnalysis']),
        ], 201);
    }

    public function show(Request $request, JobMatch $jobMatch): JsonResponse
    {
        if ($jobMatch->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas accès à ce résultat de matching.");
        }

        return response()->json([
            'match' => $jobMatch->load(['resume', 'jobDescription', 'resumeAnalysis'])
        ]);
    }

    public function destroy(Request $request, JobMatch $jobMatch): JsonResponse
    {
        $this->matchService->deleteMatch($request->user(), $jobMatch);

        return response()->json([
            'message' => 'Résultat de matching supprimé avec succès.'
        ]);
    }
}
