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

export const cancelParcel = async (parcelId) => {
  const response = await api.patch(`/parcels/${encodeURIComponent(parcelId)}/cancel`);
  return response.data;
};

export const lookupParcelForAgent = async (identifier) => {
  const response = await api.get(`/parcels/lookup/${encodeURIComponent(identifier)}`);
  return response.data;
};

export const updateParcelStatus = async (parcelId, status) => {
  const response = await api.patch(`/parcels/${encodeURIComponent(parcelId)}/status`, {
    status,
  });
  return response.data;
};
