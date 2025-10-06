import { RevitalisasiData, NationalSummary, ProvinceSummary } from '../types';

const API_BASE_URL = 'http://localhost:3001/api';

export const revitalisasiApi = {
  getAllData: async (): Promise<RevitalisasiData[]> => {
    const response = await fetch(`${API_BASE_URL}/revitalisasi`);
    if (!response.ok) throw new Error('Failed to fetch data');
    return response.json();
  },

  getNationalSummary: async (): Promise<NationalSummary[]> => {
    const response = await fetch(`${API_BASE_URL}/revitalisasi/national-summary`);
    if (!response.ok) throw new Error('Failed to fetch national summary');
    return response.json();
  },

  getProvinceSummary: async (): Promise<ProvinceSummary[]> => {
    const response = await fetch(`${API_BASE_URL}/revitalisasi/province-summary`);
    if (!response.ok) throw new Error('Failed to fetch province summary');
    return response.json();
  },

  getDataByProvince: async (provinsi: string): Promise<RevitalisasiData[]> => {
    const response = await fetch(`${API_BASE_URL}/revitalisasi/province/${encodeURIComponent(provinsi)}`);
    if (!response.ok) throw new Error('Failed to fetch province data');
    return response.json();
  },

  getDataByKabupaten: async (provinsi: string, kabupaten: string): Promise<RevitalisasiData[]> => {
    const response = await fetch(`${API_BASE_URL}/revitalisasi/province/${encodeURIComponent(provinsi)}/kabupaten/${encodeURIComponent(kabupaten)}`);
    if (!response.ok) throw new Error('Failed to fetch kabupaten data');
    return response.json();
  }
};