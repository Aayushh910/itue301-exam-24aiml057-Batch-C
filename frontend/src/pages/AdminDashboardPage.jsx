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
import ShipmentStepper from '../components/ShipmentStepper.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Drawer from '../components/Drawer.jsx';
import ToggleSwitch from '../components/ToggleSwitch.jsx';
import { ListSkeleton, StatSkeletonGrid } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';
import {
  EyeIcon,
  EyeOffIcon,
  GridIcon,
  PackageIcon,
  PlusIcon,
  ShieldIcon,
  UsersIcon,
  WarehouseIcon,
} from '../components/Icons.jsx';
import './AdminDashboardPage.css';

const ADMIN_SECTIONS = [
  { id: 'overview', label: 'Overview', Icon: GridIcon },
  { id: 'customers', label: 'Customers', Icon: UsersIcon },
  { id: 'agents', label: 'Agents', Icon: ShieldIcon },
  { id: 'hubs', label: 'Hubs', Icon: WarehouseIcon },
  { id: 'parcels', label: 'Parcels', Icon: PackageIcon },
];

const AdminDashboardPage = () => {
  const { showToast } = useToast();
  const [activeSection, setActiveSection] = useState('overview');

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
  const [customerDrawerOpen, setCustomerDrawerOpen] = useState(false);
  const [selectedCustomerDetail, setSelectedCustomerDetail] = useState(null);
  const [customerDetailLoading, setCustomerDetailLoading] = useState(false);

  // Agents state
  const [agents, setAgents] = useState([]);
  const [agentPagination, setAgentPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [agentSearch, setAgentSearch] = useState('');
  const [agentsLoading, setAgentsLoading] = useState(false);
  const [agentsError, setAgentsError] = useState('');
  const [agentDrawerOpen, setAgentDrawerOpen] = useState(false);
  const [agentForm, setAgentForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [showAgentPassword, setShowAgentPassword] = useState(false);
  const [agentCreateLoading, setAgentCreateLoading] = useState(false);
  const [agentCreateError, setAgentCreateError] = useState('');

  // Hubs state
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(false);
  const [hubsError, setHubsError] = useState('');
  const [hubDrawerOpen, setHubDrawerOpen] = useState(false);
  const [hubForm, setHubForm] = useState({ name: '', city: '', pincode: '', isOperational: true });
  const [editingHubId, setEditingHubId] = useState('');
  const [hubSaveLoading, setHubSaveLoading] = useState(false);
  const [hubFormError, setHubFormError] = useState('');
  const [togglingHubId, setTogglingHubId] = useState('');

  // Parcels oversight state
  const [parcels, setParcels] = useState([]);
  const [parcelPagination, setParcelPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [parcelSearch, setParcelSearch] = useState('');
  const [parcelStatusFilter, setParcelStatusFilter] = useState('all');
  const [parcelsLoading, setParcelsLoading] = useState(false);
  const [parcelsError, setParcelsError] = useState('');
  const [parcelDrawerOpen, setParcelDrawerOpen] = useState(false);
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
      const data = await fetchAdminCustomers({ search, page, limit: 10 });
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
      const data = await fetchAdminAgents({ search, page, limit: 10 });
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
      const data = await fetchAdminParcels({ search, status, page, limit: 10 });
      setParcels(data?.parcels || []);
      setParcelPagination(data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (error) {
      setParcelsError(extractApiError(error, 'Failed to load parcels.'));
    } finally {
      setParcelsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeSection === 'overview') loadStats();
    if (activeSection === 'customers') loadCustomers(1, customerSearch);
    if (activeSection === 'agents') loadAgents(1, agentSearch);
    if (activeSection === 'hubs') loadHubs();
    if (activeSection === 'parcels') loadParcels(1, parcelSearch, parcelStatusFilter);
    // Load initial data when switching sidebar section
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  const handleInspectCustomer = async (customerId) => {
    setCustomerDrawerOpen(true);
    setCustomerDetailLoading(true);
    setSelectedCustomerDetail(null);
    setCustomersError('');
    try {
      const data = await fetchAdminCustomerById(customerId);
      setSelectedCustomerDetail(data);
    } catch (error) {
      setCustomersError(extractApiError(error, 'Failed to load customer details.'));
      setCustomerDrawerOpen(false);
    } finally {
      setCustomerDetailLoading(false);
    }
  };

  const handleCreateAgent = async (e) => {
    e.preventDefault();
    if (agentCreateLoading) return;
    setAgentCreateError('');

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
      setAgentDrawerOpen(false);
      showToast(`Agent provisioned: ${data.agent.email}`);
      loadAgents(1, agentSearch);
      loadStats();
    } catch (error) {
      setAgentCreateError(extractApiError(error, 'Failed to provision agent account.'));
    } finally {
      setAgentCreateLoading(false);
    }
  };

  const openCreateHubDrawer = () => {
    setEditingHubId('');
    setHubForm({ name: '', city: '', pincode: '', isOperational: true });
    setHubFormError('');
    setHubDrawerOpen(true);
  };

  const openEditHubDrawer = (hub) => {
    setEditingHubId(hub._id);
    setHubForm({
      name: hub.name,
      city: hub.city,
      pincode: hub.pincode,
      isOperational: hub.isOperational,
    });
    setHubFormError('');
    setHubDrawerOpen(true);
  };

  const handleHubFormSubmit = async (e) => {
    e.preventDefault();
    if (hubSaveLoading) return;
    setHubFormError('');

    if (!hubForm.name.trim() || !hubForm.city.trim() || !/^\d{6}$/.test(hubForm.pincode.trim())) {
      setHubFormError('Hub name, city, and a valid 6-digit pincode are required.');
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
        showToast(`Updated hub "${payload.name}"`);
      } else {
        await createAdminHub(payload);
        showToast(`Created hub "${payload.name}"`);
      }

      setHubDrawerOpen(false);
      setEditingHubId('');
      setHubForm({ name: '', city: '', pincode: '', isOperational: true });
      loadHubs();
      loadStats();
    } catch (error) {
      setHubFormError(extractApiError(error, 'Failed to save hub details.'));
    } finally {
      setHubSaveLoading(false);
    }
  };

  const handleToggleHubOperational = async (hub) => {
    if (togglingHubId) return;
    setTogglingHubId(hub._id);
    setHubsError('');
    try {
      await updateAdminHub(hub._id, { isOperational: !hub.isOperational });
      showToast(`${hub.name} marked ${!hub.isOperational ? 'Operational' : 'Non-Operational'}`);
      loadHubs();
      loadStats();
    } catch (error) {
      setHubsError(extractApiError(error, 'Failed to update hub operational status.'));
    } finally {
      setTogglingHubId('');
    }
  };

  const handleInspectParcel = async (parcelId) => {
    setParcelDrawerOpen(true);
    setParcelDetailLoading(true);
    setSelectedParcelDetail(null);
    setParcelsError('');
    try {
      const data = await fetchAdminParcelById(parcelId);
      setSelectedParcelDetail(data?.parcel || null);
    } catch (error) {
      setParcelsError(extractApiError(error, 'Failed to inspect parcel record.'));
      setParcelDrawerOpen(false);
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
            Monitor database metrics, manage customers and hubs, provision agents, and inspect all
            shipments.
          </p>
        </div>
      </header>

      <div className="admin-shell">
        <aside className="admin-sidebar" aria-label="Admin Navigation">
          {ADMIN_SECTIONS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={activeSection === id ? 'page' : undefined}
              className={`admin-sidebar__btn ${
                activeSection === id ? 'admin-sidebar__btn--active' : ''
              }`}
              onClick={() => setActiveSection(id)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </aside>

        <div className="admin-content">
          {/* SECTION 1: OVERVIEW */}
          {activeSection === 'overview' && (
            <div>
              {statsLoading ? (
                <StatSkeletonGrid count={6} />
              ) : statsError ? (
                <ErrorMessage message={statsError} onRetry={loadStats} />
              ) : stats ? (
                <div className="admin-overview-groups">
                  <div className="admin-stat-group">
                    <h2 className="admin-stat-group__title">Accounts</h2>
                    <div className="admin-stats-grid admin-stats-grid--two">
                      <article className="metric-card">
                        <span className="metric-card__label">Registered Customers</span>
                        <span className="metric-card__value">{stats.totalCustomers}</span>
                      </article>
                      <article className="metric-card">
                        <span className="metric-card__label">Registered Agents</span>
                        <span className="metric-card__value">{stats.totalAgents}</span>
                      </article>
                    </div>
                  </div>

                  <div className="admin-stat-group">
                    <h2 className="admin-stat-group__title">Shipments</h2>
                    <div className="admin-stats-grid">
                      <article className="metric-card">
                        <span className="metric-card__label">Total Parcels</span>
                        <span className="metric-card__value">{stats.totalParcels}</span>
                      </article>
                      <article className="metric-card">
                        <span className="metric-card__label">In Transit</span>
                        <span className="metric-card__value">{stats.inTransitParcels}</span>
                      </article>
                      <article className="metric-card">
                        <span className="metric-card__label">Delivered</span>
                        <span className="metric-card__value">{stats.deliveredParcels}</span>
                      </article>
                    </div>
                  </div>

                  <div className="admin-stat-group">
                    <h2 className="admin-stat-group__title">Hub Network</h2>
                    <div className="admin-stats-grid">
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
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* SECTION 2: CUSTOMERS */}
          {activeSection === 'customers' && (
            <section className="surface-card admin-card" aria-labelledby="customers-dir-heading">
              <div className="admin-card__header">
                <div className="admin-card__title-group">
                  <h2 id="customers-dir-heading" className="admin-card__title">
                    Customer Directory
                  </h2>
                  <span className="admin-card__count">Total: {customerPagination.total}</span>
                </div>
              </div>

              <div className="admin-card__body">
                <form
                  className="admin-toolbar"
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadCustomers(1, customerSearch);
                  }}
                >
                  <label htmlFor="admin-customer-search" className="sr-only">
                    Search customers
                  </label>
                  <input
                    id="admin-customer-search"
                    type="search"
                    className="form-control admin-toolbar__grow"
                    placeholder="Search by name, email, or phone..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                  />
                  <button type="submit" className="btn btn-secondary">
                    Search
                  </button>
                </form>

                {customersError && <ErrorMessage message={customersError} />}

                {customersLoading ? (
                  <ListSkeleton rows={4} />
                ) : customers.length === 0 ? (
                  <EmptyState
                    icon={<UsersIcon size={22} />}
                    title="No customers found"
                    description="No registered customer accounts match your current search."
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
                              <td data-label="Name">
                                <strong>{cust.name}</strong>
                              </td>
                              <td data-label="Email">{cust.email}</td>
                              <td data-label="Phone" className="mono-text tabular-nums">
                                {cust.phone}
                              </td>
                              <td data-label="Action">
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
                      <div className="admin-table-actions">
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
          )}

          {/* SECTION 3: AGENTS */}
          {activeSection === 'agents' && (
            <section className="surface-card admin-card" aria-labelledby="agents-dir-heading">
              <div className="admin-card__header">
                <div className="admin-card__title-group">
                  <h2 id="agents-dir-heading" className="admin-card__title">
                    Registered Agents
                  </h2>
                  <span className="admin-card__count">Total: {agentPagination.total}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setAgentCreateError('');
                    setAgentDrawerOpen(true);
                  }}
                >
                  <PlusIcon size={15} />
                  <span>Provision Agent</span>
                </button>
              </div>

              <div className="admin-card__body">
                <form
                  className="admin-toolbar"
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadAgents(1, agentSearch);
                  }}
                >
                  <label htmlFor="admin-agent-search" className="sr-only">
                    Search agents
                  </label>
                  <input
                    id="admin-agent-search"
                    type="search"
                    className="form-control admin-toolbar__grow"
                    placeholder="Search agents by name, email, or phone..."
                    value={agentSearch}
                    onChange={(e) => setAgentSearch(e.target.value)}
                  />
                  <button type="submit" className="btn btn-secondary">
                    Search
                  </button>
                </form>

                {agentsError && <ErrorMessage message={agentsError} />}

                {agentsLoading ? (
                  <ListSkeleton rows={4} />
                ) : agents.length === 0 ? (
                  <EmptyState
                    icon={<ShieldIcon size={22} />}
                    title="No agents found"
                    description="Provision a new dispatch agent to manage parcel milestones and hubs."
                    action={
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setAgentDrawerOpen(true)}
                      >
                        Provision Agent
                      </button>
                    }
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
                              <td data-label="Name">
                                <strong>{agent.name}</strong>
                              </td>
                              <td data-label="Email">{agent.email}</td>
                              <td data-label="Phone" className="mono-text tabular-nums">
                                {agent.phone}
                              </td>
                              <td data-label="Role">
                                <span className="admin-role-tag">{agent.role}</span>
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
                      <div className="admin-table-actions">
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
          )}

          {/* SECTION 4: HUBS */}
          {activeSection === 'hubs' && (
            <section className="surface-card admin-card" aria-labelledby="hubs-dir-heading">
              <div className="admin-card__header">
                <div className="admin-card__title-group">
                  <h2 id="hubs-dir-heading" className="admin-card__title">
                    Regional Dispatch Hubs
                  </h2>
                  <span className="admin-card__count">Total: {hubs.length}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={openCreateHubDrawer}
                >
                  <PlusIcon size={15} />
                  <span>Create Hub</span>
                </button>
              </div>

              <div className="admin-card__body">
                {hubsError && <ErrorMessage message={hubsError} onRetry={loadHubs} />}

                {hubsLoading ? (
                  <ListSkeleton rows={4} />
                ) : hubs.length === 0 ? (
                  <EmptyState
                    icon={<WarehouseIcon size={22} />}
                    title="No hubs configured"
                    description="Create a regional courier hub to enable customer bookings."
                    action={
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={openCreateHubDrawer}
                      >
                        Create Hub
                      </button>
                    }
                  />
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Hub Name</th>
                          <th>City</th>
                          <th>Pincode</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {hubs.map((hub) => (
                          <tr key={hub._id}>
                            <td data-label="Hub Name">
                              <strong>{hub.name}</strong>
                            </td>
                            <td data-label="City">{hub.city}</td>
                            <td data-label="Pincode" className="mono-text tabular-nums">
                              {hub.pincode}
                            </td>
                            <td data-label="Status">
                              <ToggleSwitch
                                checked={hub.isOperational}
                                disabled={togglingHubId === hub._id}
                                label={`Toggle operational status for ${hub.name}`}
                                onChange={() => handleToggleHubOperational(hub)}
                              />
                            </td>
                            <td data-label="Actions">
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openEditHubDrawer(hub)}
                              >
                                Edit Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* SECTION 5: PARCELS OVERSIGHT */}
          {activeSection === 'parcels' && (
            <section className="surface-card admin-card" aria-labelledby="parcels-dir-heading">
              <div className="admin-card__header">
                <div className="admin-card__title-group">
                  <h2 id="parcels-dir-heading" className="admin-card__title">
                    All Parcels Oversight
                  </h2>
                  <span className="admin-card__count">Total: {parcelPagination.total}</span>
                </div>
              </div>

              <div className="admin-card__body">
                <form
                  className="admin-toolbar"
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadParcels(1, parcelSearch, parcelStatusFilter);
                  }}
                >
                  <label htmlFor="admin-parcel-search" className="sr-only">
                    Search parcels by tracking ID or destination
                  </label>
                  <input
                    id="admin-parcel-search"
                    type="search"
                    className="form-control admin-toolbar__grow mono-text"
                    placeholder="Search by Tracking ID or destination..."
                    value={parcelSearch}
                    onChange={(e) => setParcelSearch(e.target.value)}
                  />
                  <label htmlFor="admin-parcel-status" className="sr-only">
                    Filter by parcel status
                  </label>
                  <select
                    id="admin-parcel-status"
                    className="form-control admin-toolbar__select"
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
                  <button type="submit" className="btn btn-secondary">
                    Search
                  </button>
                </form>

                {parcelsError && <ErrorMessage message={parcelsError} />}

                {parcelsLoading ? (
                  <ListSkeleton rows={4} />
                ) : parcels.length === 0 ? (
                  <EmptyState
                    icon={<PackageIcon size={22} />}
                    title="No parcels found"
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
                              <td data-label="Tracking ID" className="mono-text">
                                <strong>{parcel.trackingId}</strong>
                              </td>
                              <td data-label="Destination">{parcel.destinationCity}</td>
                              <td data-label="Status">
                                <StatusBadge status={parcel.status} />
                              </td>
                              <td data-label="Charge" className="mono-text tabular-nums">
                                ₹{parcel.charge}
                              </td>
                              <td data-label="Action">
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
                      <div className="admin-table-actions">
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
          )}
        </div>
      </div>

      {/* Customer Detail Drawer */}
      <Drawer
        isOpen={customerDrawerOpen}
        title="Customer Account Details"
        onClose={() => setCustomerDrawerOpen(false)}
      >
        {customerDetailLoading ? (
          <ListSkeleton rows={3} />
        ) : selectedCustomerDetail ? (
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
                <strong className="mono-text tabular-nums">
                  {selectedCustomerDetail.customer.phone}
                </strong>
              </li>
              <li className="admin-detail-row">
                <span>Total Parcels</span>
                <strong className="mono-text tabular-nums">
                  {selectedCustomerDetail.parcels?.length || 0}
                </strong>
              </li>
            </ul>

            {selectedCustomerDetail.parcels?.length > 0 && (
              <div className="admin-detail-parcels">
                <h3 className="admin-stat-group__title">Recent Shipments</h3>
                {selectedCustomerDetail.parcels.slice(0, 6).map((parcel) => (
                  <div key={parcel._id} className="admin-detail-parcel-item">
                    <div>
                      <div className="mono-text" style={{ fontWeight: 600 }}>
                        {parcel.trackingId}
                      </div>
                      <div style={{ fontSize: 'var(--text-12)', color: 'var(--color-text-muted)' }}>
                        {parcel.destinationCity} &middot;{' '}
                        <span className="mono-text tabular-nums">₹{parcel.charge}</span>
                      </div>
                    </div>
                    <StatusBadge status={parcel.status} />
                  </div>
                ))}
              </div>
            )}
          </>
        ) : null}
      </Drawer>

      {/* Provision Agent Drawer */}
      <Drawer
        isOpen={agentDrawerOpen}
        title="Provision New Agent"
        onClose={() => setAgentDrawerOpen(false)}
      >
        {agentCreateError && (
          <ErrorMessage message={agentCreateError} onDismiss={() => setAgentCreateError('')} />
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
            className={`btn btn-primary btn-block ${agentCreateLoading ? 'btn--loading' : ''}`}
            disabled={agentCreateLoading}
          >
            {agentCreateLoading ? 'Provisioning...' : 'Provision Agent Account'}
          </button>
        </form>
      </Drawer>

      {/* Create / Edit Hub Drawer */}
      <Drawer
        isOpen={hubDrawerOpen}
        title={editingHubId ? 'Edit Hub Details' : 'Create New Hub'}
        onClose={() => setHubDrawerOpen(false)}
      >
        {hubFormError && (
          <ErrorMessage message={hubFormError} onDismiss={() => setHubFormError('')} />
        )}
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

          <button
            type="submit"
            className={`btn btn-primary btn-block ${hubSaveLoading ? 'btn--loading' : ''}`}
            disabled={hubSaveLoading}
          >
            {hubSaveLoading ? 'Saving...' : editingHubId ? 'Save Hub Updates' : 'Create Hub'}
          </button>
        </form>
      </Drawer>

      {/* Parcel Inspection Drawer */}
      <Drawer
        isOpen={parcelDrawerOpen}
        title="Parcel Inspection"
        onClose={() => setParcelDrawerOpen(false)}
      >
        {parcelDetailLoading ? (
          <ListSkeleton rows={3} />
        ) : selectedParcelDetail ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong className="mono-text" style={{ color: 'var(--color-primary)' }}>
                {selectedParcelDetail.trackingId}
              </strong>
              <StatusBadge status={selectedParcelDetail.status} />
            </div>

            <ShipmentStepper
              status={selectedParcelDetail.status}
              updatedAt={selectedParcelDetail.updatedAt}
            />

            <ul className="admin-detail-list">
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
                <strong className="tabular-nums" style={{ textTransform: 'capitalize' }}>
                  <span className="mono-text">{selectedParcelDetail.weightKg} kg</span> &middot;{' '}
                  {selectedParcelDetail.serviceType}
                </strong>
              </li>
              <li className="admin-detail-row">
                <span>Confirmed Charge</span>
                <strong className="mono-text tabular-nums">₹{selectedParcelDetail.charge}</strong>
              </li>
            </ul>
          </>
        ) : null}
      </Drawer>
    </section>
  );
};

export default AdminDashboardPage;
