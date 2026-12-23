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

    // Tahap 1: Irisan jam

    public function test_reservasi_pending_memblokir_slot_yang_beririsan(): void
    {
        $this->assertTrue($this->bentrok('08:00', '10:00'));
        $this->assertTrue($this->bentrok('10:00', '12:00'));
        $this->assertFalse($this->bentrok('13:00', '15:00'));
    }

    public function test_jam_di_dalam_dan_melingkupi_reservasi_tetap_bentrok(): void
    {
        $this->assertTrue($this->bentrok('09:30', '10:30'));
        $this->assertTrue($this->bentrok('08:00', '12:00'));
    }

    // Tahap 2: Batas jam

    public function test_batas_jam_yang_bersinggungan_tidak_dianggap_bentrok(): void
    {
        $this->assertFalse($this->bentrok('07:00', '09:00'));
        $this->assertFalse($this->bentrok('11:00', '13:00'));
        $this->assertTrue($this->bentrok('10:59', '12:00'));
    }

    // Tahap 3: Status reservasi

    public function test_status_reservasi_menentukan_pemblokiran_jadwal(): void
    {
        $pending = $this->booking->fresh();

        $this->assertTrue($pending->isPending());
        $this->assertFalse($pending->isApproved());
        $this->assertTrue($this->bentrok('09:00', '11:00'));

        $this->booking->update(['status' => 'approved']);

        $approved = $this->booking->fresh();

        $this->assertFalse($approved->isPending());
        $this->assertTrue($approved->isApproved());
        $this->assertTrue($this->bentrok('09:00', '11:00'));

        $this->booking->update(['status' => 'rejected']);

        $rejected = $this->booking->fresh();

        $this->assertFalse($rejected->isPending());
        $this->assertFalse($rejected->isApproved());
        $this->assertFalse($this->bentrok('09:00', '11:00'));
    }

    // Tahap 4: Lab dan tanggal

    public function test_bentrok_hanya_berlaku_pada_lab_dan_tanggal_yang_sama(): void
    {
        $labKedua = Lab::create([
            'kode_lab' => 'J.2.2',
            'nama_lab' => 'Lab J.2.2',
            'kapasitas_pc' => 40,
            'spesifikasi' => 'Linux',
        ]);

        $this->assertFalse(
            Reservasi::overlapping(
                $labKedua->id,
                '2026-12-17',
                '09:00',
                '11:00'
            )->exists()
        );

        $this->assertFalse(
            Reservasi::overlapping(
                $this->booking->lab_id,
                '2026-12-18',
                '09:00',
                '11:00'
            )->exists()
        );

        $this->assertTrue(
            Reservasi::overlapping(
                $this->booking->lab_id,
                '2026-12-17',
                '09:00',
                '11:00'
            )->exists()
        );
    }

    // Tahap 5: Edit pengajuan

    public function test_edit_pengajuan_mengabaikan_booking_sendiri_tetapi_tetap_mendeteksi_booking_lain(): void
    {
        $this->assertFalse(
            $this->bentrok('09:00', '11:00', $this->booking->id)
        );

        $bookingKedua = $this->booking->replicate();
        $bookingKedua->kode_tiket = 'LS-2026-0102';
        $bookingKedua->jam_mulai = '11:00';
        $bookingKedua->jam_selesai = '13:00';
        $bookingKedua->save();

        $this->booking->update([
            'jam_mulai' => '10:00',
            'jam_selesai' => '12:00',
        ]);

        $this->assertTrue(
            $this->bentrok('10:00', '12:00', $this->booking->id)
        );
    }

    // Tahap 6: Durasi peminjaman

    public function test_estimasi_jam_menghasilkan_label_durasi_yang_benar(): void
    {
        $reservasi30Menit = new Reservasi([
            'jam_mulai' => '09:00',
            'jam_selesai' => '09:30',
        ]);

        $this->assertSame(
            '30 menit',
            $reservasi30Menit->estimasiJam()
        );

        $reservasi2Jam = new Reservasi([
            'jam_mulai' => '09:00',
            'jam_selesai' => '11:00',
        ]);

        $this->assertSame(
            '2 jam',
            $reservasi2Jam->estimasiJam()
        );

        $reservasi2Jam30Menit = new Reservasi([
            'jam_mulai' => '09:00',
            'jam_selesai' => '11:30',
        ]);

        $this->assertSame(
            '2 jam 30 menit',
            $reservasi2Jam30Menit->estimasiJam()
        );
    }

    // Tahap 7: Kode tiket

    public function test_generate_kode_tiket_menggunakan_tahun_jakarta(): void
    {
        $this->travelTo(
            \Carbon\Carbon::parse('2026-12-31 17:30:00', 'UTC')
        );

        try {
            $kodeTiket = Reservasi::generateKodeTiket();

            $this->assertMatchesRegularExpression(
                '/^LS-2027-[0-9A-F]{4}$/',
                $kodeTiket
            );
        } finally {
            $this->travelBack();
        }
    }

    // Tahap 8: Integritas tiket

    public function test_database_menolak_kode_tiket_yang_duplikat(): void
    {
        $salinan = $this->booking->replicate();

        $this->expectException(
            \Illuminate\Database\UniqueConstraintViolationException::class
        );

        $salinan->save();
    }
}
