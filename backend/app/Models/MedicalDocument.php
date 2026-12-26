<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MedicalDocument extends Model
{
    protected $fillable = [
        'organization_id', 'patient_id', 'consultation_id', 'uploaded_by',
        'title', 'category', 'file_name', 'storage_path', 'mime_type', 'size_kb',
    ];

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
