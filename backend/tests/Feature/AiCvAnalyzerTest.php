<?php

namespace Tests\Feature;

use App\Models\Resume;
use App\Models\ResumeAnalysis;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class AiCvAnalyzerTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_and_receive_token(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Jean Martin',
            'email' => 'jean.martin@example.com',
            'password' => 'Secret1234!',
            'password_confirmation' => 'Secret1234!',
        ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'message',
                'user' => ['id', 'name', 'email'],
                'token'
            ]);

        $this->assertDatabaseHas('users', [
            'email' => 'jean.martin@example.com',
        ]);
    }

    public function test_user_can_login_with_valid_credentials(): void
    {
        $user = User::factory()->create([
            'email' => 'claire@example.com',
            'password' => bcrypt('ValidPass123!'),
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'claire@example.com',
            'password' => 'ValidPass123!',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure(['token', 'user']);
    }

    public function test_user_cannot_login_with_wrong_password(): void
    {
        $user = User::factory()->create([
            'email' => 'claire2@example.com',
            'password' => bcrypt('ValidPass123!'),
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'claire2@example.com',
            'password' => 'WrongPassword!',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_protected_routes_require_authentication(): void
    {
        $response = $this->getJson('/api/dashboard/stats');
        $response->assertStatus(401);
    }

    public function test_invalid_file_extension_is_rejected(): void
    {
        $user = User::factory()->create();
        $fakeExe = UploadedFile::fake()->create('malware.exe', 100);

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/resumes/analyze', [
            'file' => $fakeExe,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['file']);
    }

    public function test_user_data_isolation_cannot_access_other_users_analysis(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        $resumeA = Resume::create([
            'user_id' => $userA->id,
            'original_filename' => 'cvA.pdf',
            'stored_path' => 'resumes/cva.pdf',
            'file_type' => 'pdf',
            'file_size' => 1024,
            'extracted_text' => 'Texte de test',
        ]);

        $analysisA = ResumeAnalysis::create([
            'resume_id' => $resumeA->id,
            'user_id' => $userA->id,
            'score' => 75,
            'subscores' => ['structure' => 15, 'skills' => 20],
        ]);

        // User B tries to view User A's analysis
        $response = $this->actingAs($userB, 'sanctum')->getJson("/api/analyses/{$analysisA->id}");
        $response->assertStatus(403);

        // User B tries to delete User A's analysis
        $deleteResponse = $this->actingAs($userB, 'sanctum')->deleteJson("/api/analyses/{$analysisA->id}");
        $deleteResponse->assertStatus(403);
    }

    public function test_dashboard_stats_endpoint_returns_real_metrics(): void
    {
        $user = User::factory()->create();

        $resume = Resume::create([
            'user_id' => $user->id,
            'original_filename' => 'mon_cv.pdf',
            'stored_path' => 'resumes/mon_cv.pdf',
            'file_type' => 'pdf',
            'file_size' => 2048,
            'extracted_text' => 'Dev React Laravel Python',
        ]);

        ResumeAnalysis::create([
            'resume_id' => $resume->id,
            'user_id' => $user->id,
            'score' => 88,
            'subscores' => ['structure' => 18, 'skills' => 22, 'experience' => 20, 'education' => 14, 'readability' => 14],
            'technical_skills' => ['React', 'Laravel', 'Python'],
        ]);

        $response = $this->actingAs($user, 'sanctum')->getJson('/api/dashboard/stats');

        $response->assertStatus(200)
            ->assertJsonPath('metrics.total_resumes', 1)
            ->assertJsonPath('metrics.total_analyses', 1)
            ->assertJsonPath('metrics.latest_score', 88)
            ->assertJsonPath('metrics.best_score', 88);
    }
}
