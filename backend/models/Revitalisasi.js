const mongoose = require('mongoose');

const revitalisasiSchema = new mongoose.Schema({
  provinsi: {
    type: String,
    required: [true, 'Provinsi is required'],
    index: true,
    trim: true
  },
  kabupaten_kota: {
    type: String,
    required: [true, 'Kabupaten/Kota is required'],
    index: true,
    trim: true
  },
  jenjang: {
    type: String,
    required: [true, 'Jenjang is required'],
    enum: {
      values: ['PAUD', 'SD', 'SMP', 'SMA'],
      message: '{VALUE} is not a valid jenjang'
    }
  },
  bentuk_pendidikan: {
    type: String,
    required: [true, 'Bentuk pendidikan is required'],
    trim: true
  },
  banyak_sekolah_akan_direvitalisasi: {
    type: Number,
    required: [true, 'Jumlah sekolah is required'],
    min: [0, 'Jumlah sekolah cannot be negative']
  },
  anggaran: {
    type: Number,
    required: [true, 'Anggaran is required'],
    min: [0, 'Anggaran cannot be negative']
  }
}, {
  timestamps: true,
  collection: 'revitalisasi'
});

revitalisasiSchema.index({ provinsi: 1, kabupaten_kota: 1 });
revitalisasiSchema.index({ jenjang: 1 });

revitalisasiSchema.virtual('formattedAnggaran').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(this.anggaran);
});

revitalisasiSchema.statics.getByProvinsi = async function(provinsi) {
  return this.find({ provinsi }).sort({ kabupaten_kota: 1 });
};

revitalisasiSchema.statics.getSummaryByJenjang = async function() {
  return this.aggregate([
    {
      $group: {
        _id: '$jenjang',
        total_sekolah: { $sum: '$banyak_sekolah_akan_direvitalisasi' },
        total_anggaran: { $sum: '$anggaran' },
        count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};

revitalisasiSchema.methods.isHighBudget = function() {
  return this.anggaran > 1000000000;
};

module.exports = mongoose.model('Revitalisasi', revitalisasiSchema);