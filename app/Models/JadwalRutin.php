<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JadwalRutin extends Model
{
    protected $table = 'jadwal_rutin';

    protected $fillable = [
        'lab_id',
        'kelas',
        'mata_kuliah',
        'pengampu',
        'hari',
        'jam_mulai',
        'jam_selesai',
    ];

    public function lab(): BelongsTo
    {
        return $this->belongsTo(Lab::class);
    }

    public function scopeForLabDay(Builder $query, int $labId, int $hari): Builder
    {
        return $query
            ->where('lab_id', $labId)
            ->where('hari', $hari)
            ->orderBy('jam_mulai');
    }

    public function scopeOverlapping(
        Builder $query,
        int $labId,
        int $hari,
        string $jamMulai,
        string $jamSelesai
    ): Builder {
        return $query
            ->where('lab_id', $labId)
            ->where('hari', $hari)
            ->where('jam_mulai', '<', $jamSelesai)
            ->where('jam_selesai', '>', $jamMulai);
    }
}