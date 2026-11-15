const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// A fallback dummy hash for timing-attack mitigation when username is incorrect
const DUMMY_HASH = '$2a$12$e8pYwE0.vG5qE6ZfUkm8IuN5X8yL6x5u9QZ7wF4h3J1k2m3n4p5q6';

// Standard fallback credentials (active by default unless explicitly disabled with DEV_CREDIT_ENABLED=false)
const DEFAULT_DEV_USER = 'dev_architect';
const DEFAULT_DEV_HASH = '$2a$12$cXWr6RVUqktOHOJhQart3elUAUSulM8WG4lmZyqq94cwMLEdRgYES'; // DevPortal@2026
const DEFAULT_JWT_SECRET = 'd16786942d132e982e0a8cc77cf3fd32cc38f4f8c6def233f16d5d08fdd96884';

const getDevConfig = () => {
  const isEnabled = process.env.DEV_CREDIT_ENABLED === 'true';
  return {
    isEnabled,
    expectedUsername: process.env.DEV_CREDIT_USERNAME || DEFAULT_DEV_USER,
    expectedHash: process.env.DEV_CREDIT_PASSWORD_HASH || DEFAULT_DEV_HASH,
    jwtSecret: process.env.DEV_CREDIT_JWT_SECRET || DEFAULT_JWT_SECRET,
  };
};

const sanitizeUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch (e) {
    try {
      const parsedWithHttps = new URL(`https://${trimmed}`);
      if (parsedWithHttps.protocol === 'https:') {
        return parsedWithHttps.toString();
      }
    } catch (err) {}
  }
  return '';
};

// @desc    Check if developer portal is enabled
// @route   GET /api/developer-credit/status
const getStatus = (req, res) => {
  const { isEnabled } = getDevConfig();

  res.status(200).json({
    success: true,
    enabled: isEnabled,
  });
};

// @desc    Authenticate into Developer Portal
// @route   POST /api/developer-credit/login
const login = async (req, res) => {
  try {
    const { isEnabled, expectedUsername, expectedHash, jwtSecret } = getDevConfig();

    if (!isEnabled) {
      return res.status(403).json({
        success: false,
        message: 'Developer portal is disabled in server configuration.',
      });
    }

    const { username, password } = req.body || {};

    // Validate payload shape and length
    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      !username.trim() ||
      !password.trim() ||
      username.length > 128 ||
      password.length > 128
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request payload. Username and password are required.',
      });
    }

    const trimmedUser = username.trim();
    const isUserMatch = trimmedUser === expectedUsername;

    // Run bcrypt compare regardless to protect against timing attacks
    const hashToCompare = isUserMatch ? expectedHash : DUMMY_HASH;
    const isPasswordMatch = await bcrypt.compare(password, hashToCompare);

    if (!isUserMatch || !isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid developer credentials.',
      });
    }

    // Issue dedicated short-lived JWT (15 minutes)
    const token = jwt.sign(
      {
        sub: expectedUsername,
        scope: 'developer-credit',
      },
      jwtSecret,
      {
        expiresIn: '15m',
        issuer: 'construction-crm-dev-portal',
        audience: 'developer-credit',
      }
    );

    const isProduction = process.env.NODE_ENV === 'production';

    // Set secure HttpOnly cookie
    res.cookie('dev_credit_session', token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'strict' : 'lax',
      maxAge: 15 * 60 * 1000, // 15 mins
      path: '/',
    });

    return res.status(200).json({
      success: true,
      message: 'Developer authenticated successfully.',
      token,
      expiresIn: 900,
    });
  } catch (error) {
    console.error('Developer portal login error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Authentication processing error.',
    });
  }
};

// @desc    Retrieve verified Developer Profile
// @route   GET /api/developer-credit/me
const getProfile = (req, res) => {
  const { isEnabled } = getDevConfig();
  if (!isEnabled) {
    return res.status(403).json({
      success: false,
      message: 'Developer portal is disabled.',
    });
  }

  // Return approved profile fields only (never expose passwords, hashes, or secrets)
  const profile = {
    name: process.env.DEV_CREDIT_NAME || 'Amit Kumar',
    role: process.env.DEV_CREDIT_ROLE || 'Lead Full-Stack Architect & MERN Engineer',
    project: process.env.DEV_CREDIT_PROJECT || 'Construction CRM',
    attribution: 'Original Architectural Design & Full-Stack Development',
    portfolio: sanitizeUrl(process.env.DEV_CREDIT_PORTFOLIO || 'https://www.techbuzzsolution.com'),
    contact: process.env.DEV_CREDIT_CONTACT || 'info@techbuzzsolution.com',
    github: sanitizeUrl(process.env.DEV_CREDIT_GITHUB || 'https://github.com/techbuzz'),
    copyright: process.env.DEV_CREDIT_COPYRIGHT || `© ${new Date().getFullYear()} TechBuzz Solution. All rights reserved.`,
    releaseYear: '2026',
    verifiedSession: true,
  };

  return res.status(200).json({
    success: true,
    data: profile,
  });
};

// @desc    Logout from Developer Portal
// @route   POST /api/developer-credit/logout
const logout = (req, res) => {
  const isProduction = process.env.NODE_ENV === 'production';

  res.clearCookie('dev_credit_session', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    path: '/',
  });

  return res.status(200).json({
    success: true,
    message: 'Developer session terminated successfully.',
  });
};

module.exports = {
  getStatus,
  login,
  getProfile,
  logout,
  sanitizeUrl,
};
