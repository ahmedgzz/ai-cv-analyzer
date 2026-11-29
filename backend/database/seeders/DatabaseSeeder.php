<?php

namespace Database\Seeders;

use App\Models\JobDescription;
use App\Models\JobMatch;
use App\Models\Resume;
use App\Models\ResumeAnalysis;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database with demo data.
     */
    public function run(): void
    {
        // 1. Create Demo User
        $user = User::firstOrCreate(
            ['email' => 'demo@example.com'],
            [
                'name' => 'Alexandre Dupont (Démo)',
                'password' => Hash::make('Password123!'),
            ]
        );

        // 2. Demo Resume 1 (Senior Full-Stack)
        $resume1 = Resume::create([
            'user_id' => $user->id,
            'original_filename' => 'CV_Alexandre_Dupont_FullStack.pdf',
            'stored_path' => 'resumes/demo_alexandre_fullstack.pdf',
            'file_type' => 'pdf',
            'file_size' => 142800,
            'extracted_text' => "Alexandre Dupont\nDéveloppeur Full-Stack Senior\nalexandre.dupont@example.com\n+33 6 12 34 56 78\nParis, France\nLinkedIn: linkedin.com/in/alexandredupont\nGitHub: github.com/alexdupont\n\nCompétences: React, TypeScript, PHP, Laravel, Node.js, PostgreSQL, Docker, Git, Machine Learning, Python, CI/CD, Agile\nSoft skills: Travail d'équipe, Adaptabilité, Autonomie, Résolution de problèmes\nLangues: Français, Anglais\n\nExpériences:\nLead Développeur Full-Stack chez TechCorp Paris (2021 - Présent)\nDéveloppeur Web chez WebFactory (2018 - 2021)\n\nFormation:\nMaster en Informatique à Sorbonne Université (2018)",
        ]);

        $analysis1 = ResumeAnalysis::create([
            'resume_id' => $resume1->id,
            'user_id' => $user->id,
            'score' => 84,
            'subscores' => [
                'structure' => 18,
                'skills' => 22,
                'experience' => 20,
                'education' => 12,
                'readability' => 12,
            ],
            'personal_info' => [
                'name' => 'Alexandre Dupont',
                'email' => 'alexandre.dupont@example.com',
                'phone' => '+33 6 12 34 56 78',
                'location' => 'Paris, France',
                'linkedin' => 'https://linkedin.com/in/alexandredupont',
                'github' => 'https://github.com/alexdupont',
                'summary' => 'Développeur Full-Stack Senior passionné par l\'ingénierie web moderne et l\'intelligence artificielle.',
            ],
            'technical_skills' => ['React', 'TypeScript', 'PHP', 'Laravel', 'Node.js', 'PostgreSQL', 'Docker', 'Git', 'Machine Learning', 'Python', 'CI/CD'],
            'soft_skills' => ['Travail d\'équipe', 'Adaptabilité', 'Autonomie', 'Résolution de problèmes'],
            'education' => [
                [
                    'degree' => 'Master en Informatique et Intelligence Artificielle',
                    'institution' => 'Sorbonne Université',
                    'start_year' => '2016',
                    'end_year' => '2018',
                    'description' => 'Spécialisation génie logiciel et systèmes intelligents.',
                ]
            ],
            'experience' => [
                [
                    'title' => 'Lead Développeur Full-Stack',
                    'company' => 'TechCorp Paris',
                    'start_date' => '2021',
                    'end_date' => 'Présent',
                    'current' => true,
                    'description' => 'Architecture de la plateforme SaaS, gestion d\'une équipe de 5 ingénieurs, amélioration de 40% des temps de réponse.',
                    'highlights' => ['Conception micro-frontends en React/TypeScript', 'Optimisation des requêtes PostgreSQL pour 500k utilisateurs'],
                ],
                [
                    'title' => 'Développeur Web & API',
                    'company' => 'WebFactory',
                    'start_date' => '2018',
                    'end_date' => '2021',
                    'current' => false,
                    'description' => 'Conception d\'APIs REST Laravel et intégration continue avec Docker.',
                    'highlights' => ['Migration de l\'infrastructure vers Docker', 'Développement de 12 microservices'],
                ]
            ],
            'languages' => ['Français (Natif)', 'Anglais (Professionnel C1)'],
            'certifications' => ['AWS Certified Solutions Architect', 'Docker Certified Associate'],
            'projects' => [
                [
                    'name' => 'AI CV Analyzer',
                    'description' => 'Plateforme SaaS de matching intelligent entre candidats et offres d\'emploi.',
                    'technologies' => ['React', 'Laravel', 'FastAPI', 'PostgreSQL'],
                ]
            ],
            'strengths' => [
                'Excellente stack technique moderne et très recherchée (React, Laravel, Docker, PostgreSQL).',
                'Présence de métriques chiffrées valorisant l\'impact réel des réalisations (+40% de performance, 500k utilisateurs).',
                'Profils professionnels complets et vérifiables (LinkedIn, GitHub).',
                'Structure claire, équilibrée et parfaitement lisible par les ATS.',
            ],
            'weaknesses' => [
                'Les descriptions des premières expériences pourraient être encore plus détaillées.',
                'Peu de certifications cloud avancées mentionnées.',
            ],
            'recommendations' => [
                [
                    'category' => 'Impact',
                    'priority' => 'medium',
                    'title' => 'Ajouter des métriques d\'impact sur la première expérience',
                    'observation' => 'Le poste chez WebFactory manque d\'indicateurs quantitatifs précis.',
                    'suggestion' => 'Indiquez les volumes de requêtes gérées ou les gains de productivité apportés par les microservices.',
                ],
                [
                    'category' => 'Certifications',
                    'priority' => 'low',
                    'title' => 'Mettre en avant vos certifications en haut de profil',
                    'observation' => 'Votre certification AWS apporte une forte valeur ajoutée qui mérite d\'être visible immédiatement.',
                    'suggestion' => 'Intégrez un badge de certification dans l\'en-tête ou le résumé d\'accroche.',
                ]
            ],
            'raw_data' => [],
        ]);

        // 3. Demo Job Description
        $jobDesc = JobDescription::create([
            'user_id' => $user->id,
            'title' => 'Lead Développeur Full-Stack (React / Node / Cloud)',
            'company' => 'InnovTech Solutions',
            'content' => "Nous recherchons un Lead Développeur Full-Stack pour piloter notre nouvelle plateforme Cloud.\n\nResponsabilités :\n- Développer des interfaces réactives et modernes en React et TypeScript\n- Concevoir des APIs robustes avec Node.js et PostgreSQL\n- Déployer sur infrastructure Cloud AWS et conteneuriser avec Docker et Kubernetes\n- Mener les rituels agiles et mentorer les développeurs juniors\n\nCompétences exigées :\nReact, TypeScript, Node.js, PostgreSQL, Docker, AWS, Kubernetes, Git, CI/CD, Agile.\nSoft skills : Leadership, Esprit d'équipe, Rigueur.",
        ]);

        // 4. Demo Job Match
        JobMatch::create([
            'user_id' => $user->id,
            'resume_id' => $resume1->id,
            'resume_analysis_id' => $analysis1->id,
            'job_description_id' => $jobDesc->id,
            'compatibility_score' => 86,
            'matching_skills' => ['React', 'TypeScript', 'PostgreSQL', 'Docker', 'AWS', 'Git', 'CI/CD', 'Agile', 'Node.js', 'Travail d\'équipe'],
            'missing_skills' => ['Kubernetes'],
            'partial_skills' => ['Leadership'],
            'relevant_experiences' => [
                'Lead Développeur Full-Stack chez TechCorp Paris (React, TypeScript, Docker, CI/CD)',
                'Développeur Web & API chez WebFactory (PostgreSQL, Docker, Git)'
            ],
            'adaptation_recommendations' => [
                'Mentionnez vos compétences ou projets d\'orchestration avec Kubernetes dans votre section DevOps.',
                'Valorisez davantage vos réussites de management et de leadership dans l\'en-tête du CV.',
                'Mettez en avant votre certification AWS Solutions Architect dès le sous-titre de profil.',
            ],
            'summary_reasons' => 'Très forte compatibilité (86%) : 9 compétences techniques clés validées, expérience directe en tant que Lead Tech, seule la compétence Kubernetes avancée demande à être explicitée.',
            'matching_engine' => 'Semantic Cosine & Skill Graph Matcher (Fallback ConFit)',
        ]);
    }
}
