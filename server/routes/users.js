const express = require('express');
const router = express.Router();

const {
  getProfile,
  searchUsers,
  getSuggestedMatches,
  getUserMatches,
  getTopInfluencers,
  getTopSponsors,
  toggleFollow,
  reportUser,
  blockUser,
  uploadAvatar
} = require('../controllers/userController');

const { protect, optionalAuth, sponsorOnly } = require('../middleware/auth');
const {
  searchValidation,
  mongoIdValidation,
  paginationValidation
} = require('../middleware/validation');

// Public routes
router.get('/top-influencers', getTopInfluencers);
router.get('/top-sponsors', getTopSponsors);
router.get('/profile/:id', mongoIdValidation(), getProfile);

// Protected routes
router.use(protect);

router.get('/search', searchValidation, paginationValidation, searchUsers);
router.get('/matches', paginationValidation, getUserMatches);
router.get('/matches/suggested', sponsorOnly, getSuggestedMatches);
router.post('/:id/follow', mongoIdValidation(), toggleFollow);
router.post('/:id/report', mongoIdValidation(), reportUser);
router.post('/:id/block', mongoIdValidation(), blockUser);
router.post('/avatar', uploadAvatar);

module.exports = router;