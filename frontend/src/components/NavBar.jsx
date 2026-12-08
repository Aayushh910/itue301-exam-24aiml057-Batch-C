import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { getDefaultRouteForRole } from '../context/AuthContext.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { CloseIcon, LogOutIcon, MenuIcon, PackageIcon } from './Icons.jsx';
import './NavBar.css';

const NavBar = () => {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAuthenticated = Boolean(token && customer);
  const isCustomer = role === 'customer';
  const isAgent = role === 'agent';
  const isAdmin = role === 'admin';

  const brandTarget = isAuthenticated ? getDefaultRouteForRole(role) : '/';

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/', { replace: true });
  };

  const closeMenu = () => setMobileOpen(false);

  const renderRoleLinks = (onItemClick) => (
    <>
      {isCustomer && (
        <>
          <NavLink
            to="/dashboard"
            onClick={onItemClick}
            className={({ isActive }) =>
              `navbar__link ${isActive ? 'navbar__link--active' : ''}`
            }
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/book"
            onClick={onItemClick}
            className={({ isActive }) =>
              `navbar__link ${isActive ? 'navbar__link--active' : ''}`
            }
          >
            Book Parcel
          </NavLink>
          <NavLink
            to="/my-parcels"
            onClick={onItemClick}
            className={({ isActive }) =>
              `navbar__link ${isActive ? 'navbar__link--active' : ''}`
            }
          >
            My Parcels
          </NavLink>
        </>
      )}

      {isAgent && (
        <NavLink
          to="/agent"
          onClick={onItemClick}
          className={({ isActive }) =>
            `navbar__link ${isActive ? 'navbar__link--active' : ''}`
          }
        >
          Agent Panel
        </NavLink>
      )}

      {isAdmin && (
        <NavLink
          to="/admin"
          onClick={onItemClick}
          className={({ isActive }) =>
            `navbar__link ${isActive ? 'navbar__link--active' : ''}`
          }
        >
          Admin Console
        </NavLink>
      )}
    </>
  );

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <NavLink to={brandTarget} className="navbar__brand" onClick={closeMenu}>
          <span className="navbar__brand-mark">
            <PackageIcon size={18} />
          </span>
          <span>SwiftParcel</span>
        </NavLink>

        {isAuthenticated && (
          <>
            <nav className="navbar__links" aria-label="Primary Navigation">
              {renderRoleLinks(undefined)}
            </nav>

            <div className="navbar__actions">
              <div className="navbar__user">
                <span className="navbar__user-name">{customer.name}</span>
                <span className="navbar__user-role">{role}</span>
              </div>
              <button type="button" className="navbar__signout" onClick={handleLogout}>
                <LogOutIcon size={15} />
                <span>Sign Out</span>
              </button>
            </div>

            <button
              type="button"
              className="navbar__mobile-toggle"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
            >
              {mobileOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
            </button>
          </>
        )}
      </div>

      {isAuthenticated && (
        <div
          id="mobile-nav-drawer"
          className={`navbar__mobile-drawer ${mobileOpen ? 'navbar__mobile-drawer--open' : ''}`}
        >
          {renderRoleLinks(closeMenu)}

          <div className="navbar__mobile-user">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-8)' }}>
              <span className="navbar__user-name">{customer.name}</span>
              <span className="navbar__user-role">{role}</span>
            </div>
            <button type="button" className="navbar__signout" onClick={handleLogout}>
              <LogOutIcon size={15} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default NavBar;
