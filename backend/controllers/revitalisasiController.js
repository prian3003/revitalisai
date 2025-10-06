const Revitalisasi = require('../models/Revitalisasi');

const getAllData = async (req, res) => {
  try {
    const data = await Revitalisasi.find();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getNationalSummary = async (req, res) => {
  try {
    const summary = await Revitalisasi.aggregate([
      {
        $group: {
          _id: '$jenjang',
          total_sekolah: { $sum: '$banyak_sekolah_akan_direvitalisasi' },
          total_anggaran: { $sum: '$anggaran' }
        }
      }
    ]);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getProvinceSummary = async (req, res) => {
  try {
    const summary = await Revitalisasi.aggregate([
      {
        $group: {
          _id: '$provinsi',
          total_sekolah: { $sum: '$banyak_sekolah_akan_direvitalisasi' },
          total_anggaran: { $sum: '$anggaran' },
          jenjang_data: {
            $push: {
              jenjang: '$jenjang',
              sekolah: '$banyak_sekolah_akan_direvitalisasi',
              anggaran: '$anggaran'
            }
          }
        }
      }
    ]);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getDataByProvince = async (req, res) => {
  try {
    const { provinsi } = req.params;
    const data = await Revitalisasi.find({ provinsi });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getDataByKabupaten = async (req, res) => {
  try {
    const { provinsi, kabupaten } = req.params;
    const data = await Revitalisasi.find({ 
      provinsi, 
      kabupaten_kota: kabupaten 
    });
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getAllData,
  getNationalSummary,
  getProvinceSummary,
  getDataByProvince,
  getDataByKabupaten
};