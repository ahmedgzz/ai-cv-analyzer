<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\UploadResumeRequest;
use App\Models\Resume;
use App\Services\AnalysisService;
use App\Services\ResumeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ResumeController extends Controller
{
    public function __construct(
        protected AnalysisService $analysisService,
        protected ResumeService $resumeService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $resumes = Resume::where('user_id', $request->user()->id)
            ->with('analysis')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'resumes' => $resumes
        ]);
    }

    public function uploadAndAnalyze(UploadResumeRequest $request): JsonResponse
    {
        $file = $request->file('file');
        $user = $request->user();

        $analysis = $this->analysisService->analyzeAndStore($user, $file);

        return response()->json([
            'message' => 'CV analysé avec succès !',
            'analysis' => $analysis->load('resume'),
        ], 201);
    }

    public function show(Request $request, Resume $resume): JsonResponse
    {
        if ($resume->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas l'autorisation d'accéder à ce CV.");
        }

        return response()->json([
            'resume' => $resume->load('analyses')
        ]);
    }

    public function destroy(Request $request, Resume $resume): JsonResponse
    {
        if ($resume->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas l'autorisation de supprimer ce CV.");
        }

        $this->resumeService->deleteResume($resume);

        return response()->json([
            'message' => 'CV et analyses associées supprimés avec succès.'
        ]);
    }
}
