<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CreatedCv;
use App\Services\PythonAiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CvBuilderController extends Controller
{
    public function __construct(
        protected PythonAiService $aiService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $cvs = CreatedCv::where('user_id', $request->user()->id)
            ->orderBy('updated_at', 'desc')
            ->get();

        return response()->json(['cvs' => $cvs]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title'    => 'nullable|string|max:150',
            'template' => 'required|in:classic,modern,minimal,creative',
            'status'   => 'nullable|in:draft,generated',
            'data'     => 'required|array',
        ]);

        $cv = CreatedCv::create([
            'user_id'  => $request->user()->id,
            'title'    => $validated['title'] ?? ($validated['data']['personal_info']['full_name'] ?? 'Mon Nouveau CV'),
            'template' => $validated['template'],
            'status'   => $validated['status'] ?? 'draft',
            'data'     => $validated['data'],
        ]);

        return response()->json(['cv' => $cv], 201);
    }

    public function show(Request $request, CreatedCv $createdCv): JsonResponse
    {
        if ($createdCv->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas l'autorisation d'accéder à ce CV.");
        }

        return response()->json(['cv' => $createdCv]);
    }

    public function update(Request $request, CreatedCv $createdCv): JsonResponse
    {
        if ($createdCv->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas l'autorisation de modifier ce CV.");
        }

        $validated = $request->validate([
            'title'    => 'nullable|string|max:150',
            'template' => 'nullable|in:classic,modern,minimal,creative',
            'status'   => 'nullable|in:draft,generated',
            'data'     => 'nullable|array',
        ]);

        $createdCv->update(array_filter([
            'title'    => $validated['title'] ?? $createdCv->title,
            'template' => $validated['template'] ?? $createdCv->template,
            'status'   => $validated['status'] ?? $createdCv->status,
            'data'     => $validated['data'] ?? $createdCv->data,
        ], fn ($v) => $v !== null));

        return response()->json(['cv' => $createdCv]);
    }

    public function destroy(Request $request, CreatedCv $createdCv): JsonResponse
    {
        if ($createdCv->user_id !== $request->user()->id) {
            abort(403, "Vous n'avez pas l'autorisation de supprimer ce CV.");
        }

        $createdCv->delete();

        return response()->json(['message' => 'CV supprimé avec succès.']);
    }

    public function generateProfile(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'field_of_study' => 'nullable|string|max:300',
            'key_skills'     => 'nullable|string|max:500',
            'target_role'    => 'nullable|string|max:200',
            'qualities'      => 'nullable|string|max:300',
            'existing_text'  => 'nullable|string|max:1500',
        ]);

        return response()->json($this->aiService->generateBuilderProfile([
            'field_of_study' => $validated['field_of_study'] ?? '',
            'key_skills'     => $validated['key_skills'] ?? '',
            'target_role'    => $validated['target_role'] ?? '',
            'qualities'      => $validated['qualities'] ?? '',
            'existing_text'  => $validated['existing_text'] ?? '',
        ]));
    }

    public function assist(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'section'  => 'required|string|max:50',
            'raw_text' => 'nullable|string|max:3000',
            'context'  => 'nullable|array',
        ]);

        $rawText = trim((string) ($validated['raw_text'] ?? ''));

        return response()->json(
            $this->aiService->assistBuilderSection(
                $validated['section'],
                $rawText,
                $validated['context'] ?? []
            )
        );
    }

    public function check(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'cv_data' => 'required|array',
        ]);

        return response()->json(
            $this->aiService->checkBuilderCompleteness($validated['cv_data'])
        );
    }

    /**
     * POST /api/cv-builder/export
     * Renders the chosen template (classic | modern | minimal | creative)
     * into a clean, print-ready HTML/PDF document.
     */
    public function exportPdf(Request $request)
    {
        $validated = $request->validate([
            'template' => 'required|in:classic,modern,minimal,creative',
            'data'     => 'required|array',
        ]);

        $template = $validated['template'];
        $data     = $validated['data'];
        $pi       = $data['personal_info'] ?? [];
        $esc      = fn ($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');

        $fullName  = trim((string) ($pi['full_name'] ?? ''));
        $email     = trim((string) ($pi['email'] ?? ''));
        $phone     = trim((string) ($pi['phone'] ?? ''));
        $location  = trim((string) ($pi['location'] ?? ''));
        $linkedin  = trim((string) ($pi['linkedin'] ?? ''));
        $github    = trim((string) ($pi['github'] ?? ''));
        $portfolio = trim((string) ($pi['portfolio'] ?? ''));
        $photo     = (string) ($pi['photo'] ?? '');
        if ($photo && !str_starts_with($photo, 'data:image/')) {
            $photo = '';
        }

        $sectionOrder = $data['section_order'] ?? [
            'profile', 'education', 'experience', 'projects', 'technical_skills', 'soft_skills', 'languages', 'certifications',
        ];
        $hiddenSections = $data['hidden_sections'] ?? [];

        $renderSection = function (string $key) use ($data, $esc, $template): string {
            switch ($key) {
                case 'profile':
                    $txt = trim((string) ($data['profile_summary'] ?? ''));
                    if (!$txt) return '';
                    return "<section><h2>Profil professionnel</h2><p>{$esc($txt)}</p></section>";

                case 'education':
                    $items = array_filter($data['education'] ?? [], fn ($e) => !empty($e['degree']) || !empty($e['institution']));
                    if (!$items) return '';
                    $html = '<section><h2>Formation académique</h2>';
                    foreach ($items as $e) {
                        $deg  = $esc($e['degree'] ?? '');
                        $inst = $esc($e['institution'] ?? '');
                        $loc  = $esc($e['location'] ?? '');
                        $per  = trim(($e['start_date'] ?? '') . (($e['start_date'] ?? '') && ($e['end_date'] ?? '') ? ' – ' : '') . ($e['end_date'] ?? ''));
                        $desc = trim((string) ($e['description'] ?? ''));
                        $html .= "<div class='item'><div class='item-head'><strong>{$deg}</strong>" . ($per ? "<span class='date'>{$esc($per)}</span>" : '') . "</div>";
                        if ($inst || $loc) {
                            $html .= "<div class='item-sub'>" . implode(' • ', array_filter([$inst, $loc])) . "</div>";
                        }
                        if ($desc) {
                            $html .= "<p class='item-desc'>{$esc($desc)}</p>";
                        }
                        $html .= "</div>";
                    }
                    return $html . '</section>';

                case 'experience':
                    $items = array_filter($data['experience'] ?? [], fn ($e) => !empty($e['title']) || !empty($e['description']));
                    if (!$items) return '';
                    $html = '<section><h2>Expériences professionnelles</h2>';
                    foreach ($items as $e) {
                        $title = $esc($e['title'] ?? '');
                        $comp  = $esc($e['company'] ?? '');
                        $loc   = $esc($e['location'] ?? '');
                        $per   = trim(($e['start_date'] ?? '') . (($e['start_date'] ?? '') && ($e['end_date'] ?? '') ? ' – ' : '') . ($e['end_date'] ?? ''));
                        $desc  = trim((string) ($e['description'] ?? ''));
                        $res   = trim((string) ($e['results'] ?? ''));
                        $html .= "<div class='item'><div class='item-head'><strong>{$title}</strong>" . ($per ? "<span class='date'>{$esc($per)}</span>" : '') . "</div>";
                        if ($comp || $loc) {
                            $html .= "<div class='item-sub'>" . implode(' • ', array_filter([$comp, $loc])) . "</div>";
                        }
                        if ($desc) {
                            $html .= "<p class='item-desc'>{$esc($desc)}</p>";
                        }
                        if ($res) {
                            $html .= "<p class='item-result'><strong>Résultat :</strong> {$esc($res)}</p>";
                        }
                        $html .= "</div>";
                    }
                    return $html . '</section>';

                case 'projects':
                    $items = array_filter($data['projects'] ?? [], fn ($p) => !empty($p['name']) || !empty($p['description']));
                    if (!$items) return '';
                    $html = '<section><h2>Projets personnels et universitaires</h2>';
                    foreach ($items as $p) {
                        $name  = $esc($p['name'] ?? '');
                        $role  = $esc($p['role'] ?? '');
                        $techs = $esc($p['technologies'] ?? '');
                        $desc  = trim((string) ($p['description'] ?? ''));
                        $res   = trim((string) ($p['results'] ?? ''));
                        $link  = trim((string) ($p['link'] ?? ''));
                        $html .= "<div class='item'><div class='item-head'><strong>{$name}</strong>" . ($role ? "<span class='date'>{$role}</span>" : '') . "</div>";
                        if ($techs) {
                            $html .= "<div class='item-sub'>Technologies : {$techs}</div>";
                        }
                        if ($desc) {
                            $html .= "<p class='item-desc'>{$esc($desc)}</p>";
                        }
                        if ($res) {
                            $html .= "<p class='item-result'><strong>Résultat :</strong> {$esc($res)}</p>";
                        }
                        if ($link) {
                            $html .= "<div class='item-link'>{$esc($link)}</div>";
                        }
                        $html .= "</div>";
                    }
                    return $html . '</section>';

                case 'technical_skills':
                    $items = array_filter($data['technical_skills'] ?? [], fn ($s) => !empty($s['name']));
                    if (!$items) return '';
                    $html = '<section><h2>Compétences techniques</h2><div class="skills-wrap">';
                    foreach ($items as $s) {
                        $n   = $esc($s['name'] ?? '');
                        $lvl = $esc($s['level'] ?? '');
                        $cat = $esc($s['category'] ?? '');
                        $label = $lvl ? "{$n} ({$lvl})" : $n;
                        $html .= $template === 'classic'
                            ? "<div class='bullet-line'>• {$label}" . ($cat ? " — <span class='muted'>{$cat}</span>" : '') . "</div>"
                            : "<span class='pill'>{$label}</span>";
                    }
                    return $html . '</div></section>';

                case 'soft_skills':
                    $items = array_filter($data['soft_skills'] ?? [], fn ($s) => trim((string) $s) !== '');
                    if (!$items) return '';
                    $html = '<section><h2>Compétences comportementales</h2><div class="skills-wrap">';
                    foreach ($items as $s) {
                        $html .= $template === 'classic'
                            ? "<div class='bullet-line'>• {$esc($s)}</div>"
                            : "<span class='pill pill-soft'>{$esc($s)}</span>";
                    }
                    return $html . '</div></section>';

                case 'languages':
                    $items = array_filter($data['languages'] ?? [], fn ($l) => !empty($l['language']));
                    if (!$items) return '';
                    $html = '<section><h2>Langues</h2><ul>';
                    foreach ($items as $l) {
                        $ln = $esc($l['language'] ?? '');
                        $lv = $esc($l['level'] ?? '');
                        $html .= "<li>{$ln}" . ($lv ? " : {$lv}" : '') . "</li>";
                    }
                    return $html . '</ul></section>';

                case 'certifications':
                    $items = array_filter($data['certifications'] ?? [], fn ($c) => !empty($c['name']));
                    if (!$items) return '';
                    $html = '<section><h2>Certifications et formations supplémentaires</h2><ul>';
                    foreach ($items as $c) {
                        $cn  = $esc($c['name'] ?? '');
                        $org = $esc($c['issuer'] ?? '');
                        $dt  = $esc($c['date'] ?? '');
                        $parts = array_filter([$cn, $org, $dt]);
                        $html .= "<li>" . implode(' — ', $parts) . "</li>";
                    }
                    return $html . '</ul></section>';
            }
            return '';
        };

        $sectionsHtml = '';
        foreach ($sectionOrder as $secKey) {
            if (in_array($secKey, $hiddenSections, true)) continue;
            $sectionsHtml .= $renderSection($secKey);
        }

        $contactItems = array_filter([$email, $phone, $location]);
        $contactLine  = implode(' &bull; ', array_map($esc, $contactItems));
        $linksItems   = array_filter([$linkedin, $github, $portfolio]);
        $linksLine    = implode(' &bull; ', array_map(fn ($l) => "<a href=\"{$esc($l)}\" target=\"_blank\">{$esc($l)}</a>", $linksItems));

        $photoHtml = $photo ? "<img src=\"{$photo}\" alt=\"Photo de profil\" class=\"avatar\" />" : '';

        $themeCss = match ($template) {
            'modern' => "
                body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; max-width: 820px; margin: 0 auto; padding: 32px 40px; }
                header.cv-head { display: flex; align-items: center; gap: 18px; border-bottom: 3px solid #4f46e5; padding-bottom: 16px; margin-bottom: 20px; }
                .avatar { width: 76px; height: 76px; border-radius: 16px; object-fit: cover; border: 2px solid #c7d2fe; }
                h1 { font-size: 26px; font-weight: 800; color: #1e1b4b; }
                .sub-head { font-size: 12.5px; color: #475569; margin-top: 4px; }
                .links-head { font-size: 12px; color: #4f46e5; margin-top: 3px; }
                .links-head a { color: #4f46e5; text-decoration: none; }
                section { margin-bottom: 16px; }
                h2 { font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; color: #4f46e5; border-bottom: 1px solid #e0e7ff; padding-bottom: 4px; margin-bottom: 8px; }
                .pill { display: inline-block; background: #eef2ff; color: #3730a3; border: 1px solid #c7d2fe; padding: 3px 9px; border-radius: 6px; font-size: 11.5px; margin: 2px 4px 2px 0; font-weight: 600; }
                .pill-soft { background: #f1f5f9; color: #334155; border-color: #cbd5e1; }
            ",
            'minimal' => "
                body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #0f172a; max-width: 780px; margin: 0 auto; padding: 36px 44px; }
                header.cv-head { display: flex; align-items: center; gap: 16px; border-bottom: 1px solid #cbd5e1; padding-bottom: 14px; margin-bottom: 22px; }
                .avatar { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; }
                h1 { font-size: 24px; font-weight: 700; letter-spacing: -0.3px; color: #0f172a; }
                .sub-head { font-size: 12.5px; color: #64748b; margin-top: 4px; }
                .links-head { font-size: 12px; color: #334155; margin-top: 3px; }
                .links-head a { color: #0f172a; text-decoration: underline; }
                section { margin-bottom: 18px; }
                h2 { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.4px; color: #64748b; margin-bottom: 8px; }
                .pill { display: inline-block; background: #f8fafc; color: #1e293b; border: 1px solid #e2e8f0; padding: 2px 8px; border-radius: 4px; font-size: 11.5px; margin: 2px 4px 2px 0; }
            ",
            'creative' => "
                body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; max-width: 820px; margin: 0 auto; padding: 28px 36px; }
                header.cv-head { display: flex; align-items: center; gap: 18px; background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #fff; padding: 22px 26px; border-radius: 16px; margin-bottom: 22px; }
                .avatar { width: 78px; height: 78px; border-radius: 50%; object-fit: cover; border: 3px solid rgba(255,255,255,0.5); }
                h1 { font-size: 25px; font-weight: 800; color: #fff; }
                .sub-head { font-size: 12.5px; color: #e0e7ff; margin-top: 4px; }
                .links-head { font-size: 12px; color: #fff; margin-top: 4px; }
                .links-head a { color: #fff; text-decoration: underline; }
                section { margin-bottom: 16px; background: #fafbff; border: 1px solid #e0e7ff; border-radius: 12px; padding: 14px 18px; }
                h2 { font-size: 13px; font-weight: 800; color: #6d28d9; margin-bottom: 8px; }
                .pill { display: inline-block; background: #f3e8ff; color: #6b21a8; padding: 3px 10px; border-radius: 999px; font-size: 11.5px; margin: 2px 4px 2px 0; font-weight: 600; }
                .pill-soft { background: #e0e7ff; color: #3730a3; }
            ",
            default => "
                body { font-family: Arial, Helvetica, sans-serif; color: #111827; max-width: 780px; margin: 0 auto; padding: 32px 44px; }
                header.cv-head { text-align: center; border-bottom: 2px solid #000080; padding-bottom: 12px; margin-bottom: 18px; }
                .avatar { width: 72px; height: 72px; border-radius: 8px; object-fit: cover; margin-bottom: 8px; }
                h1 { font-size: 24px; font-weight: 700; color: #000080; }
                .sub-head { font-size: 12.5px; color: #374151; margin-top: 4px; }
                .links-head { font-size: 12px; color: #000080; margin-top: 3px; }
                .links-head a { color: #000080; text-decoration: none; }
                section { margin-bottom: 14px; }
                h2 { font-size: 16px; font-weight: 700; color: #000080; margin-bottom: 6px; }
                .bullet-line { font-size: 13px; margin: 2px 0; }
                .muted { color: #6b7280; font-size: 12px; }
            ",
        };

        $html = <<<HTML
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>CV — {$esc($fullName ?: 'Nouveau CV')}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-size: 13.5px; line-height: 1.48; background: #fff; }
    .no-print { margin-bottom: 16px; }
    .btn-print { padding: 9px 18px; background: #4f46e5; color: #fff; border: none; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 600; }
    .item { margin-bottom: 10px; }
    .item-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
    .date { font-size: 12px; color: #64748b; white-space: nowrap; }
    .item-sub { font-size: 12.5px; color: #475569; font-weight: 500; }
    .item-desc { font-size: 13px; margin-top: 3px; white-space: pre-line; }
    .item-result { font-size: 12.5px; color: #334155; margin-top: 2px; }
    .item-link { font-size: 11.5px; color: #4f46e5; margin-top: 2px; }
    ul { padding-left: 18px; }
    ul li { margin-bottom: 3px; font-size: 13px; }
    {$themeCss}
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
  <header class="cv-head">
    {$photoHtml}
    <div>
      <h1>{$esc($fullName ?: 'Votre Nom et Prénom')}</h1>
      <div class="sub-head">{$contactLine}</div>
      <div class="links-head">{$linksLine}</div>
    </div>
  </header>
  <main>
    {$sectionsHtml}
  </main>
</body>
</html>
HTML;

        return response($html)
            ->header('Content-Type', 'text/html; charset=utf-8')
            ->header('Content-Disposition', 'inline; filename="mon-cv-professionnel.html"');
    }
}
