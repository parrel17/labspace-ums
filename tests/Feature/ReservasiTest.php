<?php

namespace Tests\Feature;

use App\Models\Lab;
use App\Models\Reservasi;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReservasiTest extends TestCase
{
    use RefreshDatabase;

    private Reservasi $booking;

    protected function setUp(): void
    {
        parent::setUp();

        $lab = Lab::create([
            'kode_lab' => 'J.2.1',
            'nama_lab' => 'Lab J.2.1',
            'kapasitas_pc' => 40,
            'spesifikasi' => 'Linux',
        ]);

        $this->booking = Reservasi::create([
            'user_id' => User::factory()->create()->id,
            'lab_id' => $lab->id,
            'kode_tiket' => 'LS-2026-0101',
            'tanggal' => '2026-12-17',
            'jam_mulai' => '09:00',
            'jam_selesai' => '11:00',
            'peserta' => 1,
            'keperluan' => 'Praktikum web',
            'anggota' => '[]',
            'status' => 'pending',
        ]);
    }

    private function bentrok(
        string $mulai,
        string $selesai,
        ?int $abaikan = null
    ): bool {
        return Reservasi::overlapping(
            $this->booking->lab_id,
            '2026-12-17',
            $mulai,
            $selesai,
            $abaikan
        )->exists();
    }

    // TAHAP 1: Irisan jam
    public function test_reservasi_pending_memblokir_slot_yang_beririsan(): void
    {
        $this->assertTrue($this->bentrok('08:00', '10:00'));
        $this->assertTrue($this->bentrok('10:00', '12:00'));
        $this->assertFalse($this->bentrok('13:00', '15:00'));
    }

    public function test_jam_di_dalam_dan_melingkupi_reservasi_tetap_bentrok(): void
    {
        // Jam berada di dalam reservasi yang sudah ada.
        $this->assertTrue($this->bentrok('09:30', '10:30'));

        // Jam baru melingkupi seluruh reservasi yang sudah ada.
        $this->assertTrue($this->bentrok('08:00', '12:00'));
    }

    // TAHAP 2: Batas jam
    public function test_batas_jam_yang_bersinggungan_tidak_dianggap_bentrok(): void
    {
        // Reservasi berakhir tepat saat reservasi lama dimulai.
        $this->assertFalse($this->bentrok('07:00', '09:00'));

        // Reservasi dimulai tepat saat reservasi lama berakhir.
        $this->assertFalse($this->bentrok('11:00', '13:00'));

        // Reservasi mulai satu menit sebelum reservasi lama berakhir.
        $this->assertTrue($this->bentrok('10:59', '12:00'));
    }

    // TAHAP 3: Status reservasi
    public function test_status_reservasi_menentukan_pemblokiran_jadwal(): void
    {
        // Status pending.
        $pending = $this->booking->fresh();

        $this->assertTrue($pending->isPending());
        $this->assertFalse($pending->isApproved());
        $this->assertTrue($this->bentrok('09:00', '11:00'));

        // Ubah status menjadi approved.
        $this->booking->update([
            'status' => 'approved',
        ]);

        $approved = $this->booking->fresh();

        $this->assertFalse($approved->isPending());
        $this->assertTrue($approved->isApproved());
        $this->assertTrue($this->bentrok('09:00', '11:00'));

        // Ubah status menjadi rejected.
        $this->booking->update([
            'status' => 'rejected',
        ]);

        $rejected = $this->booking->fresh();

        $this->assertFalse($rejected->isPending());
        $this->assertFalse($rejected->isApproved());
        $this->assertFalse($this->bentrok('09:00', '11:00'));
    }

    // TAHAP 4: Ruangan dan tanggal
    public function test_bentrok_hanya_berlaku_pada_lab_dan_tanggal_yang_sama(): void
    {
        // Buat lab kedua.
        $labKedua = Lab::create([
            'kode_lab' => 'J.2.2',
            'nama_lab' => 'Lab J.2.2',
            'kapasitas_pc' => 40,
            'spesifikasi' => 'Linux',
        ]);

        // Jam sama, tetapi lab berbeda: tidak bentrok.
        $this->assertFalse(
            Reservasi::overlapping(
                $labKedua->id,
                '2026-12-17',
                '09:00',
                '11:00'
            )->exists()
        );

        // Lab sama, tetapi tanggal berbeda: tidak bentrok.
        $this->assertFalse(
            Reservasi::overlapping(
                $this->booking->lab_id,
                '2026-12-18',
                '09:00',
                '11:00'
            )->exists()
        );

        // Lab dan tanggal sama: tetap bentrok.
        $this->assertTrue(
            Reservasi::overlapping(
                $this->booking->lab_id,
                '2026-12-17',
                '09:00',
                '11:00'
            )->exists()
        );
    }

    // TAHAP 5: Edit pengajuan
    public function test_edit_pengajuan_mengabaikan_booking_sendiri_tetapi_tetap_mendeteksi_booking_lain(): void
    {
        // Booking tidak boleh bentrok dengan dirinya sendiri.
        $this->assertFalse(
            $this->bentrok(
                '09:00',
                '11:00',
                $this->booking->id
            )
        );

        // Buat booking kedua dari booking pertama.
        $bookingKedua = $this->booking->replicate();

        $bookingKedua->kode_tiket = 'LS-2026-0102';
        $bookingKedua->jam_mulai = '11:00';
        $bookingKedua->jam_selesai = '13:00';

        $bookingKedua->save();

        // Edit booking pertama menjadi 10:00–12:00.
        $this->booking->update([
            'jam_mulai' => '10:00',
            'jam_selesai' => '12:00',
        ]);

        // Booking kedua tetap harus terdeteksi sebagai bentrok.
        $this->assertTrue(
            $this->bentrok(
                '10:00',
                '12:00',
                $this->booking->id
            )
        );
    }
}
