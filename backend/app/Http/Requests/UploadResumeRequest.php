<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UploadResumeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'file' => [
                'required',
                'file',
                'mimes:pdf,docx,doc',
                'max:10240', // 10MB
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'file.required' => 'Veuillez sélectionner un fichier de CV à analyser.',
            'file.file' => 'Le fichier importé n\'est pas valide.',
            'file.mimes' => 'Format de fichier non accepté. Seuls les formats PDF et DOCX sont autorisés.',
            'file.max' => 'Le fichier ne doit pas dépasser la taille limite de 10 Mo.',
        ];
    }
}
