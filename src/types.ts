export interface Siswa {
  id?: string;
  NISN: string;
  nama: string;
  kelas: string;
}

export interface Mapel {
  id?: string;
  namaMapel: string;
  semester: string;
  tahunAjaran: string;
}

export interface Jadwal {
  id?: string;
  hari: string;
  jam: string;
  kelas: string;
  mapel: string;
}

export interface LogAbsensi {
  id?: string;
  tanggal: string;
  kelas: string;
  mapel: string;
  idSiswa: string;
  namaSiswa: string;
  status: 'Hadir' | 'Sakit' | 'Izin' | 'Alpa';
  bulan: string;
  tahun: string;
  namaGuru: string;
}

export interface DataNilai {
  id?: string;
  waktu: string;
  jenis: 'Tugas 1' | 'Tugas 2' | 'UTS' | 'UAS' | 'Praktik' | 'Proyek';
  mapel: string;
  kelas: string;
  idSiswa: string;
  namaSiswa: string;
  nilai: number;
  namaGuru: string;
}

export interface JurnalAgenda {
  id?: string;
  tanggal: string;
  jam: string;
  kelas: string;
  mapel: string;
  materi: string;
  status: string;
  absenSiswa: string;
  ket: string;
  namaGuru: string;
}

export interface BimbinganWali {
  id?: string;
  tanggal: string;
  namaSiswa: string;
  kelas: string;
  jenis: 'Akademik' | 'Kedisiplinan' | 'Pribadi' | 'Sosial';
  kasus: string;
  tindakLanjut: string;
  guruWali: string;
}

export interface PengaturanSekolah {
  id?: string;
  Nama_Guru: string;
  NIP_Guru: string;
  Pemerintah: string;
  Nama_Sekolah: string;
  Alamat_Sekolah: string;
  Nama_Kepsek: string;
  NIP_Kepsek: string;
  Tempat_Tanda_Tangan: string;
  Logo_Kiri: string;
  Logo_Kanan: string;
}

export interface UserApproval {
  id: string;
  email: string;
  name: string;
  photoURL?: string;
  role: string;
  reason?: string;
  status: 'AKTIF' | 'MENUNGGU' | 'NON AKTIF';
  requestedAt: number;
  updatedAt?: number;
}
