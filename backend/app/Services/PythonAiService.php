<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class PythonAiService
{
    protected string $baseUrl;
    protected int $timeout;

    public function __construct()
    {
        $this->baseUrl = rtrim(config('services.ai_service.url', env('AI_SERVICE_URL', 'http://127.0.0.1:8001')), '/');
        $this->timeout = (int) env('AI_SERVICE_TIMEOUT', 60);
    }

    /**
     * Check if the AI microservice is responsive and get ConFit status.
     */
    public function checkHealth(): array
    {
        try {
            $response = Http::timeout(5)->get("{$this->baseUrl}/health");
            if ($response->successful()) {
                return $response->json();
            }
            return [
                'status' => 'degraded',
                'error' => "Réponse HTTP {$response->status()}"
            ];
        } catch (\Throwable $e) {
            Log::warning("AI service unreachable: {$e->getMessage()}");
            return [
                'status' => 'offline',
                'error' => "Le service d'intelligence artificielle est indisponible ({$e->getMessage()})."
            ];
        }
    }

    /**
     * Send file or text to the AI microservice for full analysis.
     */
    public function analyzeResume(?UploadedFile $file = null, ?string $rawText = null): array
    {
        try {
            $request = Http::timeout($this->timeout);

            if ($file) {
                $response = $request->attach(
                    'file',
                    file_get_contents($file->getRealPath()),
                    $file->getClientOriginalName()
                )->post("{$this->baseUrl}/analyze");
            } else {
                $response = $request->asForm()->post("{$this->baseUrl}/analyze", [
                    'raw_text' => $rawText
                ]);
            }

            if ($response->successful()) {
                return $response->json();
            }

            $errorMsg = $response->json('detail') ?? $response->body() ?? 'Erreur inconnue du service IA';
            throw new RuntimeException("Échec de l'analyse IA : {$errorMsg}");
        } catch (\Throwable $e) {
            Log::error("AI service analysis failure: {$e->getMessage()}");
            throw new RuntimeException($e->getMessage());
        }
    }

    /**
     * Get CV improvement suggestions from AI service.
     */
    public function getImprovementSuggestions(array $analysisData): array
    {
        try {
            $response = Http::timeout($this->timeout)
                ->post("{$this->baseUrl}/improve/suggestions", [
                    'analysis' => $analysisData,
                ]);

            if ($response->successful()) {
                return $response->json();
            }

            $errorMsg = $response->json('detail') ?? 'Erreur lors de la génération des suggestions';
            throw new RuntimeException("Échec suggestions IA : {$errorMsg}");
        } catch (\Throwable $e) {
            Log::error("AI improve/suggestions failure: {$e->getMessage()}");
            throw new RuntimeException($e->getMessage());
        }
    }

    /**
     * Professionalize raw experience text.
     */
    public function professionalizeText(string $rawText, ?string $role = null, ?string $technologies = null): array
    {
        try {
            $response = Http::timeout(30)->post("{$this->baseUrl}/improve/professionalize", [
                'raw_text'     => $rawText,
                'role'         => $role,
                'technologies' => $technologies,
            ]);

            if ($response->successful()) {
                return $response->json();
            }

            throw new RuntimeException("Erreur de reformulation : " . ($response->json('detail') ?? 'inconnue'));
        } catch (\Throwable $e) {
            Log::error("AI professionalize failure: {$e->getMessage()}");
            throw new RuntimeException($e->getMessage());
        }
    }

    /**
     * Assemble an improved CV from user answers.
     */
    public function assembleImprovedCv(array $originalAnalysis, array $userAnswers): array
    {
        try {
            $response = Http::timeout($this->timeout)->post("{$this->baseUrl}/improve/assemble", [
                'original_analysis' => $originalAnalysis,
                'user_answers'      => $userAnswers,
            ]);

            if ($response->successful()) {
                return $response->json();
            }

            throw new RuntimeException("Erreur assemblage CV : " . ($response->json('detail') ?? 'inconnue'));
        } catch (\Throwable $e) {
            Log::error("AI assemble CV failure: {$e->getMessage()}");
            throw new RuntimeException($e->getMessage());
        }
    }

    /**
     * Generate a professional profile paragraph from CV builder Q&A.
     */
    public function generateBuilderProfile(array $payload): array
    {
        try {
            $response = Http::timeout(30)->post("{$this->baseUrl}/builder/profile", $payload);
            if ($response->successful()) {
                return $response->json();
            }
            throw new RuntimeException("Erreur génération profil : " . ($response->json('detail') ?? 'inconnue'));
        } catch (\Throwable $e) {
            Log::error("AI builder/profile failure: {$e->getMessage()}");
            throw new RuntimeException($e->getMessage());
        }
    }

    /**
     * Correct spelling/grammar and professionalize a CV builder section text.
     */
    public function assistBuilderSection(string $section, string $rawText, array $context = []): array
    {
        try {
            $response = Http::timeout(30)->post("{$this->baseUrl}/builder/assist", [
                'section'  => $section,
                'raw_text' => $rawText,
                'context'  => empty($context) ? null : $context,
            ]);
            if ($response->successful()) {
                return $response->json();
            }
            throw new RuntimeException("Erreur assistant IA : " . ($response->json('detail') ?? 'inconnue'));
        } catch (\Throwable $e) {
            Log::error("AI builder/assist failure: {$e->getMessage()}");
            throw new RuntimeException($e->getMessage());
        }
    }

    /**
     * Check completeness and suggest relevant skills for CV builder.
     */
    public function checkBuilderCompleteness(array $cvData): array
    {
        try {
            $response = Http::timeout(30)->post("{$this->baseUrl}/builder/check", [
                'cv_data' => $cvData,
            ]);
            if ($response->successful()) {
                return $response->json();
            }
            throw new RuntimeException("Erreur vérification CV : " . ($response->json('detail') ?? 'inconnue'));
        } catch (\Throwable $e) {
            Log::error("AI builder/check failure: {$e->getMessage()}");
            throw new RuntimeException($e->getMessage());
        }
    }

    /**
     * Match a resume with a job description.
     */
    public function matchJob(array $resumeAnalysis, string $jobDescription, ?string $cvText = null, ?string $jobTitle = null): array
    {
        try {
            $payload = [
                'resume_analysis' => $resumeAnalysis,
                'cv_text' => $cvText,
                'job_description' => $jobDescription,
                'job_title' => $jobTitle,
            ];

            $response = Http::timeout($this->timeout)->post("{$this->baseUrl}/match", $payload);

            if ($response->successful()) {
                return $response->json();
            }

            $errorMsg = $response->json('detail') ?? $response->body() ?? 'Erreur de calcul du matching';
            throw new RuntimeException("Échec du matching IA : {$errorMsg}");
        } catch (\Throwable $e) {
            Log::error("AI service matching failure: {$e->getMessage()}");
            throw new RuntimeException($e->getMessage());
        }
    }
}
