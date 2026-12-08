import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { CloseIcon, LogOutIcon, MenuIcon, PackageIcon } from './Icons.jsx';
import './NavBar.css';

const NavBar = () => {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAuthenticated = Boolean(token && customer);
  const isAgent = role === 'agent' || role === 'admin';
  const isCustomer = role === 'customer';

  const brandTarget = !isAuthenticated ? '/' : isAgent ? '/agent' : '/book';

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/', { replace: true });
  };

  const closeMenu = () => setMobileOpen(false);

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <NavLink to={brandTarget} className="navbar__brand" onClick={closeMenu}>
          <span className="navbar__brand-mark">
            <PackageIcon size={18} />
          </span>
          <span>SwiftParcel</span>
          <span className="navbar__brand-tag">Dispatch</span>
        </NavLink>

        {isAuthenticated && (
          <>
            <nav className="navbar__links" aria-label="Primary Navigation">
              {isCustomer && (
                <>
                  <NavLink
                    to="/book"
                    className={({ isActive }) =>
                      `navbar__link ${isActive ? 'navbar__link--active' : ''}`
                    }
                  >
                    Book Parcel
                  </NavLink>
                  <NavLink
                    to="/my-parcels"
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
                  className={({ isActive }) =>
                    `navbar__link ${isActive ? 'navbar__link--active' : ''}`
                  }
                >
                  Agent Panel
                </NavLink>
              )}
            </nav>

            <div className="navbar__actions">
              <div className="navbar__user">
                <span className="navbar__user-name">{customer.name}</span>
                <span className="navbar__user-role">{role}</span>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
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
            >
              {mobileOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
            </button>
          </>
        )}
      </div>

      {isAuthenticated && (
        <div className={`navbar__mobile-drawer ${mobileOpen ? 'navbar__mobile-drawer--open' : ''}`}>
          {isCustomer && (
            <>
              <NavLink
                to="/book"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `navbar__link ${isActive ? 'navbar__link--active' : ''}`
                }
              >
                Book Parcel
              </NavLink>
              <NavLink
                to="/my-parcels"
                onClick={closeMenu}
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
              onClick={closeMenu}
              className={({ isActive }) =>
                `navbar__link ${isActive ? 'navbar__link--active' : ''}`
              }
            >
              Agent Panel
            </NavLink>
          )}

          <div className="navbar__mobile-user">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="navbar__user-name">{customer.name}</span>
              <span className="navbar__user-role">{role}</span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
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
