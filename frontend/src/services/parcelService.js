import api from './api.js';

export const createParcel = async ({ originHubId, destinationCity, weightKg, serviceType }) => {
  const response = await api.post('/parcels', {
    originHubId,
    destinationCity,
    weightKg,
    serviceType,
  });
  return response.data;
};

export const fetchMyParcels = async (status) => {
  const params = status && status !== 'all' ? { status } : undefined;
  const response = await api.get('/parcels/my', { params });
  return response.data;
};

export const cancelParcel = async (trackingId) => {
  const response = await api.patch(`/parcels/${encodeURIComponent(trackingId)}/cancel`);
  return response.data;
};

export const fetchAgentParcels = async (params) => {
  const response = await api.get('/parcels', { params });
  return response.data;
};

export const updateParcelStatus = async (trackingId, status) => {
  const response = await api.patch(`/parcels/${encodeURIComponent(trackingId)}/status`, {
    status,
  });
  return response.data;
};
