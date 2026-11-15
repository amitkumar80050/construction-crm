const jwt = require('jsonwebtoken');

const parseCookies = (cookieHeader) => {
  const cookies = {};
  if (!cookieHeader) return cookies;
  const items = cookieHeader.split(';');
  for (const item of items) {
    const parts = item.split('=');
    const key = parts[0]?.trim();
    const value = parts.slice(1).join('=').trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(value);
      } catch (e) {
        cookies[key] = value;
      }
    }
  }
  return cookies;
};

const developerCreditAuth = (req, res, next) => {
  // Fail closed if feature is not explicitly enabled or configured
  const isEnabled = process.env.DEV_CREDIT_ENABLED === 'true';
  const jwtSecret = process.env.DEV_CREDIT_JWT_SECRET;

  if (!isEnabled || !jwtSecret) {
    return res.status(403).json({
      success: false,
      message: 'Developer portal is disabled or unconfigured.',
    });
  }

  // 1. Look for session cookie
  const cookies = parseCookies(req.headers.cookie);
  let token = cookies.dev_credit_session;

  // 2. Fallback to Authorization: Bearer <token>
  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. No active developer session.',
    });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret, {
      issuer: 'construction-crm-dev-portal',
      audience: 'developer-credit',
    });

    if (decoded.scope !== 'developer-credit') {
      return res.status(403).json({
        success: false,
        message: 'Invalid token scope for developer portal.',
      });
    }

    req.devUser = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Developer session is invalid or has expired.',
    });
  }
};

module.exports = {
  developerCreditAuth,
  parseCookies,
};

