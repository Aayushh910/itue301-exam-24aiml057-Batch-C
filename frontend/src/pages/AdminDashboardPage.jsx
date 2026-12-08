import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../services/api.js';
import { fetchHubs } from '../services/hubService.js';
import {
  createAdminAgent,
  createAdminHub,
  fetchAdminAgents,
  fetchAdminCustomerById,
  fetchAdminCustomers,
  fetchAdminParcelById,
  fetchAdminParcels,
  fetchAdminStats,
  updateAdminHub,
} from '../services/adminService.js';
import FormInput from '../components/FormInput.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { EyeIcon, EyeOffIcon, PackageIcon, ShieldIcon, WarehouseIcon } from '../components/Icons.jsx';
import './AdminDashboardPage.css';

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'customers', label: 'Customers' },
  { id: 'agents', label: 'Agents' },
  { id: 'hubs', label: 'Hubs' },
  { id: 'parcels', label: 'Parcels' },
];

const AdminDashboardPage = () => {
  const [activeTab, setActiveTab] = useState('overview');

  // Overview stats
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  // Customers state
  const [customers, setCustomers] = useState([]);
  const [customerPagination, setCustomerPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [customerSearch, setCustomerSearch] = useState('');
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersError, setCustomersError] = useState('');
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState(null);
  const [customerDetailLoading, setCustomerDetailLoading] = useState(false);

  // Agents state
  const [agents, setAgents] = useState([]);
  const [agentPagination, setAgentPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [agentSearch, setAgentSearch] = useState('');
  const [agentsLoading, setAgentsLoading] = useState(false);
  const [agentsError, setAgentsError] = useState('');
  const [agentForm, setAgentForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [showAgentPassword, setShowAgentPassword] = useState(false);
  const [agentCreateLoading, setAgentCreateLoading] = useState(false);
  const [agentCreateError, setAgentCreateError] = useState('');
  const [agentCreateSuccess, setAgentCreateSuccess] = useState('');

  // Hubs state
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(false);
  const [hubsError, setHubsError] = useState('');
  const [hubForm, setHubForm] = useState({ name: '', city: '', pincode: '', isOperational: true });
  const [editingHubId, setEditingHubId] = useState('');
  const [hubSaveLoading, setHubSaveLoading] = useState(false);
  const [hubActionError, setHubActionError] = useState('');
  const [hubActionSuccess, setHubActionSuccess] = useState('');

  // Parcels oversight state
  const [parcels, setParcels] = useState([]);
  const [parcelPagination, setParcelPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [parcelSearch, setParcelSearch] = useState('');
  const [parcelStatusFilter, setParcelStatusFilter] = useState('all');
  const [parcelsLoading, setParcelsLoading] = useState(false);
  const [parcelsError, setParcelsError] = useState('');
  const [selectedParcelDetail, setSelectedParcelDetail] = useState(null);
  const [parcelDetailLoading, setParcelDetailLoading] = useState(false);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    try {
      const data = await fetchAdminStats();
      setStats(data?.stats || null);
    } catch (error) {
      setStatsError(extractApiError(error, 'Failed to load platform overview statistics.'));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadCustomers = useCallback(async (page = 1, search = '') => {
    setCustomersLoading(true);
    setCustomersError('');
    try {
      const data = await fetchAdminCustomers({ search, page, limit: 8 });
      setCustomers(data?.customers || []);
      setCustomerPagination(data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (error) {
      setCustomersError(extractApiError(error, 'Failed to load registered customers.'));
    } finally {
      setCustomersLoading(false);
    }
  }, []);

  const loadAgents = useCallback(async (page = 1, search = '') => {
    setAgentsLoading(true);
    setAgentsError('');
    try {
      const data = await fetchAdminAgents({ search, page, limit: 8 });
      setAgents(data?.agents || []);
      setAgentPagination(data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (error) {
      setAgentsError(extractApiError(error, 'Failed to load agent accounts.'));
    } finally {
      setAgentsLoading(false);
    }
  }, []);

  const loadHubs = useCallback(async () => {
    setHubsLoading(true);
    setHubsError('');
    try {
      const data = await fetchHubs();
      setHubs(data?.hubs || []);
    } catch (error) {
      setHubsError(extractApiError(error, 'Failed to load dispatch hubs.'));
    } finally {
      setHubsLoading(false);
    }
  }, []);

  const loadParcels = useCallback(async (page = 1, search = '', status = 'all') => {
    setParcelsLoading(true);
    setParcelsError('');
    try {
      const data = await fetchAdminParcels({ search, status, page, limit: 8 });
      setParcels(data?.parcels || []);
      setParcelPagination(data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (error) {
      setParcelsError(extractApiError(error, 'Failed to load parcels.'));
    } finally {
      setParcelsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'overview') loadStats();
    if (activeTab === 'customers') loadCustomers(1, customerSearch);
    if (activeTab === 'agents') loadAgents(1, agentSearch);
    if (activeTab === 'hubs') loadHubs();
    if (activeTab === 'parcels') loadParcels(1, parcelSearch, parcelStatusFilter);
    // Intentionally load on tab switch; searches trigger explicitly via form submit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleInspectCustomer = async (customerId) => {
    setCustomerDetailLoading(true);
    setCustomersError('');
    try {
      const data = await fetchAdminCustomerById(customerId);
      setSelectedCustomerDetail(data);
    } catch (error) {
      setCustomersError(extractApiError(error, 'Failed to load customer details.'));
    } finally {
      setCustomerDetailLoading(false);
    }
  };

  const handleCreateAgent = async (e) => {
    e.preventDefault();
    if (agentCreateLoading) return;
    setAgentCreateError('');
    setAgentCreateSuccess('');

    if (
      !agentForm.name.trim() ||
      !agentForm.email.trim() ||
      !agentForm.phone.trim() ||
      agentForm.password.length < 6
    ) {
      setAgentCreateError(
        'Provide agent name, valid email, phone number, and password (minimum 6 characters).'
      );
      return;
    }

    setAgentCreateLoading(true);
    try {
      const data = await createAdminAgent({
        name: agentForm.name.trim(),
        email: agentForm.email.trim().toLowerCase(),
        phone: agentForm.phone.trim(),
        password: agentForm.password,
      });

      setAgentForm({ name: '', email: '', phone: '', password: '' });
      setAgentCreateSuccess(`Agent account created for ${data.agent.email}.`);
      loadAgents(1, agentSearch);
      loadStats();
    } catch (error) {
      setAgentCreateError(extractApiError(error, 'Failed to provision agent account.'));
    } finally {
      setAgentCreateLoading(false);
    }
  };

  const handleHubFormSubmit = async (e) => {
    e.preventDefault();
    if (hubSaveLoading) return;
    setHubActionError('');
    setHubActionSuccess('');

    if (!hubForm.name.trim() || !hubForm.city.trim() || !/^\d{6}$/.test(hubForm.pincode.trim())) {
      setHubActionError('Hub name, city, and a valid 6-digit pincode are required.');
      return;
    }

    setHubSaveLoading(true);
    try {
      const payload = {
        name: hubForm.name.trim(),
        city: hubForm.city.trim(),
        pincode: hubForm.pincode.trim(),
        isOperational: hubForm.isOperational,
      };

      if (editingHubId) {
        await updateAdminHub(editingHubId, payload);
        setHubActionSuccess(`Updated hub "${payload.name}".`);
      } else {
        await createAdminHub(payload);
        setHubActionSuccess(`Created new hub "${payload.name}".`);
      }

      setEditingHubId('');
      setHubForm({ name: '', city: '', pincode: '', isOperational: true });
      loadHubs();
      loadStats();
    } catch (error) {
      setHubActionError(extractApiError(error, 'Failed to save hub details.'));
    } finally {
      setHubSaveLoading(false);
    }
  };

  const handleToggleHubOperational = async (hub) => {
    setHubActionError('');
    setHubActionSuccess('');
    try {
      await updateAdminHub(hub._id, { isOperational: !hub.isOperational });
      setHubActionSuccess(
        `${hub.name} marked ${!hub.isOperational ? 'Operational' : 'Non-Operational'}.`
      );
      loadHubs();
      loadStats();
    } catch (error) {
      setHubActionError(extractApiError(error, 'Failed to update hub operational status.'));
    }
  };

  const handleInspectParcel = async (parcelId) => {
    setParcelDetailLoading(true);
    setParcelsError('');
    try {
      const data = await fetchAdminParcelById(parcelId);
      setSelectedParcelDetail(data?.parcel || null);
    } catch (error) {
      setParcelsError(extractApiError(error, 'Failed to inspect parcel record.'));
    } finally {
      setParcelDetailLoading(false);
    }
  };

  return (
    <section aria-labelledby="admin-dashboard-heading">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">System Administration</span>
          <h1 id="admin-dashboard-heading" className="page-title">
            Admin Operations Console
          </h1>
          <p className="page-subtitle">
            Monitor live network metrics, manage customers and regional hubs, provision dispatch
            agents, and audit all parcel records.
          </p>
        </div>
      </header>

      <div className="admin-tabs" role="tablist" aria-label="Admin Console Sections">
        {ADMIN_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`admin-tab ${activeTab === tab.id ? 'admin-tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div>
          {statsLoading ? (
            <LoadingSpinner fullPage label="Loading live database statistics..." />
          ) : statsError ? (
            <ErrorMessage message={statsError} onRetry={loadStats} />
          ) : stats ? (
            <div className="admin-stats-grid">
              <article className="metric-card">
                <span className="metric-card__label">Registered Customers</span>
                <span className="metric-card__value">{stats.totalCustomers}</span>
              </article>
              <article className="metric-card">
                <span className="metric-card__label">Registered Agents</span>
                <span className="metric-card__value">{stats.totalAgents}</span>
              </article>
              <article className="metric-card">
                <span className="metric-card__label">Total Parcels</span>
                <span className="metric-card__value">{stats.totalParcels}</span>
              </article>
              <article className="metric-card">
                <span className="metric-card__label">Delivered Parcels</span>
                <span className="metric-card__value">{stats.deliveredParcels}</span>
              </article>
              <article className="metric-card">
                <span className="metric-card__label">Parcels In Transit</span>
                <span className="metric-card__value">{stats.inTransitParcels}</span>
              </article>
              <article className="metric-card">
                <span className="metric-card__label">Total Hubs</span>
                <span className="metric-card__value">{stats.totalHubs}</span>
              </article>
              <article className="metric-card">
                <span className="metric-card__label">Operational Hubs</span>
                <span className="metric-card__value">{stats.operationalHubs}</span>
              </article>
              <article className="metric-card">
                <span className="metric-card__label">Non-Operational Hubs</span>
                <span className="metric-card__value">{stats.nonOperationalHubs}</span>
              </article>
            </div>
          ) : null}
        </div>
      )}

      {/* TAB 2: CUSTOMERS */}
      {activeTab === 'customers' && (
        <div className="admin-split-grid">
          <section className="surface-card admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Customer Directory</h2>
              <span className="mono-text" style={{ fontSize: '0.75rem' }}>
                Total: {customerPagination.total}
              </span>
            </div>

            <div className="admin-card__body">
              <form
                className="admin-toolbar"
                onSubmit={(e) => {
                  e.preventDefault();
                  loadCustomers(1, customerSearch);
                }}
              >
                <input
                  type="search"
                  className="form-control admin-toolbar__grow"
                  placeholder="Search by name, email, or phone..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Search
                </button>
              </form>

              {customersError && <ErrorMessage message={customersError} />}

              {customersLoading ? (
                <LoadingSpinner label="Loading customers..." />
              ) : customers.length === 0 ? (
                <EmptyState
                  title="No Customers Found"
                  description="No registered customer accounts match your query."
                />
              ) : (
                <>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Phone</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {customers.map((cust) => (
                          <tr key={cust._id}>
                            <td>
                              <strong>{cust.name}</strong>
                            </td>
                            <td>{cust.email}</td>
                            <td className="mono-text">{cust.phone}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleInspectCustomer(cust._id)}
                              >
                                Inspect
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="admin-pagination">
                    <span>
                      Page {customerPagination.page} of {customerPagination.totalPages}
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={customerPagination.page <= 1}
                        onClick={() =>
                          loadCustomers(customerPagination.page - 1, customerSearch)
                        }
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={customerPagination.page >= customerPagination.totalPages}
                        onClick={() =>
                          loadCustomers(customerPagination.page + 1, customerSearch)
                        }
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          <aside className="surface-card admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Customer Account Details</h2>
            </div>

            <div className="admin-detail-panel">
              {customerDetailLoading ? (
                <LoadingSpinner label="Loading customer profile..." />
              ) : !selectedCustomerDetail ? (
                <EmptyState
                  title="Select a Customer"
                  description="Choose any customer from the directory to view their account profile and parcel history."
                />
              ) : (
                <>
                  <ul className="admin-detail-list">
                    <li className="admin-detail-row">
                      <span>Name</span>
                      <strong>{selectedCustomerDetail.customer.name}</strong>
                    </li>
                    <li className="admin-detail-row">
                      <span>Email</span>
                      <strong>{selectedCustomerDetail.customer.email}</strong>
                    </li>
                    <li className="admin-detail-row">
                      <span>Phone</span>
                      <strong className="mono-text">{selectedCustomerDetail.customer.phone}</strong>
                    </li>
                    <li className="admin-detail-row">
                      <span>Total Parcels</span>
                      <strong className="mono-text">
                        {selectedCustomerDetail.parcels?.length || 0}
                      </strong>
                    </li>
                  </ul>

                  {selectedCustomerDetail.parcels?.length > 0 && (
                    <div className="agent-list">
                      {selectedCustomerDetail.parcels.slice(0, 5).map((parcel) => (
                        <div key={parcel._id} className="agent-row">
                          <div className="agent-row__top">
                            <span className="agent-row__id">{parcel.trackingId}</span>
                            <StatusBadge status={parcel.status} />
                          </div>
                          <div className="agent-row__meta">
                            Destination: {parcel.destinationCity} &middot; ₹{parcel.charge}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 3: AGENTS */}
      {activeTab === 'agents' && (
        <div className="admin-split-grid">
          <section className="surface-card admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Registered Dispatch Agents</h2>
              <span className="mono-text" style={{ fontSize: '0.75rem' }}>
                Total: {agentPagination.total}
              </span>
            </div>

            <div className="admin-card__body">
              <form
                className="admin-toolbar"
                onSubmit={(e) => {
                  e.preventDefault();
                  loadAgents(1, agentSearch);
                }}
              >
                <input
                  type="search"
                  className="form-control admin-toolbar__grow"
                  placeholder="Search agents by name or email..."
                  value={agentSearch}
                  onChange={(e) => setAgentSearch(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Search
                </button>
              </form>

              {agentsError && <ErrorMessage message={agentsError} />}

              {agentsLoading ? (
                <LoadingSpinner label="Loading agent accounts..." />
              ) : agents.length === 0 ? (
                <EmptyState
                  icon={<ShieldIcon size={22} />}
                  title="No Agents Found"
                  description="Provision a new dispatch agent using the form on the right."
                />
              ) : (
                <>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Phone</th>
                          <th>Role</th>
                        </tr>
                      </thead>
                      <tbody>
                        {agents.map((agent) => (
                          <tr key={agent._id}>
                            <td>
                              <strong>{agent.name}</strong>
                            </td>
                            <td>{agent.email}</td>
                            <td className="mono-text">{agent.phone}</td>
                            <td>
                              <span className="navbar__user-role">{agent.role}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="admin-pagination">
                    <span>
                      Page {agentPagination.page} of {agentPagination.totalPages}
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={agentPagination.page <= 1}
                        onClick={() => loadAgents(agentPagination.page - 1, agentSearch)}
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={agentPagination.page >= agentPagination.totalPages}
                        onClick={() => loadAgents(agentPagination.page + 1, agentSearch)}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          <aside className="surface-card admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Provision New Agent</h2>
            </div>

            <div className="admin-card__body">
              {agentCreateError && (
                <ErrorMessage
                  message={agentCreateError}
                  onDismiss={() => setAgentCreateError('')}
                />
              )}
              {agentCreateSuccess && (
                <div className="admin-success-banner" role="status">
                  {agentCreateSuccess}
                </div>
              )}

              <form className="admin-form-stack" onSubmit={handleCreateAgent} noValidate>
                <FormInput
                  name="agentName"
                  label="Full Name"
                  value={agentForm.name}
                  onChange={(e) => setAgentForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Rohan Verma"
                  required
                  disabled={agentCreateLoading}
                />
                <FormInput
                  name="agentEmail"
                  label="Email Address"
                  type="email"
                  value={agentForm.email}
                  onChange={(e) => setAgentForm((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="agent@swiftparcel.local"
                  required
                  disabled={agentCreateLoading}
                />
                <FormInput
                  name="agentPhone"
                  label="Phone Number"
                  type="tel"
                  value={agentForm.phone}
                  onChange={(e) => setAgentForm((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="+91 98765 00001"
                  required
                  disabled={agentCreateLoading}
                />
                <FormInput
                  name="agentPassword"
                  label="Initial Password"
                  type={showAgentPassword ? 'text' : 'password'}
                  value={agentForm.password}
                  onChange={(e) => setAgentForm((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder="Minimum 6 characters"
                  required
                  disabled={agentCreateLoading}
                  rightElement={
                    <button
                      type="button"
                      className="form-addon-btn"
                      onClick={() => setShowAgentPassword((prev) => !prev)}
                      aria-label={showAgentPassword ? 'Hide password' : 'Show password'}
                    >
                      {showAgentPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                    </button>
                  }
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  disabled={agentCreateLoading}
                >
                  {agentCreateLoading ? 'Provisioning...' : 'Provision Agent Account'}
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 4: HUBS */}
      {activeTab === 'hubs' && (
        <div className="admin-split-grid">
          <section className="surface-card admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Regional Dispatch Hubs</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadHubs}>
                Refresh
              </button>
            </div>

            <div className="admin-card__body">
              {hubsError && <ErrorMessage message={hubsError} onRetry={loadHubs} />}
              {hubActionError && (
                <ErrorMessage message={hubActionError} onDismiss={() => setHubActionError('')} />
              )}
              {hubActionSuccess && (
                <div className="admin-success-banner" role="status">
                  {hubActionSuccess}
                </div>
              )}

              {hubsLoading ? (
                <LoadingSpinner label="Loading hubs..." />
              ) : hubs.length === 0 ? (
                <EmptyState
                  icon={<WarehouseIcon size={22} />}
                  title="No Hubs Configured"
                  description="Create your first regional courier hub using the form."
                />
              ) : (
                <div className="agent-list">
                  {hubs.map((hub) => (
                    <article key={hub._id} className="agent-row">
                      <div className="agent-row__top">
                        <div>
                          <div className="agent-row__id">{hub.name}</div>
                          <div className="agent-row__meta">
                            {hub.city} &middot; Pincode{' '}
                            <span className="mono-text">{hub.pincode}</span>
                          </div>
                        </div>
                        <span
                          className={`hub-status-pill ${
                            hub.isOperational
                              ? 'hub-status-pill--active'
                              : 'hub-status-pill--inactive'
                          }`}
                        >
                          {hub.isOperational ? 'Operational' : 'Non-Operational'}
                        </span>
                      </div>
                      <div className="agent-row__controls">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setEditingHubId(hub._id);
                            setHubForm({
                              name: hub.name,
                              city: hub.city,
                              pincode: hub.pincode,
                              isOperational: hub.isOperational,
                            });
                            setHubActionError('');
                            setHubActionSuccess('');
                          }}
                        >
                          Edit Details
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            hub.isOperational ? 'btn-danger-outline' : 'btn-primary'
                          }`}
                          onClick={() => handleToggleHubOperational(hub)}
                        >
                          {hub.isOperational ? 'Mark Non-Operational' : 'Mark Operational'}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>

          <aside className="surface-card admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">
                {editingHubId ? 'Update Hub Details' : 'Create New Hub'}
              </h2>
            </div>

            <div className="admin-card__body">
              <form className="admin-form-stack" onSubmit={handleHubFormSubmit} noValidate>
                <FormInput
                  name="hubName"
                  label="Hub Name"
                  value={hubForm.name}
                  onChange={(e) => setHubForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Pune West Dispatch Hub"
                  required
                  disabled={hubSaveLoading}
                />
                <FormInput
                  name="hubCity"
                  label="City"
                  value={hubForm.city}
                  onChange={(e) => setHubForm((prev) => ({ ...prev, city: e.target.value }))}
                  placeholder="Pune"
                  required
                  disabled={hubSaveLoading}
                />
                <FormInput
                  name="hubPincode"
                  label="6-Digit Pincode"
                  value={hubForm.pincode}
                  onChange={(e) => setHubForm((prev) => ({ ...prev, pincode: e.target.value }))}
                  placeholder="411001"
                  required
                  disabled={hubSaveLoading}
                />

                <label className="admin-checkbox-row">
                  <input
                    type="checkbox"
                    checked={hubForm.isOperational}
                    onChange={(e) =>
                      setHubForm((prev) => ({ ...prev, isOperational: e.target.checked }))
                    }
                    disabled={hubSaveLoading}
                  />
                  <span>Hub is operational for customer bookings</span>
                </label>

                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={hubSaveLoading}
                  >
                    {hubSaveLoading
                      ? 'Saving...'
                      : editingHubId
                        ? 'Save Hub Updates'
                        : 'Create Hub'}
                  </button>
                  {editingHubId && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setEditingHubId('');
                        setHubForm({ name: '', city: '', pincode: '', isOperational: true });
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 5: PARCELS OVERSIGHT */}
      {activeTab === 'parcels' && (
        <div className="admin-split-grid">
          <section className="surface-card admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">All Parcels Oversight</h2>
              <span className="mono-text" style={{ fontSize: '0.75rem' }}>
                Total: {parcelPagination.total}
              </span>
            </div>

            <div className="admin-card__body">
              <form
                className="admin-toolbar"
                onSubmit={(e) => {
                  e.preventDefault();
                  loadParcels(1, parcelSearch, parcelStatusFilter);
                }}
              >
                <input
                  type="search"
                  className="form-control admin-toolbar__grow mono-text"
                  placeholder="Search by Tracking ID or destination..."
                  value={parcelSearch}
                  onChange={(e) => setParcelSearch(e.target.value)}
                />
                <select
                  className="form-control"
                  style={{ width: 'auto' }}
                  value={parcelStatusFilter}
                  onChange={(e) => {
                    const nextStatus = e.target.value;
                    setParcelStatusFilter(nextStatus);
                    loadParcels(1, parcelSearch, nextStatus);
                  }}
                >
                  <option value="all">All Statuses</option>
                  <option value="booked">Booked</option>
                  <option value="in_transit">In Transit</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <button type="submit" className="btn btn-primary btn-sm">
                  Search
                </button>
              </form>

              {parcelsError && <ErrorMessage message={parcelsError} />}

              {parcelsLoading ? (
                <LoadingSpinner label="Loading parcel records..." />
              ) : parcels.length === 0 ? (
                <EmptyState
                  icon={<PackageIcon size={22} />}
                  title="No Parcels Found"
                  description="No parcel records match the active tracking ID or status filter."
                />
              ) : (
                <>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Tracking ID</th>
                          <th>Destination</th>
                          <th>Status</th>
                          <th>Charge</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parcels.map((parcel) => (
                          <tr key={parcel._id}>
                            <td className="mono-text">
                              <strong>{parcel.trackingId}</strong>
                            </td>
                            <td>{parcel.destinationCity}</td>
                            <td>
                              <StatusBadge status={parcel.status} />
                            </td>
                            <td className="mono-text">₹{parcel.charge}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleInspectParcel(parcel._id)}
                              >
                                Inspect
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="admin-pagination">
                    <span>
                      Page {parcelPagination.page} of {parcelPagination.totalPages}
                    </span>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={parcelPagination.page <= 1}
                        onClick={() =>
                          loadParcels(parcelPagination.page - 1, parcelSearch, parcelStatusFilter)
                        }
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={parcelPagination.page >= parcelPagination.totalPages}
                        onClick={() =>
                          loadParcels(parcelPagination.page + 1, parcelSearch, parcelStatusFilter)
                        }
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          <aside className="surface-card admin-card">
            <div className="admin-card__header">
              <h2 className="admin-card__title">Parcel Inspection</h2>
            </div>

            <div className="admin-detail-panel">
              {parcelDetailLoading ? (
                <LoadingSpinner label="Loading parcel details..." />
              ) : !selectedParcelDetail ? (
                <EmptyState
                  title="Select a Parcel"
                  description="Click Inspect on any parcel row to view origin hub, customer details, weight, and charge."
                />
              ) : (
                <ul className="admin-detail-list">
                  <li className="admin-detail-row">
                    <span>Tracking ID</span>
                    <strong className="mono-text">{selectedParcelDetail.trackingId}</strong>
                  </li>
                  <li className="admin-detail-row">
                    <span>Status</span>
                    <StatusBadge status={selectedParcelDetail.status} />
                  </li>
                  <li className="admin-detail-row">
                    <span>Customer</span>
                    <strong>
                      {selectedParcelDetail.customerId
                        ? `${selectedParcelDetail.customerId.name} (${selectedParcelDetail.customerId.email})`
                        : '—'}
                    </strong>
                  </li>
                  <li className="admin-detail-row">
                    <span>Origin Hub</span>
                    <strong>
                      {selectedParcelDetail.originHubId
                        ? `${selectedParcelDetail.originHubId.name} (${selectedParcelDetail.originHubId.city})`
                        : '—'}
                    </strong>
                  </li>
                  <li className="admin-detail-row">
                    <span>Destination</span>
                    <strong>{selectedParcelDetail.destinationCity}</strong>
                  </li>
                  <li className="admin-detail-row">
                    <span>Weight &amp; Tier</span>
                    <strong style={{ textTransform: 'capitalize' }}>
                      {selectedParcelDetail.weightKg} kg · {selectedParcelDetail.serviceType}
                    </strong>
                  </li>
                  <li className="admin-detail-row">
                    <span>Confirmed Charge</span>
                    <strong className="mono-text">₹{selectedParcelDetail.charge}</strong>
                  </li>
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}
    </section>
  );
};

export default AdminDashboardPage;
