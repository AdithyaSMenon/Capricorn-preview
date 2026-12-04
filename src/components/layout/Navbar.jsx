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
  const buttonRef = useRef(null);

  useEffect(() => { setMenuOpen(false); }, [location]);

  useEffect(() => {
    const header = headerRef.current;
    let frame = null;
    let wasCollapsed = false;
    const update = () => {
      frame = null;
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const progress = Math.min(1, Math.max(0, window.scrollY / 150));
      // Move left before compressing the header so the logo never crosses the links.
      const slide = reduceMotion ? Number(progress >= 0.5) : Math.min(1, progress / 0.6);
      const fold = reduceMotion ? Number(progress >= 0.5) : Math.max(0, (progress - 0.6) / 0.4);
      header.style.setProperty('--brand-slide', String(slide));
      header.style.setProperty('--brand-fold', String(fold));
      const next = fold >= 1;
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
        <div className="cap-header-content">
          <Link to="/" className="navbar-logo" aria-label="Capricorn Diagnostics home">
            <img src={logo} alt="Capricorn Diagnostics" className="navbar-logo-img" />
          </Link>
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
            <button ref={buttonRef} type="button" aria-expanded={menuOpen} aria-controls={menuOpen ? 'mobile-navigation' : undefined}
              className={`hamburger${menuOpen ? ' open' : ''}`} onClick={() => setMenuOpen(v => !v)}
              aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}>
              <span/><span/><span/>
            </button>
          </div>
        </nav>
        </div>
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
