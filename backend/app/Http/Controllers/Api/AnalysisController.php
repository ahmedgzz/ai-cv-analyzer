<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ResumeAnalysis;
use App\Services\AnalysisService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class AnalysisController extends Controller
{
    public function __construct(
        protected AnalysisService $analysisService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = ResumeAnalysis::where('user_id', $request->user()->id)
            ->with(['resume', 'jobMatches'])
            ->orderBy('created_at', 'desc');

        if ($search = $request->query('search')) {
            $query->whereHas('resume', function ($q) use ($search) {
                $q->where('original_filename', 'ilike', "%{$search}%");
            });
        }

        $analyses = $query->paginate($request->query('per_page', 15));

        return response()->json($analyses);
    }

    public function show(Request $request, ResumeAnalysis $analysis): JsonResponse
    {
        if ($analysis->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas l'autorisation d'accéder à cette analyse.");
        }

        return response()->json([
            'analysis' => $analysis->load(['resume', 'jobMatches.jobDescription'])
        ]);
    }

    public function destroy(Request $request, ResumeAnalysis $analysis): JsonResponse
    {
        $this->analysisService->deleteAnalysis($request->user(), $analysis);

        return response()->json([
            'message' => 'Analyse supprimée avec succès.'
        ]);
    }

    public function exportReport(Request $request, ResumeAnalysis $analysis)
    {
        if ($analysis->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas l'autorisation d'exporter cette analyse.");
        }

        $resumeName = $analysis->resume?->original_filename ?? 'CV';
        $sub = $analysis->subscores ?? [];

        // Build a sleek, print-ready HTML report
        $html = "
        <!DOCTYPE html>
        <html lang='fr'>
        <head>
            <meta charset='UTF-8'>
            <title>Rapport d'Analyse - {$resumeName}</title>
            <style>
                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; line-height: 1.5; padding: 40px; max-width: 800px; margin: 0 auto; background: #fff; }
                h1 { color: #0f172a; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; margin-bottom: 20px; }
                .score-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin: 20px 0; display: flex; align-items: center; justify-content: space-between; }
                .score-num { font-size: 48px; font-weight: bold; color: #2563eb; }
                .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin: 20px 0; }
                .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 15px; }
                .badge { display: inline-block; background: #e0f2fe; color: #0369a1; padding: 3px 8px; border-radius: 4px; font-size: 12px; margin: 2px; }
                .priority-high { color: #dc2626; font-weight: bold; }
                .priority-medium { color: #d97706; font-weight: bold; }
                .priority-low { color: #2563eb; font-weight: bold; }
                ul { padding-left: 20px; }
                @media print { body { padding: 0; } .no-print { display: none; } }
            </style>
        </head>
        <body>
            <button class='no-print' onclick='window.print()' style='padding: 10px 20px; background: #2563eb; color: #fff; border: none; border-radius: 6px; cursor: pointer; margin-bottom: 20px;'>Imprimer / Enregistrer en PDF</button>
            <h1>Rapport d'Audit de CV — AI CV Analyzer</h1>
            <p><strong>Fichier :</strong> {$resumeName} | <strong>Date :</strong> {$analysis->created_at->format('d/m/Y H:i')}</p>
            
            <div class='score-box'>
                <div>
                    <h2 style='margin:0'>Score Global de Performance</h2>
                    <p style='margin:5px 0 0; color:#64748b'>Évaluation basée sur 5 piliers ATS et recrutement</p>
                </div>
                <div class='score-num'>{$analysis->score}<span style='font-size:24px; color:#94a3b8'>/100</span></div>
            </div>

            <h3>Détail des Sous-Scores</h3>
            <div class='grid'>
                <div class='card'><strong>Structure :</strong> " . ($sub['structure'] ?? 0) . " / 20</div>
                <div class='card'><strong>Compétences :</strong> " . ($sub['skills'] ?? 0) . " / 25</div>
                <div class='card'><strong>Expérience :</strong> " . ($sub['experience'] ?? 0) . " / 25</div>
                <div class='card'><strong>Formation :</strong> " . ($sub['education'] ?? 0) . " / 15</div>
                <div class='card'><strong>Lisibilité :</strong> " . ($sub['readability'] ?? 0) . " / 15</div>
            </div>

            <h3>Compétences Techniques Identifiées</h3>
            <p>" . implode(' ', array_map(fn($s) => "<span class='badge'>{$s}</span>", $analysis->technical_skills ?? [])) . "</p>

            <h3>Points Forts</h3>
            <ul>" . implode('', array_map(fn($s) => "<li>{$s}</li>", $analysis->strengths ?? [])) . "</ul>

            <h3>Axes d'Amélioration</h3>
            <ul>" . implode('', array_map(fn($w) => "<li>{$w}</li>", $analysis->weaknesses ?? [])) . "</ul>

            <h3>Recommandations Prioritaires</h3>";

        foreach ($analysis->recommendations ?? [] as $rec) {
            $pClass = 'priority-' . ($rec['priority'] ?? 'low');
            $html .= "
            <div class='card' style='margin-bottom: 12px;'>
                <span class='{$pClass}'>[" . strtoupper($rec['priority'] ?? 'INFO') . "]</span> <strong>{$rec['title']}</strong> ({$rec['category']})
                <p style='margin: 4px 0 0; font-size: 14px;'><strong>Constat :</strong> {$rec['observation']}</p>
                <p style='margin: 4px 0 0; font-size: 14px; color: #2563eb;'><strong>Conseil :</strong> {$rec['suggestion']}</p>
            </div>";
        }

        $html .= "
            <hr style='margin-top: 40px; border: none; border-top: 1px solid #e2e8f0;' />
            <p style='font-size: 12px; color: #94a3b8; text-align: center;'>Généré automatiquement par AI CV Analyzer.</p>
        </body>
        </html>";

        return response($html)
            ->header('Content-Type', 'text/html')
            ->header('Content-Disposition', 'inline; filename="rapport-analyse-' . $analysis->id . '.html"');
    }
}
