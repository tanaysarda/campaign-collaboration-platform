const express = require('express');
const router = express.Router();

const {
  register,
  login,
  getMe,
  updateProfile,
  updateSponsorProfile,
  updateInfluencerProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  logout,
  deleteAccount
} = require('../controllers/authController');

const { protect } = require('../middleware/auth');
const {
  registerValidation,
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  updateProfileValidation,
  updateSponsorProfileValidation,
  updateInfluencerProfileValidation
} = require('../middleware/validation');

// Public routes
router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);
router.post('/forgot-password', forgotPasswordValidation, forgotPassword);
router.post('/reset-password', resetPasswordValidation, resetPassword);

// Protected routes
router.use(protect);

router.get('/me', getMe);
router.put('/profile', updateProfileValidation, updateProfile);
router.put('/profile/sponsor', updateSponsorProfileValidation, updateSponsorProfile);
router.put('/profile/influencer', updateInfluencerProfileValidation, updateInfluencerProfile);
router.put('/password', changePassword);
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', resendVerification);
router.post('/logout', logout);
router.delete('/account', deleteAccount);

module.exports = router;