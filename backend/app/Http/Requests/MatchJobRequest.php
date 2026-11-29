<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class MatchJobRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'resume_id' => ['required', 'integer', 'exists:resumes,id'],
            'job_description' => ['required', 'string', 'min:20'],
            'job_title' => ['nullable', 'string', 'max:255'],
            'company' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'resume_id.required' => 'Veuillez sélectionner un CV existant.',
            'resume_id.exists' => 'Le CV sélectionné est introuvable.',
            'job_description.required' => 'Veuillez coller ou saisir la description de l\'offre d\'emploi.',
            'job_description.min' => 'La description de l\'offre doit comporter au moins 20 caractères.',
        ];
    }
}
