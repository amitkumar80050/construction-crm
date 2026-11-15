const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const developerCreditController = require('../controllers/developerCreditController');
const { developerCreditAuth } = require('../middleware/developerCreditAuth');

const devLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
});

// Lightweight status check (to let frontend know if portal is active without revealing secrets)
router.get('/status', developerCreditController.getStatus);

// Authenticate developer
router.post('/login', devLoginLimiter, developerCreditController.login);

// Retrieve verified developer profile (Protected by dedicated developer session)
router.get('/me', developerCreditAuth, developerCreditController.getProfile);

// Terminate developer session
router.post('/logout', developerCreditController.logout);

module.exports = router;

