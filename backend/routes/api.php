<?php

use App\Http\Controllers\Api\AnalysisController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CvBuilderController;
use App\Http\Controllers\Api\CvImprovementController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\JobMatchController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ResumeController;
use App\Services\PythonAiService;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::get('/health', function (PythonAiService $aiService) {
    return response()->json([
        'backend' => 'healthy',
        'database' => 'connected',
        'ai_service' => $aiService->checkHealth(),
    ]);
});

/*
|--------------------------------------------------------------------------
| Protected Routes (Sanctum)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    // Auth & Profile
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::put('/profile', [ProfileController::class, 'update']);
    Route::put('/password', [ProfileController::class, 'changePassword']);
    Route::delete('/account', [ProfileController::class, 'deleteAccount']);

    // Dashboard
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);

    // Resumes & Upload
    Route::get('/resumes', [ResumeController::class, 'index']);
    Route::post('/resumes/analyze', [ResumeController::class, 'uploadAndAnalyze']);
    Route::get('/resumes/{resume}', [ResumeController::class, 'show']);
    Route::delete('/resumes/{resume}', [ResumeController::class, 'destroy']);

    // Analyses History & Reports
    Route::get('/analyses', [AnalysisController::class, 'index']);
    Route::get('/analyses/{analysis}', [AnalysisController::class, 'show']);
    Route::delete('/analyses/{analysis}', [AnalysisController::class, 'destroy']);
    Route::get('/analyses/{analysis}/export', [AnalysisController::class, 'exportReport']);

    // Job Matching
    Route::get('/matches', [JobMatchController::class, 'index']);
    Route::post('/matches', [JobMatchController::class, 'match']);
    Route::get('/matches/{jobMatch}', [JobMatchController::class, 'show']);
    Route::delete('/matches/{jobMatch}', [JobMatchController::class, 'destroy']);

    // CV Improvement
    Route::get('/analyses/{analysis}/improve/suggestions', [CvImprovementController::class, 'suggestions']);
    Route::post('/analyses/{analysis}/improve/professionalize', [CvImprovementController::class, 'professionalize']);
    Route::post('/analyses/{analysis}/improve/generate', [CvImprovementController::class, 'generate']);
    Route::post('/analyses/{analysis}/improve/export', [CvImprovementController::class, 'exportPdf']);

    // CV Builder (Create New CV from scratch)
    Route::get('/cv-builder', [CvBuilderController::class, 'index']);
    Route::post('/cv-builder', [CvBuilderController::class, 'store']);
    Route::get('/cv-builder/{createdCv}', [CvBuilderController::class, 'show']);
    Route::put('/cv-builder/{createdCv}', [CvBuilderController::class, 'update']);
    Route::delete('/cv-builder/{createdCv}', [CvBuilderController::class, 'destroy']);
    Route::post('/cv-builder/ai/profile', [CvBuilderController::class, 'generateProfile']);
    Route::post('/cv-builder/ai/assist', [CvBuilderController::class, 'assist']);
    Route::post('/cv-builder/ai/check', [CvBuilderController::class, 'check']);
    Route::post('/cv-builder/export', [CvBuilderController::class, 'exportPdf']);
});
