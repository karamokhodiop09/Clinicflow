<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Diagnosis extends Model
{
    protected $fillable = ['consultation_id', 'code', 'label', 'severity', 'notes'];
}
