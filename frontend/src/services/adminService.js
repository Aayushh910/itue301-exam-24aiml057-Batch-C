import api from './api.js';

export const fetchAdminStats = async () => {
  const response = await api.get('/admin/stats');
  return response.data;
};

export const fetchAdminCustomers = async ({ search = '', page = 1, limit = 10 } = {}) => {
  const response = await api.get('/admin/customers', {
    params: { search: search || undefined, page, limit },
  });
  return response.data;
};

export const fetchAdminCustomerById = async (id) => {
  const response = await api.get(`/admin/customers/${encodeURIComponent(id)}`);
  return response.data;
};

export const fetchAdminAgents = async ({ search = '', page = 1, limit = 10 } = {}) => {
  const response = await api.get('/admin/agents', {
    params: { search: search || undefined, page, limit },
  });
  return response.data;
};

export const createAdminAgent = async ({ name, email, phone, password }) => {
  const response = await api.post('/admin/agents', {
    name,
    email,
    phone,
    password,
  });
  return response.data;
};

export const createAdminHub = async ({ name, city, pincode, isOperational }) => {
  const response = await api.post('/admin/hubs', {
    name,
    city,
    pincode,
    isOperational,
  });
  return response.data;
};

export const updateAdminHub = async (hubId, payload) => {
  const response = await api.patch(`/admin/hubs/${encodeURIComponent(hubId)}`, payload);
  return response.data;
};

export const fetchAdminParcels = async ({
  search = '',
  status = 'all',
  page = 1,
  limit = 10,
} = {}) => {
  const response = await api.get('/admin/parcels', {
    params: {
      search: search || undefined,
      status: status && status !== 'all' ? status : undefined,
      page,
      limit,
    },
  });
  return response.data;
};

export const fetchAdminParcelById = async (id) => {
  const response = await api.get(`/admin/parcels/${encodeURIComponent(id)}`);
  return response.data;
};
