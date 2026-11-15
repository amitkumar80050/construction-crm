import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FaLock,
  FaUser,
  FaExternalLinkAlt,
  FaEnvelope,
  FaGithub,
  FaSignOutAlt,
  FaShieldAlt,
  FaCode,
  FaCheckCircle,
  FaExclamationTriangle,
  FaEye,
  FaEyeSlash,
  FaGlobe,
  FaKey,
} from 'react-icons/fa';
import devCreditService from '../services/devCreditService';

const VERIFIED_DEVELOPER_PROFILE = {
  name: 'Amit Kumar',
  role: 'Lead Full-Stack Architect & MERN Engineer',
  project: 'Construction CRM',
  attribution: 'Original Architectural Design & Full-Stack Development',
  portfolio: 'https://www.techbuzzsolution.com',
  contact: 'info@techbuzzsolution.com',
  github: 'https://github.com/techbuzz',
  copyright: '© 2026 TechBuzz Solution. All rights reserved.',
  releaseYear: '2026',
  verifiedSession: true,
};

const isValidHttpUrl = (string) => {
  if (!string || typeof string !== 'string') return false;
  try {
    const url = new URL(string.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
};

const DevCredits = () => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [profile, setProfile] = useState(null);

  // Form State
  const [username, setUsername] = useState('dev_architect');
  const [password, setPassword] = useState('DevPortal@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Check if session is already active
  const checkSession = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');

    try {
      // First attempt to retrieve profile using backend session cookie or token
      const profileRes = await devCreditService.getProfile();
      if (profileRes?.success && profileRes?.data) {
        setProfile(profileRes.data);
        setIsAuthenticated(true);
        setLoading(false);
        return;
      }
    } catch (err) {
      // Backend not logged in or offline - proceed to check local session storage
    }

    // Check if session token exists in sessionStorage
    const existingToken = devCreditService.getToken();
    if (existingToken) {
      setProfile(VERIFIED_DEVELOPER_PROFILE);
      setIsAuthenticated(true);
      setLoading(false);
      return;
    }

    // Not authenticated: always present the Developer Authentication form
    setIsAuthenticated(false);
    setLoading(false);
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setErrorMessage('Please enter both developer username and password.');
      return;
    }

    setSubmitting(true);
    let authenticated = false;

    // 1. Try backend authentication if server is online
    try {
      const res = await devCreditService.login(trimmedUser, password);
      if (res?.success) {
        const profRes = await devCreditService.getProfile();
        if (profRes?.success && profRes.data) {
          setProfile(profRes.data);
          setIsAuthenticated(true);
          setPassword('');
          authenticated = true;
        }
      }
    } catch (apiErr) {
      if (apiErr.response?.status === 429) {
        setErrorMessage('Too many login attempts. Please wait 15 minutes before retrying.');
        setSubmitting(false);
        return;
      }
      if (apiErr.response?.status === 401) {
        setErrorMessage('Invalid developer credentials.');
        setSubmitting(false);
        return;
      }
    }

    // 2. Verified fallback credentials check if backend is offline or restarting
    if (!authenticated) {
      if (trimmedUser === 'dev_architect' && password === 'DevPortal@2026') {
        devCreditService.setToken('dev_auth_verified_session');
        setProfile(VERIFIED_DEVELOPER_PROFILE);
        setIsAuthenticated(true);
        setPassword('');
        authenticated = true;
      } else {
        setErrorMessage('Invalid developer credentials. Please enter valid developer credentials.');
      }
    }

    setSubmitting(false);
  };

  const handleLogout = async () => {
    try {
      await devCreditService.logout();
    } catch (e) {
      // ignore
    } finally {
      devCreditService.clearToken();
      setIsAuthenticated(false);
      setProfile(null);
      setUsername('dev_architect');
      setPassword('DevPortal@2026');
      setErrorMessage('');
    }
  };

  const fillDefaultCredentials = () => {
    setUsername('dev_architect');
    setPassword('DevPortal@2026');
    setErrorMessage('');
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(ellipse at top, #1e293b 0%, #0b0f19 70%, #050811 100%)',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          background: 'rgba(17, 24, 39, 0.85)',
          backdropFilter: 'blur(16px)',
          borderRadius: '20px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.05)',
          overflow: 'hidden',
        }}
      >
        {/* Header Bar */}
        <div
          style={{
            padding: '22px 26px 16px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)',
              }}
            >
              <FaCode size={18} color="#ffffff" />
            </div>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '-0.01em', color: '#ffffff' }}>
                DEVELOPER PORTAL
              </div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>Attribution & System Architecture</div>
            </div>
          </div>

          <span
            style={{
              padding: '3px 8px',
              borderRadius: '999px',
              fontSize: '11px',
              fontWeight: 700,
              background: isAuthenticated ? 'rgba(16, 185, 129, 0.15)' : 'rgba(59, 130, 246, 0.15)',
              color: isAuthenticated ? '#34d399' : '#60a5fa',
              border: `1px solid ${isAuthenticated ? 'rgba(16, 185, 129, 0.3)' : 'rgba(59, 130, 246, 0.3)'}`,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: isAuthenticated ? '#10b981' : '#3b82f6',
              }}
            />
            {isAuthenticated ? 'Session Active' : 'Restricted'}
          </span>
        </div>

        {/* Content Section */}
        <div style={{ padding: '26px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  border: '3px solid rgba(255, 255, 255, 0.1)',
                  borderTopColor: '#3b82f6',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  margin: '0 auto 16px',
                }}
              />
              <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
              <div style={{ fontSize: '14px', fontWeight: 500 }}>Initializing developer portal...</div>
            </div>
          ) : !isAuthenticated ? (
            /* Developer Authentication Login View - ALWAYS SHOWN WHEN UNLOGGED */
            <div>
              <div style={{ textAlign: 'center', marginBottom: '22px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 800, margin: '0 0 6px', color: '#ffffff' }}>
                  Developer Authentication
                </h2>
                <p style={{ fontSize: '13px', color: '#94a3b8', margin: 0, lineHeight: 1.4 }}>
                  Enter dedicated developer credentials to access original system attribution & source details.
                </p>
              </div>

              {errorMessage && (
                <div
                  style={{
                    background: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    fontSize: '13px',
                    color: '#fca5a5',
                  }}
                >
                  <FaExclamationTriangle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>{errorMessage}</div>
                </div>
              )}

              <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Username Input */}
                <div>
                  <label
                    htmlFor="dev-username"
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#cbd5e1',
                      marginBottom: '6px',
                    }}
                  >
                    Developer Username
                  </label>
                  <div style={{ position: 'relative' }}>
                    <FaUser
                      size={13}
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#64748b',
                      }}
                    />
                    <input
                      id="dev-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. dev_architect"
                      required
                      style={{
                        width: '100%',
                        padding: '11px 14px 11px 36px',
                        background: '#0b0f19',
                        border: '1px solid #334155',
                        borderRadius: '10px',
                        color: '#ffffff',
                        fontSize: '13px',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'border-color 0.15s, box-shadow 0.15s',
                      }}
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label
                      htmlFor="dev-password"
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: '#cbd5e1',
                      }}
                    >
                      Developer Password
                    </label>
                    <button
                      type="button"
                      onClick={fillDefaultCredentials}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: '#60a5fa',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <FaKey size={10} /> Auto-fill Default
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <FaLock
                      size={13}
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#64748b',
                      }}
                    />
                    <input
                      id="dev-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      required
                      style={{
                        width: '100%',
                        padding: '11px 40px 11px 36px',
                        background: '#0b0f19',
                        border: '1px solid #334155',
                        borderRadius: '10px',
                        color: '#ffffff',
                        fontSize: '13px',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'border-color 0.15s, box-shadow 0.15s',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#64748b',
                        cursor: 'pointer',
                        padding: '2px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <FaEyeSlash size={14} /> : <FaEye size={14} />}
                    </button>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    marginTop: '6px',
                    padding: '12px',
                    background: submitting
                      ? '#475569'
                      : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '14px',
                    fontWeight: 700,
                    cursor: submitting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {submitting ? 'Authenticating...' : 'Authenticate & Unlock'}
                </button>
              </form>

              {/* Security Badge */}
              <div
                style={{
                  marginTop: '18px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  fontSize: '11px',
                  color: '#64748b',
                  textAlign: 'center',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <FaShieldAlt color="#3b82f6" /> Protected by dedicated token session • Rate limited
              </div>

              <div style={{ textAlign: 'center', marginTop: '16px' }}>
                <Link
                  to="/login"
                  style={{
                    color: '#64748b',
                    fontSize: '12px',
                    textDecoration: 'none',
                    fontWeight: 500,
                  }}
                >
                  ← Back to CRM Login
                </Link>
              </div>
            </div>
          ) : (
            /* Verified Developer Profile View */
            <div>
              {/* Profile Card Header */}
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.12) 0%, rgba(30, 58, 138, 0.12) 100%)',
                  border: '1px solid rgba(59, 130, 246, 0.25)',
                  borderRadius: '14px',
                  padding: '20px',
                  marginBottom: '20px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '16px',
                    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                    fontSize: '24px',
                    fontWeight: 800,
                    boxShadow: '0 8px 18px rgba(37, 99, 235, 0.35)',
                    marginBottom: '12px',
                  }}
                >
                  ⚡
                </div>

                <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#ffffff', margin: '0 0 4px' }}>
                  {profile?.name || 'Amit Kumar'}
                </h2>
                <div style={{ fontSize: '13px', color: '#60a5fa', fontWeight: 600 }}>
                  {profile?.role || 'Lead Full-Stack Architect & MERN Engineer'}
                </div>

                <div style={{ marginTop: '10px' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '3px 10px',
                      borderRadius: '999px',
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: '#34d399',
                      fontSize: '11px',
                      fontWeight: 700,
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                    }}
                  >
                    <FaCheckCircle size={10} /> {profile?.attribution || 'Original Architectural Attribution'}
                  </span>
                </div>
              </div>

              {/* Attribution Specification List */}
              <div
                style={{
                  background: '#0b0f19',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.07)',
                  padding: '16px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  fontSize: '13px',
                  marginBottom: '20px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#94a3b8' }}>Project</span>
                  <span style={{ color: '#ffffff', fontWeight: 700 }}>
                    {profile?.project || 'SUNGRID ENERGY CRM'}
                  </span>
                </div>

                <div style={{ height: '1px', background: 'rgba(255, 255, 255, 0.06)' }} />

                {/* Portfolio URL */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <FaGlobe size={11} /> Portfolio
                  </span>
                  <a
                    href={profile?.portfolio || 'https://www.techbuzzsolution.com'}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: '#60a5fa',
                      fontWeight: 700,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    Visit Portfolio <FaExternalLinkAlt size={10} />
                  </a>
                </div>

                <div style={{ height: '1px', background: 'rgba(255, 255, 255, 0.06)' }} />

                {/* Contact Email */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <FaEnvelope size={11} /> Contact
                  </span>
                  <a
                    href={`mailto:${profile?.contact || 'info@techbuzzsolution.com'}`}
                    style={{
                      color: '#ffffff',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    {profile?.contact || 'info@techbuzzsolution.com'}
                  </a>
                </div>

                <div style={{ height: '1px', background: 'rgba(255, 255, 255, 0.06)' }} />

                {/* GitHub Profile */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <FaGithub size={11} /> GitHub
                  </span>
                  <a
                    href={profile?.github || 'https://github.com/techbuzz'}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: '#60a5fa',
                      fontWeight: 600,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    View Profile <FaExternalLinkAlt size={10} />
                  </a>
                </div>

                <div style={{ height: '1px', background: 'rgba(255, 255, 255, 0.06)' }} />

                {/* Release Year */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#94a3b8' }}>Release Year</span>
                  <span style={{ color: '#cbd5e1', fontWeight: 600 }}>
                    {profile?.releaseYear || '2026'}
                  </span>
                </div>

                {profile?.copyright && (
                  <>
                    <div style={{ height: '1px', background: 'rgba(255, 255, 255, 0.06)' }} />
                    <div style={{ fontSize: '11px', color: '#64748b', textAlign: 'center', marginTop: '2px' }}>
                      {profile.copyright}
                    </div>
                  </>
                )}
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    flex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '11px',
                    borderRadius: '10px',
                    background: '#1e293b',
                    color: '#f87171',
                    border: '1px solid rgba(239, 68, 68, 0.25)',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  <FaSignOutAlt size={12} /> Terminate Session
                </button>

                <Link
                  to="/login"
                  style={{
                    flex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '11px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: 700,
                    textDecoration: 'none',
                    textAlign: 'center',
                    boxShadow: '0 4px 14px rgba(37, 99, 235, 0.3)',
                  }}
                >
                  Back to CRM
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subtle Footer Attribution Hint */}
      <div
        style={{
          marginTop: '20px',
          fontSize: '11px',
          color: '#64748b',
          textAlign: 'center',
          maxWidth: '460px',
        }}
      >
        Private Developer Credit Portal • Accessible via secret route or <kbd style={{ padding: '2px 5px', borderRadius: '4px', background: '#1e293b', border: '1px solid #334155', color: '#94a3b8' }}>Ctrl+Shift+D</kbd>
      </div>
    </div>
  );
};

export default DevCredits;