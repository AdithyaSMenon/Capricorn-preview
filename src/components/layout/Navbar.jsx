import { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import logo from '../../assets/logo.png';
import '../../styles/navbar.css';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/products', label: 'Products' },
  { to: '/brand-partners', label: 'Brand Partners' },
  { to: '/lab-solutions', label: 'Laboratory Solutions' },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const headerRef = useRef(null);
  const brandRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => { setMenuOpen(false); }, [location]);

  useEffect(() => {
    const header = headerRef.current;
    const brand = brandRef.current;
    let frame = null;
    let wasCollapsed = false;
    const update = () => {
      frame = null;
      const height = brand.offsetHeight;
      const distance = Math.min(height, Math.max(0, window.scrollY));
      const progress = height ? distance / height : 1;
      header.style.setProperty('--header-offset', `${distance}px`);
      header.style.setProperty('--brand-progress', String(progress));
      const next = progress >= 1;
      if (next !== wasCollapsed) {
        wasCollapsed = next;
        setCollapsed(next);
      }
    };
    const schedule = () => {
      if (frame === null) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = event => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menuOpen]);

  return (
    <>
      <div className="cap-header-spacer" aria-hidden="true" />
      <header ref={headerRef} className={`cap-header${collapsed ? ' is-collapsed' : ''}`}>
        <div ref={brandRef} className="cap-brand-row" aria-hidden={collapsed ? true : undefined} inert={collapsed}>
          <div className="cap-brand-inner">
            <Link to="/" className="navbar-logo" aria-label="Capricorn Diagnostics home">
              <img src={logo} alt="Capricorn Diagnostics" className="navbar-logo-img" />
            </Link>
            <div className="cap-brand-title" aria-label="Capricorn Diagnostics">
              <span className="cap-brand-name">Capricorn</span>
              <span className="cap-brand-subtitle">Diagnostics</span>
            </div>
          </div>
        </div>
        <nav aria-label="Main navigation" className="navbar">
          <div className="navbar-inner">
            <div className="navbar-links">
              {navLinks.map(link => (
                <NavLink key={link.to} to={link.to} end={link.to === '/'} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                  {link.label}
                </NavLink>
              ))}
              <NavLink to="/contact" className={({ isActive }) => `nav-link navbar-cta${isActive ? ' active' : ''}`}>
                Contact Us
              </NavLink>
            </div>
            <NavLink to="/" end className="cap-mobile-home">Home</NavLink>
            <button ref={buttonRef} type="button" aria-expanded={menuOpen} aria-controls={menuOpen ? 'mobile-navigation' : undefined}
              className={`hamburger${menuOpen ? ' open' : ''}`} onClick={() => setMenuOpen(v => !v)}
              aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}>
              <span/><span/><span/>
            </button>
          </div>
        </nav>
        {menuOpen && (
          <nav id="mobile-navigation" aria-label="Mobile navigation" className="mobile-menu open">
            {navLinks.map(link => (
              <NavLink key={link.to} to={link.to} end={link.to === '/'} className={({ isActive }) => `mobile-link${isActive ? ' active' : ''}`}>
                {link.label}
              </NavLink>
            ))}
            <NavLink to="/contact" className={({ isActive }) => `mobile-link mobile-contact${isActive ? ' active' : ''}`}>
              Contact Us
            </NavLink>
          </nav>
        )}
      </header>
    </>
  );
}
