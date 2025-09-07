import axios from 'axios';

const API_BASE_URL = 'https://localhost:7069/api'; // Backend port

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const pointService = {
  // SADECE BU METHOD GÜNCELLENDİ - arama parametresi eklendi
  getAll: (params = {}) => {
    if (params.search && params.search.trim()) {
      return api.get(
        `/point/Search?search=${encodeURIComponent(params.search.trim())}`
      );
    }
    return api.get('/point/GetAll');
  },

  // Get single point
  getById: (id) => api.get(`/point/GetById/${id}`),

  // Add new point
  add: (pointData) => api.post('/point/Add', pointData),

  // Update point
  update: (id, pointData) => api.put(`/point/Update/${id}`, pointData),

  // Delete point
  delete: (id) => api.delete(`/point/Delete/${id}`),

  // Add multiple points
  addRange: (pointsData) => api.post('/point/AddRange', pointsData),

  // Get as GeoJSON
  getAllGeoJson: () => api.get('/point/GetAllGeoJson'),

  // WKT araması için yeni method
  searchByWKT: (wkt) => {
    return api.get(`/point/Search?search=${encodeURIComponent(wkt)}`);
  },

  // Eski search method - geriye dönük uyumluluk için
  search: async (searchTerm) => {
    const response = await api.get(
      `/point/Search?search=${encodeURIComponent(searchTerm)}`
    );
    return response;
  },
};

export default api;
