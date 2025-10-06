export interface RevitalisasiData {
  _id: string;
  provinsi: string;
  kabupaten_kota: string;
  jenjang: 'PAUD' | 'SD' | 'SMP' | 'SMA';
  bentuk_pendidikan: string;
  banyak_sekolah_akan_direvitalisasi: number;
  anggaran: number;
  createdAt: string;
  updatedAt: string;
}

export interface NationalSummary {
  _id: string;
  total_sekolah: number;
  total_anggaran: number;
}

export interface ProvinceSummary {
  _id: string;
  total_sekolah: number;
  total_anggaran: number;
  jenjang_data: Array<{
    jenjang: string;
    sekolah: number;
    anggaran: number;
  }>;
}