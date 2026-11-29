<?php

namespace App\Services;

use App\Models\Resume;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;

class ResumeService
{
    protected string $disk = 'local';
    protected string $subDir = 'resumes';

    /**
     * Store uploaded file securely with server-generated name.
     */
    public function storeResume(User $user, UploadedFile $file, ?string $extractedText = null): Resume
    {
        $extension = strtolower($file->getClientOriginalExtension());
        if (!in_array($extension, ['pdf', 'docx', 'doc'])) {
            throw new InvalidArgumentException("Format non autorisé. Seuls les fichiers PDF et DOCX sont acceptés.");
        }

        // Limit 10MB
        if ($file->getSize() > 10 * 1024 * 1024) {
            throw new InvalidArgumentException("Le fichier dépasse la limite maximale autorisée de 10 Mo.");
        }

        $randomName = Str::uuid()->toString() . '.' . $extension;
        $storedPath = $file->storeAs($this->subDir, $randomName, $this->disk);

        return Resume::create([
            'user_id' => $user->id,
            'original_filename' => $file->getClientOriginalName(),
            'stored_path' => $storedPath,
            'file_type' => $extension,
            'file_size' => $file->getSize(),
            'extracted_text' => $extractedText,
        ]);
    }

    /**
     * Delete resume record and associated file securely.
     */
    public function deleteResume(Resume $resume): bool
    {
        if ($resume->stored_path && Storage::disk($this->disk)->exists($resume->stored_path)) {
            Storage::disk($this->disk)->delete($resume->stored_path);
        }

        return $resume->delete();
    }
}
