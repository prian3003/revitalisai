import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';
import { PieChart, Pie, Cell, Tooltip as ChartTooltip, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Legend, BarChart } from 'recharts';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { provinceNameMapping } from './provinceNameMapping';
import { RevitalisasiData } from '../types';
import { revitalisasiApi } from '../services/api';
import provinceGeoJSON from '../data/indonesia-provinces.json';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#ef4444'];

const UnifiedDashboard: React.FC = () => {
  const [allData, setAllData] = useState<RevitalisasiData[]>([]);
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null);
  const [selectedKabupaten, setSelectedKabupaten] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await revitalisasiApi.getAllData();
        setAllData(data);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('id-ID').format(value);
  };

  const getProvinceData = () => {
    const provinceMap = new Map();
    allData.forEach(item => {
      if (!provinceMap.has(item.provinsi)) {
        provinceMap.set(item.provinsi, {
          provinsi: item.provinsi,
          total_sekolah: 0,
          total_anggaran: 0,
          by_jenjang: { PAUD: 0, SD: 0, SMP: 0, SMA: 0 },
          anggaran_by_jenjang: { PAUD: 0, SD: 0, SMP: 0, SMA: 0 }
        });
      }
      const province = provinceMap.get(item.provinsi);
      province.total_sekolah += item.banyak_sekolah_akan_direvitalisasi;
      province.total_anggaran += item.anggaran;
      province.by_jenjang[item.jenjang] += item.banyak_sekolah_akan_direvitalisasi;
      province.anggaran_by_jenjang[item.jenjang] += item.anggaran;
    });
    return Array.from(provinceMap.values());
  };

  const getKabupatenByProvince = (provinsi: string) => {
    const kabupatenMap = new Map();
    allData.filter(d => d.provinsi === provinsi).forEach(item => {
      if (!kabupatenMap.has(item.kabupaten_kota)) {
        kabupatenMap.set(item.kabupaten_kota, {
          kabupaten: item.kabupaten_kota,
          by_jenjang: { PAUD: 0, SD: 0, SMP: 0, SMA: 0 },
          anggaran_by_jenjang: { PAUD: 0, SD: 0, SMP: 0, SMA: 0 }
        });
      }
      const kab = kabupatenMap.get(item.kabupaten_kota);
      kab.by_jenjang[item.jenjang] += item.banyak_sekolah_akan_direvitalisasi;
      kab.anggaran_by_jenjang[item.jenjang] += item.anggaran;
    });
    return Array.from(kabupatenMap.values());
  };

  const getProvinceColor = (totalSchools: number) => {
    if (totalSchools > 200) return '#1e40af';
    if (totalSchools > 100) return '#3b82f6';
    if (totalSchools > 50) return '#60a5fa';
    return '#93c5fd';
  };

  const getMarkerSize = (totalSchools: number) => {
    if (totalSchools > 200) return 15;
    if (totalSchools > 100) return 12;
    if (totalSchools > 50) return 9;
    return 6;
  };

  if (loading) return <div className="loading">Loading...</div>;

  const provinceData = getProvinceData();

  // Calculate national totals
  const nationalData = {
    provinsi: 'NASIONAL',
    total_sekolah: provinceData.reduce((sum, p) => sum + p.total_sekolah, 0),
    total_anggaran: provinceData.reduce((sum, p) => sum + p.total_anggaran, 0),
    by_jenjang: {
      PAUD: provinceData.reduce((sum, p) => sum + p.by_jenjang.PAUD, 0),
      SD: provinceData.reduce((sum, p) => sum + p.by_jenjang.SD, 0),
      SMP: provinceData.reduce((sum, p) => sum + p.by_jenjang.SMP, 0),
      SMA: provinceData.reduce((sum, p) => sum + p.by_jenjang.SMA, 0),
    },
    anggaran_by_jenjang: {
      PAUD: provinceData.reduce((sum, p) => sum + p.anggaran_by_jenjang.PAUD, 0),
      SD: provinceData.reduce((sum, p) => sum + p.anggaran_by_jenjang.SD, 0),
      SMP: provinceData.reduce((sum, p) => sum + p.anggaran_by_jenjang.SMP, 0),
      SMA: provinceData.reduce((sum, p) => sum + p.anggaran_by_jenjang.SMA, 0),
    }
  };

  const selectedProvinceData = selectedProvince
    ? provinceData.find(p => p.provinsi === selectedProvince)
    : nationalData;

  const kabupatenData = selectedProvince ? getKabupatenByProvince(selectedProvince) : [];

  const pieData = selectedProvinceData ? [
    { name: 'PAUD', value: selectedProvinceData.anggaran_by_jenjang.PAUD },
    { name: 'SD', value: selectedProvinceData.anggaran_by_jenjang.SD },
    { name: 'SMP', value: selectedProvinceData.anggaran_by_jenjang.SMP },
    { name: 'SMA', value: selectedProvinceData.anggaran_by_jenjang.SMA },
  ] : [];

  const selectedKabData = selectedKabupaten ? kabupatenData.find(k => k.kabupaten === selectedKabupaten) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      {/* Header */}
      <div style={{
        backgroundColor: 'white',
        color: '#1e3a5f',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          style={{
            backgroundColor: 'transparent',
            border: 'none',
            color: '#1e3a5f',
            fontSize: '24px',
            cursor: 'pointer',
            padding: '4px 8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          ☰
        </button>
       
      </div>

      <div style={{ display: 'flex', flex: 1, position: 'relative' }}>
        {/* Sidebar */}
        <div style={{
          position: 'fixed',
          top: '64px',
          left: 0,
          bottom: 0,
          width: sidebarOpen ? '280px' : '0',
          backgroundColor: '#1e3a5f',
          transition: 'width 0.3s ease',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: sidebarOpen ? '2px 0 4px rgba(0,0,0,0.1)' : 'none',
          zIndex: 40
        }}>
          <div style={{ padding: '32px 20px', textAlign: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
            <img
              src="http://203.210.84.69:8435/kemendagri.svg"
              alt="Logo Kemendagri"
              style={{ width: '120px', height: 'auto', margin: '0 auto' }}
            />
          </div>
          <div style={{ padding: '20px' }}>
            <div style={{
              backgroundColor: 'white',
              color: '#1e3a5f',
              padding: '16px 20px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer'
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7"></rect>
                <rect x="14" y="3" width="7" height="7"></rect>
                <rect x="14" y="14" width="7" height="7"></rect>
                <rect x="3" y="14" width="7" height="7"></rect>
              </svg>
              Dashboard
            </div>
          </div>
        </div>

        {/* Main content */}
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          padding: '20px',
          marginLeft: sidebarOpen ? '280px' : '0',
          transition: 'margin-left 0.3s ease',
          overflow: 'auto'
        }}>
          {/* Kabupaten detail modal */}
          {selectedKabupaten && selectedKabData && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
          onClick={() => setSelectedKabupaten(null)}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '12px',
              padding: '30px',
              maxWidth: '1200px',
              maxHeight: '90vh',
              overflowY: 'auto',
              position: 'relative',
              width: '100%'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedKabupaten(null)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                backgroundColor: '#ef4444',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                padding: '8px 16px',
                fontSize: '14px',
                fontWeight: 'bold',
                cursor: 'pointer',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}
            >
              ✕ Close
            </button>

            <h3 style={{ margin: '0 0 30px 0', fontSize: '24px', textAlign: 'center', paddingRight: '100px' }}>
              Grafik Revitalisasi Sekolah - {selectedKabData.kabupaten}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
              <div style={{ backgroundColor: '#f9fafb', borderRadius: '8px', padding: '20px' }}>
                <h4 style={{ margin: '0 0 15px 0', fontSize: '16px', textAlign: 'center', fontWeight: 'bold' }}>
                  Jumlah Revitalisasi Sekolah per Jenjang ({selectedKabData.kabupaten})
                </h4>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <BarChart
                    width={700}
                    height={300}
                    data={[
                      { jenjang: 'PAUD', value: selectedKabData.by_jenjang.PAUD || 0 },
                      { jenjang: 'SD', value: selectedKabData.by_jenjang.SD || 0 },
                      { jenjang: 'SMP', value: selectedKabData.by_jenjang.SMP || 0 },
                      { jenjang: 'SMA', value: selectedKabData.by_jenjang.SMA || 0 },
                    ]}
                    margin={{ top: 20, right: 30, left: 60, bottom: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="jenjang"
                      tick={{ fontSize: 13 }}
                      label={{ value: 'Jenjang Pendidikan', position: 'insideBottom', offset: -10, style: { fontSize: '13px' } }}
                    />
                    <YAxis
                      tick={{ fontSize: 13 }}
                      label={{ value: 'Jumlah Revitalisasi', angle: -90, position: 'insideLeft', style: { fontSize: '13px' } }}
                    />
                    <ChartTooltip
                      formatter={(value: number) => [value, 'Jumlah Revitalisasi']}
                    />
                    <Bar dataKey="value" fill="#1e7bb8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </div>
              </div>

              <div style={{ backgroundColor: '#f9fafb', borderRadius: '8px', padding: '20px' }}>
                <h4 style={{ margin: '0 0 15px 0', fontSize: '16px', textAlign: 'center', fontWeight: 'bold' }}>
                  Total Anggaran Revitalisasi per Jenjang ({selectedKabData.kabupaten})
                </h4>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <BarChart
                    width={700}
                    height={300}
                    data={[
                      { jenjang: 'PAUD', value: selectedKabData.anggaran_by_jenjang.PAUD || 0 },
                      { jenjang: 'SD', value: selectedKabData.anggaran_by_jenjang.SD || 0 },
                      { jenjang: 'SMP', value: selectedKabData.anggaran_by_jenjang.SMP || 0 },
                      { jenjang: 'SMA', value: selectedKabData.anggaran_by_jenjang.SMA || 0 },
                    ]}
                    margin={{ top: 20, right: 30, left: 80, bottom: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="jenjang"
                      tick={{ fontSize: 13 }}
                      label={{ value: 'Jenjang Pendidikan', position: 'insideBottom', offset: -10, style: { fontSize: '13px' } }}
                    />
                    <YAxis
                      tick={{ fontSize: 13 }}
                      label={{ value: 'Anggaran (Rp)', angle: -90, position: 'insideLeft', dy: -10, style: { fontSize: '13px' } }}
                    />
                    <ChartTooltip
                      formatter={(value: number) => [formatCurrency(value), 'Anggaran']}
                    />
                    <Bar dataKey="value" fill="#1e7bb8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </div>
              </div>

              <div style={{ backgroundColor: '#f9fafb', borderRadius: '8px', padding: '20px' }}>
                <h4 style={{ margin: '0 0 15px 0', fontSize: '16px', textAlign: 'center', fontWeight: 'bold' }}>
                  Revitalisasi Sekolah dan Anggaran per Jenjang ({selectedKabData.kabupaten})
                </h4>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <ComposedChart
                    width={700}
                    height={350}
                    data={[
                      {
                        jenjang: 'PAUD',
                        anggaran: selectedKabData.anggaran_by_jenjang.PAUD || 0,
                        sekolah: selectedKabData.by_jenjang.PAUD || 0
                      },
                      {
                        jenjang: 'SD',
                        anggaran: selectedKabData.anggaran_by_jenjang.SD || 0,
                        sekolah: selectedKabData.by_jenjang.SD || 0
                      },
                      {
                        jenjang: 'SMP',
                        anggaran: selectedKabData.anggaran_by_jenjang.SMP || 0,
                        sekolah: selectedKabData.by_jenjang.SMP || 0
                      },
                      {
                        jenjang: 'SMA',
                        anggaran: selectedKabData.anggaran_by_jenjang.SMA || 0,
                        sekolah: selectedKabData.by_jenjang.SMA || 0
                      },
                    ]}
                    margin={{ top: 20, right: 90, left: 80, bottom: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="jenjang"
                      tick={{ fontSize: 13 }}
                      label={{ value: 'Jenjang Pendidikan', position: 'insideBottom', offset: -10, style: { fontSize: '13px' } }}
                    />
                    <YAxis
                      yAxisId="left"
                      tick={{ fontSize: 13 }}
                      label={{ value: 'Anggaran (Rp)', angle: -90, position: 'insideLeft', dy: -10, style: { fontSize: '13px' } }}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 13 }}
                      label={{ value: 'Jumlah Revitalisasi', angle: 90, position: 'insideRight', dy: 10, style: { fontSize: '13px' } }}
                    />
                    <ChartTooltip
                      formatter={(value: number, name: string) => {
                        if (name === 'anggaran') return [formatCurrency(value), 'Anggaran'];
                        return [value, 'Revitalisasi'];
                      }}
                    />
                    <Legend verticalAlign="top" height={36} />
                    <Bar
                      yAxisId="left"
                      dataKey="anggaran"
                      fill="#5eb3e0"
                      name="anggaran"
                      radius={[4, 4, 0, 0]}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="sekolah"
                      stroke="#ef4444"
                      strokeWidth={3}
                      dot={{ fill: '#ef4444', r: 5 }}
                      name="sekolah"
                    />
                  </ComposedChart>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 600px', minWidth: '300px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', position: 'relative', zIndex: 1 }}>
          <h2 style={{ margin: '0 0 10px 0', fontSize: '20px' }}>Revitalisasi Sarana Belajar Mengajar</h2>
          <p style={{ margin: '0 0 15px 0', color: '#6b7280', fontSize: '14px' }}>
            Persebaran Program Revitalisasi Sekolah Nasional
          </p>

          <div style={{ height: '400px', minHeight: '300px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e5e7eb', position: 'relative', zIndex: 1 }}>
            <MapContainer center={[-2.5, 118]} zoom={5} style={{ height: '100%', width: '100%' }} scrollWheelZoom={true}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <GeoJSON
                data={provinceGeoJSON as any}
                style={(feature) => {
                  const provinceName = feature?.properties?.PROVINSI;
                  const mappedName = provinceNameMapping[provinceName];
                  const provinceInfo = provinceData.find(p => p.provinsi === mappedName);
                  const totalSchools = provinceInfo?.total_sekolah || 0;

                  return {
                    fillColor: getProvinceColor(totalSchools),
                    weight: 2,
                    opacity: 1,
                    color: 'white',
                    fillOpacity: 0.7
                  };
                }}
                onEachFeature={(feature, layer) => {
                  const provinceName = feature?.properties?.PROVINSI;
                  const mappedName = provinceNameMapping[provinceName];
                  const provinceInfo = provinceData.find(p => p.provinsi === mappedName);

                  // Tooltip
                  if (mappedName && provinceInfo) {
                    layer.bindTooltip(`${mappedName}<br/>${provinceInfo.total_sekolah} sekolah`, {
                      sticky: true
                    });
                  }

                  // Hover effect
                  layer.on({
                    mouseover: (e) => {
                      const layer = e.target;
                      layer.setStyle({
                        weight: 3,
                        fillOpacity: 0.9
                      });
                    },
                    mouseout: (e) => {
                      const layer = e.target;
                      layer.setStyle({
                        weight: 2,
                        fillOpacity: 0.7
                      });
                    },
                    click: () => {
                      if (mappedName) {
                        setSelectedProvince(mappedName);
                      }
                    }
                  });
                }}
              />
            </MapContainer>
          </div>

          <div style={{ marginTop: '15px', padding: '12px', backgroundColor: '#f9fafb', borderRadius: '8px' }}>
            <div style={{ fontSize: '11px', fontWeight: '600', color: '#6b7280', marginBottom: '8px', textTransform: 'uppercase' }}>
              
            </div>
            <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
              {[
                { label: '> 200 Sekolah', color: '#1e40af' },
                { label: '100-200 Sekolah', color: '#3b82f6' },
                { label: '50-100 Sekolah', color: '#60a5fa' },
                { label: '< 50 Sekolah', color: '#93c5fd' }
              ].map((item, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{
                    width: '24px',
                    height: '16px',
                    backgroundColor: item.color,
                    border: '2px solid white',
                    borderRadius: '3px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                  }}></div>
                  <span style={{ fontSize: '12px', color: '#6b7280', fontWeight: '500' }}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h3 style={{ margin: '0 0 15px 0', fontSize: '18px' }}>
            {selectedProvince ? (
              `Tabel Revitalisasi Sekolah Prov ${selectedProvince}`
            ) : (
              'Tabel Revitalisasi Sekolah Berdasarkan Provinsi'
            )}
          </h3>
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead style={{ position: 'sticky', top: 0, backgroundColor: '#f9fafb' }}>
                <tr>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #e5e7eb' }}>
                    {selectedProvince ? 'Kab / Kota' : 'Provinsi'}
                  </th>
                  <th style={{ padding: '10px', textAlign: 'left', borderBottom: '2px solid #e5e7eb' }}>Bentuk Pendidikan</th>
                  <th style={{ padding: '10px', textAlign: 'right', borderBottom: '2px solid #e5e7eb' }}>Banyak Sekolah Akan di Revitalisasi</th>
                  <th style={{ padding: '10px', textAlign: 'right', borderBottom: '2px solid #e5e7eb' }}>Anggaran</th>
                </tr>
              </thead>
              <tbody>
                {selectedProvince ? (
                  kabupatenData.slice(0, 5).map((kab, idx) => (
                    <React.Fragment key={idx}>
                      {['PAUD', 'SD', 'SMA', 'SMP'].map(jenjang => (
                        kab.by_jenjang[jenjang as keyof typeof kab.by_jenjang] > 0 && (
                          <tr
                            key={`${idx}-${jenjang}`}
                            style={{ borderBottom: '1px solid #f3f4f6', cursor: jenjang === 'PAUD' ? 'pointer' : 'default' }}
                            onClick={() => jenjang === 'PAUD' && setSelectedKabupaten(kab.kabupaten)}
                          >
                            {jenjang === 'PAUD' && (
                              <td
                                rowSpan={4}
                                style={{
                                  padding: '10px',
                                  fontWeight: 'bold',
                                  color: selectedKabupaten === kab.kabupaten ? '#1e40af' : 'inherit',
                                  textDecoration: 'underline',
                                  cursor: 'pointer'
                                }}
                              >
                                {kab.kabupaten}
                              </td>
                            )}
                            <td style={{ padding: '10px' }}>{jenjang}</td>
                            <td style={{ padding: '10px', textAlign: 'right' }}>
                              {kab.by_jenjang[jenjang as keyof typeof kab.by_jenjang]}
                            </td>
                            <td style={{ padding: '10px', textAlign: 'right' }}>
                              {formatCurrency(kab.anggaran_by_jenjang[jenjang as keyof typeof kab.anggaran_by_jenjang])}
                            </td>
                          </tr>
                        )
                      ))}
                    </React.Fragment>
                  ))
                ) : (
                  provinceData.map((prov, idx) => (
                    <React.Fragment key={idx}>
                      {['PAUD', 'SD', 'SMA', 'SMP'].map(jenjang => (
                        prov.by_jenjang[jenjang as keyof typeof prov.by_jenjang] > 0 && (
                          <tr key={`${idx}-${jenjang}`} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            {jenjang === 'PAUD' && (
                              <td rowSpan={4} style={{ padding: '10px', fontWeight: 'bold' }}>
                                Prov. {prov.provinsi}
                              </td>
                            )}
                            <td style={{ padding: '10px' }}>{jenjang}</td>
                            <td style={{ padding: '10px', textAlign: 'right' }}>
                              {prov.by_jenjang[jenjang as keyof typeof prov.by_jenjang]}
                            </td>
                            <td style={{ padding: '10px', textAlign: 'right' }}>
                              {formatCurrency(prov.anggaran_by_jenjang[jenjang as keyof typeof prov.anggaran_by_jenjang])}
                            </td>
                          </tr>
                        )
                      ))}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedProvince && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          backgroundColor: 'white',
          borderRadius: '12px',
          padding: '16px 20px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
          textAlign: 'center',
          zIndex: 100,
          minWidth: '220px'
        }}>
          <button
            onClick={() => setSelectedProvince(null)}
            style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              backgroundColor: '#ef4444',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              width: '28px',
              height: '28px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              fontWeight: 'bold',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}
          >
            ✕
          </button>
          <p style={{ margin: '0 0 6px 0', fontSize: '14px', fontWeight: '500', color: '#6b7280' }}>
            Provinsi Terpilih :
          </p>
          <p style={{ margin: '0', fontSize: '18px', fontWeight: 'bold', color: '#1e40af', paddingRight: '20px' }}>
            {selectedProvince}
          </p>
        </div>
      )}

      <div style={{ flex: '1 1 400px', minWidth: '300px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {selectedProvinceData && (
          <>
            <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
              <h3 style={{ margin: '0 0 5px 0',  fontSize: '24px' }}>
                {selectedProvince || 'Nasional'}
              </h3>
              <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: '#6b7280' }}>
                {selectedProvince ? 'Data Revitalisasi di Provinsi' : ''}
              </p>
              <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#9ca3af', fontStyle: 'italic' }}>
                Detail alokasi anggaran untuk setiap tingkat pendidikan
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
                <div style={{ padding: '15px', backgroundColor: '#f3f4f6', borderRadius: '8px' }}>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '5px' }}>Total Revitalisasi Sekolah</div>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#1e40af' }}>
                    {formatNumber(selectedProvinceData.total_sekolah)}
                  </div>
                </div>
                <div style={{ padding: '15px', backgroundColor: '#f3f4f6', borderRadius: '8px' }}>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '5px' }}>Total Anggaran Revitalisasi</div>
                  <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1e40af' }}>
                    {formatCurrency(selectedProvinceData.total_anggaran)}
                  </div>
                </div>
              </div>

              {['PAUD', 'SD', 'SMP', 'SMA'].map(jenjang => (
                <div key={jenjang} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                  <div style={{ padding: '10px', backgroundColor: '#fef3c7', borderRadius: '6px' }}>
                    <div style={{ fontSize: '11px', color: '#92400e' }}>Revitalisasi Sekolah {jenjang}</div>
                    <div style={{ fontSize: '20px', fontWeight: 'bold' }}>
                      {formatNumber(selectedProvinceData.by_jenjang[jenjang as keyof typeof selectedProvinceData.by_jenjang])}
                    </div>
                  </div>
                  <div style={{ padding: '10px', backgroundColor: '#fef3c7', borderRadius: '6px' }}>
                    <div style={{ fontSize: '11px', color: '#92400e' }}>Anggaran Revitalisasi {jenjang}</div>
                    <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
                      {formatCurrency(selectedProvinceData.anggaran_by_jenjang[jenjang as keyof typeof selectedProvinceData.anggaran_by_jenjang])}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
              <h4 style={{ margin: '0 0 15px 0', fontSize: '16px' }}>
                Anggaran Revitalisasi Sekolah Berdasarkan Bentuk Pendidikan
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', width: '100%', overflow: 'hidden' }}>
                <div style={{ position: 'relative', maxWidth: '100%' }}>
                  <PieChart width={Math.min(450, window.innerWidth - 100)} height={350}>
                    <Pie
                      data={pieData}
                      cx={Math.min(225, (window.innerWidth - 100) / 2)}
                      cy={175}
                      innerRadius={Math.min(100, (window.innerWidth - 100) / 4.5)}
                      outerRadius={Math.min(150, (window.innerWidth - 100) / 3)}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ percent }: any) => `${(percent * 100).toFixed(1)}%`}
                      labelLine={false}
                    >
                      {pieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <ChartTooltip
                      formatter={(value: number) => formatCurrency(value)}
                      wrapperStyle={{ zIndex: 1000 }}
                    />
                  </PieChart>
                  <div style={{
                    position: 'absolute',
                    top: '175px',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    textAlign: 'center',
                    pointerEvents: 'none',
                    width: '180px',
                    zIndex: 10
                  }}>
                    <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '8px' }}>Total Anggaran</div>
                    <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#1e40af', lineHeight: '1.3' }}>
                      {formatCurrency(selectedProvinceData?.total_anggaran || 0)}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '20px', marginTop: '20px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  {pieData.map((entry, index) => (
                    <div key={entry.name} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '16px', height: '16px', backgroundColor: COLORS[index % COLORS.length], borderRadius: '3px' }}></div>
                      <span style={{ fontSize: '14px', fontWeight: '500' }}>{entry.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
        </div>
      </div>

      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '20px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <h3 style={{ margin: '0 0 15px 0', fontSize: '18px', textAlign: 'center' }}>
          Banyaknya Revitalisasi Sekolah berdasarkan Anggaran Revitalisasi Berdasarkan Provinsi
        </h3>
        <div style={{ overflowX: 'auto', width: '100%' }}>
          <ComposedChart
            width={Math.max(1800, provinceData.length * 45)}
            height={300}
            data={provinceData.sort((a, b) => b.total_anggaran - a.total_anggaran)}
            margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="provinsi"
              angle={-45}
              textAnchor="end"
              height={100}
              interval={0}
              tick={{ fontSize: 10 }}
            />
            <YAxis
              yAxisId="left"
              label={{ value: 'Jumlah Sekolah', angle: -90, position: 'insideLeft', offset: 10, dy: 50, style: { fontSize: '14px', fontWeight: 'bold' } }}
              tick={{ fontSize: 13 }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              label={{ value: 'Anggaran (%)', angle: 90, position: 'insideRight', offset: 10, dy: 50, style: { fontSize: '14px', fontWeight: 'bold' } }}
              tick={{ fontSize: 13 }}
            />
            <ChartTooltip
              formatter={(value: number, name: string) => {
                if (name === 'total_sekolah') return [formatNumber(value), 'Jumlah Sekolah'];
                if (name === 'percentage') return [`${value.toFixed(2)}%`, 'Persentase'];
                return [value, name];
              }}
            />
            <Legend
              verticalAlign="top"
              wrapperStyle={{ paddingBottom: '10px' }}
              formatter={(value) => {
                if (value === 'total_sekolah') return 'Jumlah Sekolah';
                if (value === 'percentage') return 'Persentase Anggaran';
                return value;
              }}
            />
            <Bar yAxisId="left" dataKey="total_sekolah" fill="#f59e0b" name="total_sekolah" />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey={(data: any) => {
                const totalNational = provinceData.reduce((sum, p) => sum + p.total_anggaran, 0);
                return (data.total_anggaran / totalNational * 100);
              }}
              stroke="#374151"
              strokeWidth={2}
              dot={{ fill: '#374151', r: 4 }}
              name="percentage"
            />
          </ComposedChart>
        </div>
      </div>
        </div>
      </div>
    </div>
  );
};

export default UnifiedDashboard;