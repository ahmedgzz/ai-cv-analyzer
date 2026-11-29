# AI CV Analyzer — Plateforme Intelligente d'Analyse de CV & Job Matching

**AI CV Analyzer** est une application web moderne, complète et modulaire conçue pour évaluer les CV (PDF/DOCX), extraire automatiquement leurs entités clés (compétences, expériences, formations, langues, certifications, projets), calculer un score global explicable sur 100 fondé sur les critères ATS/recrutement, et évaluer la compatibilité sémantique avec des offres d'emploi grâce à un moteur de matching intelligent incluant une couche d'abstraction pour le modèle **ConFit** (*RecSys 24'*).

---

## 1. Architecture Générale

L'application repose sur une architecture découplée en trois couches garantissant scalabilité, robustesse et sécurité :

```
┌────────────────────────────────────────────────────────┐
│                   Frontend (Client)                    │
│      React 19 + TypeScript + Vite + Tailwind CSS      │
│     Lucide Icons + Recharts + React Hook Form + Zod    │
│                  Port par défaut : 5173                 │
└───────────────────────────┬────────────────────────────┘
                            │ Requêtes REST / JSON
                            ▼
┌────────────────────────────────────────────────────────┐
│                   Backend (Serveur)                    │
│                 Laravel 13 + PHP 8.5+                  │
│       Authentification Laravel Sanctum (Tokens Bearer)  │
│   Validation FormRequests + Sécurité + Export Rapports │
│                  Port par défaut : 8000                 │
└──────────────┬──────────────────────────┬──────────────┘
               │                          │
   Stockage & Relations           Appels HTTP internes
               ▼                          ▼
┌───────────────────────────┐  ┌──────────────────────────────────────┐
│       Base de Données     │  │       Microservice IA (Python)       │
│       PostgreSQL 18       │  │        FastAPI + Uvicorn + FitZ      │
│  Migrations + Index + RLS │  │ python-docx + Scikit-Learn + ConFit  │
│         Port : 5432       │  │        Port par défaut : 8001        │
└───────────────────────────┘  └──────────────────────────────────────┘
```

---

## 2. Fonctionnalités Implémentées

### A. Authentification & Sécurité
- **Inscription & Connexion** sécurisées via **Laravel Sanctum**.
- Mots de passe chiffrés avec **Bcrypt** (coût paramétrable).
- Protection contre les injections SQL via l'ORM Eloquent et requêtes préparées.
- Isolation stricte des données entre utilisateurs : chaque utilisateur n'accède qu'à ses propres CV, analyses et résultats de matching.
- Gestion du profil, mise à jour sécurisée des identifiants et mot de passe.
- Suppression de compte conforme RGPD : suppression physique des fichiers uploadés et suppression en cascade de toutes les entités associées.

### B. Extraction & Analyse Complète de CV
- Prise en charge des formats **PDF** (via PyMuPDF / `fitz`) et **DOCX** (via `python-docx`).
- Détection des documents vides ou corrompus avec validation de taille maximale (10 Mo).
- Segmentation dynamique en sections :
  - **Informations personnelles** : nom, e-mail, téléphone, ville, LinkedIn, GitHub, résumé.
  - **Compétences techniques** : catalogue riche (> 100 technologies : React, TypeScript, PHP, Laravel, Python, Docker, PostgreSQL, AWS, etc.).
  - **Soft skills** : esprit d'équipe, communication, adaptabilité, leadership, autonomie, etc.
  - **Formations & diplômes** : détection des diplômes (Master, Licence, Ingénieur, etc.), établissements et dates.
  - **Expériences professionnelles** : intitulés de poste, entreprises, périodes, responsabilités et réalisations.
  - **Langues** avec estimation du niveau.
  - **Certifications** et **Projets personnels**.

### C. Moteur de Notation Explicable (Score sur 100)
Le score n'est pas une boîte noire aléatoire, il repose sur un barème transparent articulé en 5 sous-scores :
1. **Structure (20 pts)** : Présence des coordonnées, résumé de profil, découpage cohérent des sections.
2. **Compétences (25 pts)** : Densité et pertinence des compétences techniques et comportementales.
3. **Expérience (25 pts)** : Historique des postes, descriptions détaillées et présence d'indicateurs d'impact chiffrés.
4. **Formation (15 pts)** : Diplômes et certifications académiques ou techniques.
5. **Lisibilité (15 pts)** : Longueur optimale du document (400 à 900 mots), ratio de vocabulaire et formatage compatible ATS.

Génération automatique de **Points forts**, d'**Axes d'amélioration** et de **Recommandations priorisées** (urgente, moyenne, faible) liées aux constats réels.

### D. Matching CV / Offre d'Emploi
- Saisie ou copier-coller de l'offre d'emploi (description de poste).
- Analyse croisée candidat / fiche de poste :
  - **Score de compatibilité sur 100** (pondération 70% compétences requises + 30% similarité contextuelle n-gram TF-IDF).
  - **Compétences validées** (correspondance directe).
  - **Compétences manquantes** par rapport aux exigences du recruteur.
  - **Compétences partielles** détectées.
  - **Expériences pertinentes** mises en avant.
  - **Recommandations concrètes** pour adapter le CV avant de postuler.
  - Résumé textuel clair des raisons du score.

### E. Tableau de Bord & Historique
- Indicateurs clés en temps réel (Nombre de CV analysés, dernier score, meilleur score, moyenne, nombre de matchs).
- Graphique d'évolution chronologique des scores avec Recharts.
- Historique paginé/filtrable avec recherche par nom de fichier.
- Consultation détaillée de chaque analyse antérieure.
- Suppression unitaire d'analyse avec modal de confirmation.
- **Export de rapport** : Génération d'un rapport complet, imprimable et téléchargeable au format PDF via le navigateur.

---

## 3. Étude du Dépôt ConFit & Stratégie d'Intégration

### Analyse du code source ConFit (`github.com/jasonyux/ConFit`)
1. **Rôle de ConFit** : ConFit (*RecSys 24'*) est un modèle de recherche académique axé sur le **matching contrastif** entre représentations textuelles de CV et descriptions d'offres.
2. **Disponibilité des poids** : Le dépôt ConFit officiel **ne fournit pas de poids pré-entraînés publics** ni de points de contrôle prêts pour la production. Les scripts d'entraînement (`runners/trainer/train_confit.py`) nécessitent des accès Weights & Biases (`wandb`), des jeux de données d'entraînement réels (les données `dataset/` fournies dans le dépôt sont masquées avec des balises `[[LONG_ENGLISH_TEXT]]` pour des raisons de confidentialité) ainsi qu'un environnement GPU haute performance avec DeepSpeed.
3. **Couche d'abstraction `ConFitAdapter`** :
   - Un adaptateur (`app/matcher.py`) inspecte au démarrage la présence de checkpoints `.ckpt` ou `.pt` dans `confit/model_checkpoints/`.
   - Si les poids sont absents, le microservice passe automatiquement et sans rupture sur le moteur de repli **Semantic TF-IDF & Skill Graph Matcher**, tout en exposant l'état exact du modèle dans l'API (`confit_status`).
   - L'utilisateur est informé dans l'interface du moteur utilisé en toute transparence, sans prétendre faussement que ConFit est actif.
   - Dès qu'un modèle ConFit est entraîné et ses poids déposés dans `confit/model_checkpoints/`, la fonction d'inférence de l'adaptateur peut être activée sans impacter le reste du pipeline.

---

## 4. Prérequis Système

- **Node.js** v20+ & **npm** (présent : Node v24.18.0)
- **PHP** 8.2+ avec extensions `pdo_pgsql`, `pgsql`, `pdo_sqlite`, `curl`, `mbstring` (présent via WSL Ubuntu : PHP 8.5.4)
- **Composer** 2.x (présent via WSL Ubuntu : Composer 2.9.5)
- **Python** 3.10+ (présent via WSL Ubuntu : Python 3.14.4)
- **PostgreSQL** 16+ (présent : PostgreSQL 18 sur Windows `127.0.0.1:5432`)

---

## 5. Guide d'Installation & Configuration

### A. Microservice IA (Python / FastAPI)

1. Se positionner dans le dossier `ai-service` :
   ```bash
   cd ai-service
   ```
2. Créer l'environnement virtuel et installer les dépendances :
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # Sur Windows : .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt pytest
   ```
3. Lancer les tests unitaires du service IA :
   ```bash
   export PYTHONPATH=.
   pytest tests/
   ```
4. Démarrer le microservice :
   ```bash
   uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
   ```

### B. Backend (Laravel / PHP)

1. Se positionner dans le dossier `backend` :
   ```bash
   cd backend
   ```
2. Installer les dépendances Composer (si non installées) :
   ```bash
   composer install
   ```
3. Configurer l'environnement :
   Copier le fichier `.env.example` en `.env` :
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```
   Vérifier les identifiants de base de données PostgreSQL dans `.env` :
   ```env
   DB_CONNECTION=pgsql
   DB_HOST=127.0.0.1
   DB_PORT=5432
   DB_DATABASE=ai_cv_analyzer
   DB_USERNAME=postgres
   DB_PASSWORD=postgres

   AI_SERVICE_URL=http://127.0.0.1:8001
   AI_SERVICE_TIMEOUT=60
   ```
4. Exécuter les migrations et insérer le jeu de données de démonstration :
   ```bash
   php artisan migrate --force
   php artisan db:seed --force
   ```
5. Lancer la suite de tests automatisés Backend :
   ```bash
   ./vendor/bin/phpunit
   ```
6. Démarrer le serveur de développement Laravel :
   ```bash
   php artisan serve --host 127.0.0.1 --port 8000
   ```

### C. Frontend (React / TypeScript / Vite)

1. Se positionner dans le dossier `frontend` :
   ```bash
   cd frontend
   ```
2. Installer les dépendances npm :
   ```bash
   npm install
   ```
3. Vérifier la compilation TypeScript et le build :
   ```bash
   npm run build
   ```
4. Démarrer le serveur de développement Vite :
   ```bash
   npm run dev
   ```
   L'application est accessible à l'adresse : **http://localhost:5173**

---

## 6. Identifiants du Compte de Démonstration

Un compte préconfiguré avec un CV complet, une analyse détaillée et un historique de matching est directement disponible :

- **Email :** `demo@example.com`
- **Mot de passe :** `Password123!`

Vous pouvez également créer un nouveau compte via la page d'inscription.

---

## 7. Scripts de Démarrage Rapide

### Lancement avec WSL & PowerShell (Windows)

Un script PowerShell `start-dev.ps1` est disponible à la racine du projet pour lancer simultanément les 3 services dans des fenêtres distinctes :

```powershell
.\start-dev.ps1
```

Ou manuellement via 3 terminaux :
- **Terminal 1 (Service IA) :**
  ```bash
  wsl -e sh -c "export PYTHONPATH=/mnt/c/Users/ahmed/.gemini/antigravity-ide/scratch/ai-cv-analyzer/ai-service && /home/ahmed/.venv-cv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8001"
  ```
- **Terminal 2 (Backend Laravel) :**
  ```bash
  wsl -e sh -c "cd /mnt/c/Users/ahmed/.gemini/antigravity-ide/scratch/ai-cv-analyzer/backend && php artisan serve --host 127.0.0.1 --port 8000"
  ```
- **Terminal 3 (Frontend React) :**
  ```powershell
  cd frontend
  npm run dev
  ```

---

## 8. Résultats des Tests Automatisés

- **Backend Laravel (PHPUnit 12.5.4) :**
  - Inscription et génération de token Sanctum : `PASSED`
  - Connexion avec identifiants valides : `PASSED`
  - Rejet des identifiants invalides : `PASSED`
  - Protection des routes privées : `PASSED`
  - Rejet des extensions de fichier non autorisées : `PASSED`
  - Isolation stricte des données entre utilisateurs (403 Forbidden) : `PASSED`
  - Calcul dynamique des métriques du Dashboard : `PASSED`
  - **Résultat global :** `9 tests, 27 assertions, 100% OK`.

- **Microservice IA (Pytest 9.1.1) :**
  - Extraction des coordonnées et profils (email, téléphone, LinkedIn, GitHub, ville) : `PASSED`
  - Extraction des compétences techniques et soft skills : `PASSED`
  - Moteur de scoring explicable (sous-scores et recommandations) : `PASSED`
  - Algorithme de matching et détection des compétences manquantes : `PASSED`
  - **Résultat global :** `4 tests, 100% OK`.

- **Frontend React (TypeScript 6.0 & Vite 8.3) :**
  - `tsc -b && vite build` : Compilation réussie sans aucune erreur de typage.

---

## 9. Licence & Confidentialité

- Les CV traités sont stockés dans le dossier privé de l'utilisateur (`storage/app/private/resumes`).
- La suppression d'un compte ou d'une analyse supprime définitivement les fichiers associés du disque dur.
- Aucune donnée personnelle n'est transmise à des tiers externes sans configuration explicite d'une clé API de LLM.
