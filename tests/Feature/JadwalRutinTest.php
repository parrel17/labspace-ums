<?php

namespace Tests\Feature;

use App\Models\JadwalRutin;
use App\Models\Lab;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class JadwalRutinTest extends TestCase
{
    use RefreshDatabase;

    private function createLab(string $kode = 'J.2.1'): Lab
    {
        return Lab::create([
            'kode_lab' => $kode,
            'nama_lab' => "Laboratorium $kode",
            'kapasitas_pc' => 40,
            'spesifikasi' => 'VS Code, Docker Desktop',
            'status' => 'aktif',
        ]);
    }

    private function createSchedule(
        int $labId, int $hari, string $mulai, string $selesai
    ): JadwalRutin {
        return JadwalRutin::create([
            'lab_id' => $labId,
            'kelas' => 'A',
            'mata_kuliah' => 'Framework Web Programming',
            'pengampu' => 'Laboran TI',
            'hari' => $hari,
            'jam_mulai' => $mulai,
            'jam_selesai' => $selesai,
        ]);
    }

    public function test_finds_lab_day_schedule(): void
    {
        $lab = $this->createLab();
        $this->createSchedule($lab->id, 1, '08:00', '10:00');
        $rows = JadwalRutin::forLabDay($lab->id, 1)->get();
        $this->assertCount(1, $rows);
        $this->assertSame('08:00', $rows->first()->jam_mulai);
        $this->assertSame('10:00', $rows->first()->jam_selesai);
    }

    public function test_orders_by_start_time(): void
    {
        $lab = $this->createLab();
        $this->createSchedule($lab->id, 1, '13:00', '15:00');
        $this->createSchedule($lab->id, 1, '08:00', '10:00');
        $times = JadwalRutin::forLabDay($lab->id, 1)
            ->pluck('jam_mulai')->all();
        $this->assertSame(['08:00', '13:00'], $times);
    }

    public function test_filters_other_days(): void
    {
        $lab = $this->createLab();
        $this->createSchedule($lab->id, 1, '08:00', '10:00');
        $this->createSchedule($lab->id, 3, '08:00', '10:00');
        $days = JadwalRutin::forLabDay($lab->id, 1)
            ->pluck('hari')->all();
        $this->assertSame([1], $days);
    }

    public function test_filters_other_labs(): void
    {
        $lab = $this->createLab();
        $other = $this->createLab('J.2.2');
        $this->createSchedule($lab->id, 1, '08:00', '10:00');
        $this->createSchedule($other->id, 1, '08:00', '10:00');
        $ids = JadwalRutin::forLabDay($lab->id, 1)
            ->pluck('lab_id')->all();
        $this->assertSame([$lab->id], $ids);
    }

    public function test_detects_partial_overlap(): void
    {
        $lab = $this->createLab();
        $this->createSchedule($lab->id, 1, '08:00', '10:00');
        $this->assertTrue(JadwalRutin::overlapping(
            $lab->id, 1, '09:00', '11:00'
        )->exists());
    }

    public function test_detects_enclosing_range(): void
    {
        $lab = $this->createLab();
        $this->createSchedule($lab->id, 1, '08:00', '10:00');
        $this->assertTrue(JadwalRutin::overlapping(
            $lab->id, 1, '07:00', '11:00'
        )->exists());
    }

    public function test_allows_adjacent_slots(): void
    {
        $lab = $this->createLab();
        $this->createSchedule($lab->id, 1, '08:00', '10:00');
        $this->assertFalse(JadwalRutin::overlapping(
            $lab->id, 1, '07:00', '08:00'
        )->exists());
        $this->assertFalse(JadwalRutin::overlapping(
            $lab->id, 1, '10:00', '12:00'
        )->exists());
    }

    public function test_ignores_other_weekdays(): void
    {
        $lab = $this->createLab();
        $this->createSchedule($lab->id, 1, '08:00', '10:00');
        $this->assertFalse(JadwalRutin::overlapping(
            $lab->id, 2, '08:30', '09:30'
        )->exists());
    }
}
