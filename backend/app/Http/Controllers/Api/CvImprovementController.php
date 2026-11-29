<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ResumeAnalysis;
use App\Services\PythonAiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CvImprovementController extends Controller
{
    public function __construct(
        protected PythonAiService $aiService
    ) {}

    /**
     * GET /api/analyses/{analysis}/improve/suggestions
     * Returns AI-guided suggestions for the given analysis.
     */
    public function suggestions(Request $request, ResumeAnalysis $analysis): JsonResponse
    {
        if ($analysis->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas l'autorisation d'accéder à cette analyse.");
        }

        $analysis->loadMissing('resume');
        $rawText = $analysis->raw_data['raw_text'] ?? $analysis->resume?->extracted_text ?? '';

        $analysisData = [
            'personal_info'    => $analysis->personal_info ?? [],
            'technical_skills' => $analysis->technical_skills ?? [],
            'soft_skills'      => $analysis->soft_skills ?? [],
            'languages'        => $analysis->languages ?? [],
            'education'        => $analysis->education ?? [],
            'experience'       => $analysis->experience ?? [],
            'certifications'   => $analysis->certifications ?? [],
            'projects'         => $analysis->projects ?? [],
            'strengths'        => $analysis->strengths ?? [],
            'weaknesses'       => $analysis->weaknesses ?? [],
            'recommendations'  => $analysis->recommendations ?? [],
            'score'            => $analysis->score,
            'raw_text'         => $rawText,
        ];

        $suggestions = $this->aiService->getImprovementSuggestions($analysisData);

        return response()->json([
            'analysis_id'  => $analysis->id,
            'score'        => $analysis->score,
            'suggestions'  => $suggestions['suggestions'] ?? [],
            'current_data' => $suggestions['current_data'] ?? [],
            'weaknesses'   => $suggestions['weaknesses'] ?? [],
        ]);
    }

    /**
     * POST /api/analyses/{analysis}/improve/professionalize
     * Rewrites a user's raw experience text into a professional statement.
     */
    public function professionalize(Request $request, ResumeAnalysis $analysis): JsonResponse
    {
        if ($analysis->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas l'autorisation d'accéder à cette analyse.");
        }

        $validated = $request->validate([
            'raw_text'     => 'required|string|max:2000',
            'role'         => 'nullable|string|max:200',
            'technologies' => 'nullable|string|max:200',
        ]);

        $result = $this->aiService->professionalizeText(
            rawText: $validated['raw_text'],
            role: $validated['role'] ?? null,
            technologies: $validated['technologies'] ?? null
        );

        return response()->json($result);
    }

    /**
     * POST /api/analyses/{analysis}/improve/generate
     * Assembles the improved CV text from the user's answers while preserving the original CV structure.
     */
    public function generate(Request $request, ResumeAnalysis $analysis): JsonResponse
    {
        if ($analysis->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas l'autorisation d'accéder à cette analyse.");
        }

        $validated = $request->validate([
            'user_answers' => 'required|array',
        ]);

        $analysis->loadMissing('resume');
        $rawText = $analysis->raw_data['raw_text'] ?? $analysis->resume?->extracted_text ?? '';

        $originalAnalysis = [
            'personal_info'    => $analysis->personal_info ?? [],
            'technical_skills' => $analysis->technical_skills ?? [],
            'soft_skills'      => $analysis->soft_skills ?? [],
            'languages'        => $analysis->languages ?? [],
            'education'        => $analysis->education ?? [],
            'experience'       => $analysis->experience ?? [],
            'certifications'   => $analysis->certifications ?? [],
            'projects'         => $analysis->projects ?? [],
            'raw_text'         => $rawText,
        ];

        $result = $this->aiService->assembleImprovedCv(
            originalAnalysis: $originalAnalysis,
            userAnswers: $validated['user_answers']
        );

        return response()->json([
            'cv_text'    => $result['cv_text'],
            'word_count' => $result['word_count'],
        ]);
    }

    /**
     * POST /api/analyses/{analysis}/improve/export
     * Returns an HTML CV document matching the original CV's classic layout, ready for PDF print.
     */
    public function exportPdf(Request $request, ResumeAnalysis $analysis)
    {
        if ($analysis->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas l'autorisation d'accéder à cette analyse.");
        }

        $validated = $request->validate([
            'cv_text'      => 'required|string',
            'user_answers' => 'nullable|array',
        ]);

        $cvText = $validated['cv_text'];
        $esc    = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');

        $sectionHeadings = [
            'Objectif professionnel',
            'Formation',
            'Expérience professionnelle',
            'Projets et activités',
            'Compétences techniques',
            'Compétences comportementales',
            'Compétences linguistiques',
            'Certifications',
            "Centres d'intérêt",
        ];

        $infoRows = [];
        $htmlBody = '';
        $inList   = false;
        $inHeader = true;
        $currentSection = '';
        $lines = explode("\n", $cvText);

        foreach ($lines as $rawLine) {
            $line = trim($rawLine);

            if ($line === '') {
                if ($inList) {
                    $htmlBody .= '</ul>';
                    $inList = false;
                }
                if ($inHeader && count($infoRows) > 0) {
                    $inHeader = false;
                }
                continue;
            }

            if (strcasecmp($line, 'CURRICULUM VITAE') === 0) {
                continue;
            }

            // Collect 2-column header table rows
            if ($inHeader && preg_match('/^(Nom et prénom|Adresse|Téléphone|E-mail|Date de naissance|LinkedIn|GitHub|Portfolio)\s*:\s*(.+)$/iu', $line, $m)) {
                $infoRows[] = [
                    'label' => $m[1] . ' :',
                    'value' => $m[2],
                ];
                continue;
            }

            $inHeader = false;

            // Section headings
            $matchedHeading = null;
            foreach ($sectionHeadings as $h) {
                if (strcasecmp($line, $h) === 0) {
                    $matchedHeading = $h;
                    break;
                }
            }

            if ($matchedHeading !== null) {
                if ($inList) {
                    $htmlBody .= '</ul>';
                    $inList = false;
                }
                $currentSection = $matchedHeading;
                $htmlBody .= "<h2 class=\"section-title\">{$esc($matchedHeading)}</h2>";
                continue;
            }

            // Bullet points
            if (preg_match('/^[•\-*–]\s+(.+)$/u', $line, $m)) {
                if (!$inList) {
                    $htmlBody .= '<ul>';
                    $inList = true;
                }
                $htmlBody .= "<li>{$esc($m[1])}</li>";
                continue;
            }

            if ($inList) {
                $htmlBody .= '</ul>';
                $inList = false;
            }

            // Experience title line
            if ($currentSection === 'Expérience professionnelle') {
                $htmlBody .= "<p class=\"exp-title\">{$esc($line)}</p>";
            } else {
                $htmlBody .= "<p>{$esc($line)}</p>";
            }
        }

        if ($inList) {
            $htmlBody .= '</ul>';
        }

        // Build the 2-column info table matching the original CV
        $tableHtml = '';
        if (count($infoRows) > 0) {
            $rowsHtml = '';
            foreach ($infoRows as $row) {
                $valEsc = $esc($row['value']);
                if (filter_var($row['value'], FILTER_VALIDATE_URL)) {
                    $valHtml = "<a href=\"{$valEsc}\" target=\"_blank\" rel=\"noreferrer\">{$valEsc}</a>";
                } else {
                    $valHtml = $valEsc;
                }
                $rowsHtml .= "<tr><td class=\"label-cell\">{$esc($row['label'])}</td><td class=\"value-cell\">{$valHtml}</td></tr>";
            }
            $tableHtml = "<table class=\"info-table\"><tbody>{$rowsHtml}</tbody></table>";
        }

        $candidateName = $infoRows[0]['value'] ?? 'Candidat';

        $html = <<<HTML
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Curriculum Vitae — {$esc($candidateName)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 13.5px;
      line-height: 1.45;
      color: #111827;
      background: #ffffff;
      max-width: 780px;
      margin: 0 auto;
      padding: 32px 44px;
    }
    .no-print {
      margin-bottom: 18px;
      display: flex;
      gap: 10px;
    }
    button.btn-print {
      padding: 9px 18px;
      background: #000080;
      color: #fff;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
    }
    button.btn-print:hover { background: #1e3a8a; }
    h1.cv-title {
      text-align: center;
      font-size: 26px;
      font-weight: 700;
      color: #000080;
      margin-bottom: 12px;
    }
    table.info-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 16px;
      font-size: 13px;
    }
    table.info-table td {
      border: 1px solid #9ca3af;
      padding: 6px 10px;
      vertical-align: middle;
    }
    table.info-table td.label-cell {
      width: 34%;
      background-color: #d9d9d9;
      color: #1f2937;
      font-weight: 500;
    }
    table.info-table td.value-cell {
      background-color: #ffffff;
      color: #111827;
    }
    table.info-table a {
      color: #000080;
      text-decoration: none;
    }
    table.info-table a:hover {
      text-decoration: underline;
    }
    h2.section-title {
      font-size: 17px;
      font-weight: 700;
      color: #000080;
      margin: 16px 0 6px;
    }
    p {
      margin: 3px 0;
      color: #111827;
      font-size: 13.5px;
    }
    p.exp-title {
      font-weight: 700;
      margin-top: 6px;
    }
    ul {
      padding-left: 20px;
      margin: 4px 0 8px;
    }
    ul li {
      margin-bottom: 2px;
      color: #111827;
      font-size: 13.5px;
    }
    @media print {
      .no-print { display: none !important; }
      body { padding: 14px 20px; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button class="btn-print" onclick="window.print()">🖨️ Imprimer / Enregistrer en PDF</button>
  </div>

  <h1 class="cv-title">Curriculum Vitae</h1>
  {$tableHtml}

  <main>
    {$htmlBody}
  </main>
</body>
</html>
HTML;

        return response($html)
            ->header('Content-Type', 'text/html; charset=utf-8')
            ->header('Content-Disposition', "inline; filename=\"cv-ameliore-{$analysis->id}.html\"");
    }
}
