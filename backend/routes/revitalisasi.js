const express = require('express');
const router = express.Router();
const {
  getAllData,
  getNationalSummary,
  getProvinceSummary,
  getDataByProvince,
  getDataByKabupaten
} = require('../controllers/revitalisasiController');

router.get('/', getAllData);
router.get('/national-summary', getNationalSummary);
router.get('/province-summary', getProvinceSummary);
router.get('/province/:provinsi', getDataByProvince);
router.get('/province/:provinsi/kabupaten/:kabupaten', getDataByKabupaten);

module.exports = router;