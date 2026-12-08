import api from './api.js';

export const fetchHubs = async () => {
  const response = await api.get('/hubs');
  return response.data;
};

export const updateHubOperationalStatus = async (hubId, isOperational) => {
  const response = await api.patch(`/hubs/${hubId}`, { isOperational });
  return response.data;
};
