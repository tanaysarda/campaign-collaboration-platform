const express = require('express');
const router = express.Router();

const {
  getCampaigns,
  getCampaign,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  applyToCampaign,
  updateApplication,
  matchInfluencer,
  getMyCampaigns,
  getMyMatches,
  getCampaignStats,
  discoverCampaigns
} = require('../controllers/campaignController');

const { protect, sponsorOnly, influencerOnly } = require('../middleware/auth');
const {
  createCampaignValidation,
  updateCampaignValidation,
  campaignFilterValidation,
  mongoIdValidation,
  paginationValidation
} = require('../middleware/validation');

// Public routes (with optional auth)
router.get('/', campaignFilterValidation, paginationValidation, getCampaigns);
router.get('/:id', mongoIdValidation(), getCampaign);

// Protected routes
router.use(protect);

// Sponsor routes
router.get('/my/campaigns', sponsorOnly, paginationValidation, getMyCampaigns);
router.get('/stats', sponsorOnly, getCampaignStats);
router.post('/', sponsorOnly, createCampaignValidation, createCampaign);
router.put('/:id', sponsorOnly, mongoIdValidation(), updateCampaignValidation, updateCampaign);
router.delete('/:id', sponsorOnly, mongoIdValidation(), deleteCampaign);

// Application routes
router.post('/:id/apply', influencerOnly, mongoIdValidation(), applyToCampaign);
router.put('/:id/applications/:applicationId', sponsorOnly, mongoIdValidation('id'), mongoIdValidation('applicationId'), updateApplication);
router.post('/:id/match', sponsorOnly, mongoIdValidation(), matchInfluencer);

// Influencer routes
router.get('/my/matches', influencerOnly, paginationValidation, getMyMatches);
router.get('/discover', influencerOnly, paginationValidation, discoverCampaigns);

module.exports = router;