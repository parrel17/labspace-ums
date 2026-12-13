<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Reservasi extends Model
{
    protected $table = 'reservasis';

    protected $fillable = [
        'kode_tiket',
        'user_id',
        'lab_id',
        'tanggal',
        'jam_mulai',
        'jam_selesai',
        'peserta',
        'keperluan',
        'anggota',
        'status',
        'catatan_laboran',
    ];

    protected function casts(): array
    {
        return [
            'tanggal' => 'date:Y-m-d',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function lab(): BelongsTo
    {
        return $this->belongsTo(Lab::class);
    }

    public function scopeOverlapping(
        Builder $query,
        int $labId,
        string $tanggal,
        string $jamMulai,
        string $jamSelesai,
        ?int $ignoreId = null
    ): Builder {
        return $query
            ->where('lab_id', $labId)
            ->whereDate('tanggal', $tanggal)
            ->whereIn('status', ['pending', 'approved'])
            ->where('jam_mulai', '<', $jamSelesai)
            ->where('jam_selesai', '>', $jamMulai)
            ->when($ignoreId, fn (Builder $q) => $q->where('id', '!=', $ignoreId));
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    // Generate kode tiket reservasi secara otomatis
    public static function generateKodeTiket(): string
    {
        $year = now('Asia/Jakarta')->format('Y');
        $random = strtoupper(bin2hex(random_bytes(2)));
        $kode = "LS-{$year}-{$random}";

        while (static::query()->where('kode_tiket', $kode)->exists()) {
            $random = strtoupper(bin2hex(random_bytes(2)));
            $kode = "LS-{$year}-{$random}";
        }

        return $kode;
    }

    // Menghitung estimasi durasi reservasi
    public function estimasiJam(): string
    {
        $mulai = \Carbon\Carbon::createFromFormat('H:i', $this->jam_mulai);
        $selesai = \Carbon\Carbon::createFromFormat('H:i', $this->jam_selesai);

        $menit = (int) $mulai->diffInMinutes($selesai);
        $jam = intdiv($menit, 60);
        $sisa = $menit % 60;

        if ($jam === 0) {
            return "{$sisa} menit";
        }

        return $sisa === 0
            ? "{$jam} jam"
            : "{$jam} jam {$sisa} menit";
    }
}
