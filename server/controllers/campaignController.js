const Campaign = require('../models/Campaign');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { getIO } = require('../sockets');

// @desc    Get all campaigns with filters
// @route   GET /api/campaigns
// @access  Public/Private
const getCampaigns = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      status,
      category,
      niche,
      platform,
      minBudget,
      maxBudget,
      startDateFrom,
      startDateTo,
      sort = '-createdAt',
      search
    } = req.query;

    // Build filter
    const filter = {};

    // Status filter
    if (status) {
      filter.status = status;
    } else if (!req.user || req.user.role === 'influencer') {
      // Public view shows only published/active
      filter.status = { $in: ['published', 'active'] };
    }

    // Category filter
    if (category) filter.category = category;

    // Niche filter
    if (niche) filter['requirements.niches'] = niche;

    // Platform filter
    if (platform) filter['requirements.platforms.platform'] = platform;

    // Budget range
    if (minBudget || maxBudget) {
      filter['budget.total'] = {};
      if (minBudget) filter['budget.total'].$gte = Number(minBudget);
      if (maxBudget) filter['budget.total'].$lte = Number(maxBudget);
    }

    // Date range
    if (startDateFrom || startDateTo) {
      filter.startDate = {};
      if (startDateFrom) filter.startDate.$gte = new Date(startDateFrom);
      if (startDateTo) filter.startDate.$lte = new Date(startDateTo);
    }

    // Search
    if (search) {
      filter.$text = { $search: search };
    }

    // If user is sponsor, they can see their own campaigns of any status
    if (req.user && req.user.role === 'sponsor') {
      const sponsorFilter = { ...filter };
      if (!status) {
        // Sponsors can see all their campaigns regardless of status
        delete sponsorFilter.status;
      }
      filter.$or = [
        filter,
        { sponsor: req.user.id, ...sponsorFilter }
      ];
      delete filter.status;
    }

    // Execute query
    const campaigns = await Campaign.find(filter)
      .populate('sponsor', 'firstName lastName username avatar companyName verification')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    const total = await Campaign.countDocuments(filter);

    res.json({
      success: true,
      campaigns,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get campaigns error:', error);
    res.status(500).json({
      error: 'Failed to fetch campaigns',
      code: 'GET_CAMPAIGNS_FAILED'
    });
  }
};

// @desc    Get single campaign
// @route   GET /api/campaigns/:id
// @access  Public/Private
const getCampaign = async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id)
      .populate('sponsor', 'firstName lastName username avatar companyName verification metrics')
      .populate('applications.influencer', 'firstName lastName username avatar niches platforms metrics verification')
      .populate('matches.influencer', 'firstName lastName username avatar niches platforms metrics verification')
      .lean();

    if (!campaign) {
      return res.status(404).json({
        error: 'Campaign not found',
        code: 'CAMPAIGN_NOT_FOUND'
      });
    }

    // Check access for private/invite_only campaigns
    if (campaign.settings?.visibility === 'private' ||
        campaign.settings?.visibility === 'invite_only') {
      if (!req.user || (campaign.sponsor._id.toString() !== req.user.id &&
          !campaign.matches.some(m => m.influencer._id.toString() === req.user.id))) {
        return res.status(403).json({
          error: 'Access denied',
          code: 'ACCESS_DENIED'
        });
      }
    }

    // Increment view count
    await Campaign.findByIdAndUpdate(req.params.id, { $inc: { 'analytics.views': 1 } });

    res.json({
      success: true,
      campaign
    });
  } catch (error) {
    console.error('Get campaign error:', error);
    res.status(500).json({
      error: 'Failed to fetch campaign',
      code: 'GET_CAMPAIGN_FAILED'
    });
  }
};

// @desc    Create campaign
// @route   POST /api/campaigns
// @access  Private (Sponsor only)
const createCampaign = async (req, res) => {
  try {
    if (req.user.role !== 'sponsor') {
      return res.status(403).json({
        error: 'Only sponsors can create campaigns',
        code: 'FORBIDDEN'
      });
    }

    const campaignData = {
      ...req.body,
      sponsor: req.user.id
    };

    const campaign = await Campaign.create(campaignData);

    await campaign.populate('sponsor', 'firstName lastName username avatar companyName verification');

    res.status(201).json({
      success: true,
      message: 'Campaign created successfully',
      campaign
    });
  } catch (error) {
    console.error('Create campaign error:', error);
    res.status(500).json({
      error: 'Failed to create campaign',
      code: 'CREATE_CAMPAIGN_FAILED'
    });
  }
};

// @desc    Update campaign
// @route   PUT /api/campaigns/:id
// @access  Private (Sponsor - owner only)
const updateCampaign = async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);

    if (!campaign) {
      return res.status(404).json({
        error: 'Campaign not found',
        code: 'CAMPAIGN_NOT_FOUND'
      });
    }

    // Check ownership
    if (campaign.sponsor.toString() !== req.user.id) {
      return res.status(403).json({
        error: 'Not authorized to update this campaign',
        code: 'FORBIDDEN'
      });
    }

    // Don't allow updating certain fields after publishing
    const restrictedFields = ['sponsor', 'analytics'];
    const updates = { ...req.body };
    restrictedFields.forEach(field => delete updates[field]);

    // If campaign is published/active, restrict more fields
    if (['published', 'active', 'completed'].includes(campaign.status)) {
      const publishedRestricted = ['budget.total', 'requirements', 'startDate', 'endDate'];
      publishedRestricted.forEach(field => delete updates[field]);
    }

    const updatedCampaign = await Campaign.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate('sponsor', 'firstName lastName username avatar companyName verification');

    // Notify matched influencers of updates
    const io = getIO();
    if (io && updatedCampaign.matches.length > 0) {
      updatedCampaign.matches.forEach(match => {
        io.to(`user:${match.influencer}`).emit('campaign_update', {
          campaignId: updatedCampaign._id,
          title: updatedCampaign.title,
          status: updatedCampaign.status,
          message: 'Campaign has been updated'
        });
      });
    }

    res.json({
      success: true,
      message: 'Campaign updated successfully',
      campaign: updatedCampaign
    });
  } catch (error) {
    console.error('Update campaign error:', error);
    res.status(500).json({
      error: 'Failed to update campaign',
      code: 'UPDATE_CAMPAIGN_FAILED'
    });
  }
};

// @desc    Delete campaign
// @route   DELETE /api/campaigns/:id
// @access  Private (Sponsor - owner only)
const deleteCampaign = async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);

    if (!campaign) {
      return res.status(404).json({
        error: 'Campaign not found',
        code: 'CAMPAIGN_NOT_FOUND'
      });
    }

    // Check ownership
    if (campaign.sponsor.toString() !== req.user.id) {
      return res.status(403).json({
        error: 'Not authorized to delete this campaign',
        code: 'FORBIDDEN'
      });
    }

    // Can only delete draft campaigns
    if (campaign.status !== 'draft') {
      return res.status(400).json({
        error: 'Can only delete draft campaigns',
        code: 'INVALID_STATUS'
      });
    }

    await campaign.deleteOne();

    res.json({
      success: true,
      message: 'Campaign deleted successfully'
    });
  } catch (error) {
    console.error('Delete campaign error:', error);
    res.status(500).json({
      error: 'Failed to delete campaign',
      code: 'DELETE_CAMPAIGN_FAILED'
    });
  }
};

// @desc    Apply to campaign
// @route   POST /api/campaigns/:id/apply
// @access  Private (Influencer only)
const applyToCampaign = async (req, res) => {
  try {
    if (req.user.role !== 'influencer') {
      return res.status(403).json({
        error: 'Only influencers can apply to campaigns',
        code: 'FORBIDDEN'
      });
    }

    const campaign = await Campaign.findById(req.params.id);

    if (!campaign) {
      return res.status(404).json({
        error: 'Campaign not found',
        code: 'CAMPAIGN_NOT_FOUND'
      });
    }

    // Check if campaign is accepting applications
    if (!['published', 'active'].includes(campaign.status)) {
      return res.status(400).json({
        error: 'Campaign is not accepting applications',
        code: 'NOT_ACCEPTING_APPLICATIONS'
      });
    }

    // Check deadline
    if (campaign.applicationDeadline && new Date() > campaign.applicationDeadline) {
      return res.status(400).json({
        error: 'Application deadline has passed',
        code: 'DEADLINE_PASSED'
      });
    }

    // Check if already applied
    const existingApplication = campaign.applications.find(
      app => app.influencer.toString() === req.user.id
    );
    if (existingApplication) {
      return res.status(400).json({
        error: 'You have already applied to this campaign',
        code: 'ALREADY_APPLIED'
      });
    }

    // Check max applications
    if (campaign.settings?.maxApplications &&
        campaign.applications.length >= campaign.settings.maxApplications) {
      return res.status(400).json({
        error: 'Campaign has reached maximum applications',
        code: 'MAX_APPLICATIONS_REACHED'
      });
    }

    // Add application
    campaign.applications.push({
      influencer: req.user.id,
      coverLetter: req.body.coverLetter,
      proposedRate: req.body.proposedRate,
      proposedDeliverables: req.body.proposedDeliverables || [],
      status: 'pending'
    });

    campaign.analytics.applications = campaign.applications.length;
    await campaign.save();

    // Notify sponsor
    const io = getIO();
    if (io) {
      io.to(`user:${campaign.sponsor}`).emit('new_application', {
        campaignId: campaign._id,
        campaignTitle: campaign.title,
        influencerId: req.user.id,
        message: 'New application received'
      });
    }

    // Create conversation between sponsor and influencer
    const conversation = await Conversation.findOrCreateDirect(campaign.sponsor, req.user.id);

    // Send initial message
    await Message.create({
      conversation: conversation._id,
      sender: req.user.id,
      content: `Hi! I've applied to your campaign "${campaign.title}". ${req.body.coverLetter || 'Looking forward to working with you!'}`,
      type: 'campaign_invite',
      relatedCampaign: campaign._id
    });

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      application: campaign.applications[campaign.applications.length - 1]
    });
  } catch (error) {
    console.error('Apply to campaign error:', error);
    res.status(500).json({
      error: 'Failed to submit application',
      code: 'APPLY_FAILED'
    });
  }
};

// @desc    Update application status
// @route   PUT /api/campaigns/:id/applications/:applicationId
// @access  Private (Sponsor - owner only)
const updateApplication = async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);

    if (!campaign) {
      return res.status(404).json({
        error: 'Campaign not found',
        code: 'CAMPAIGN_NOT_FOUND'
      });
    }

    // Check ownership
    if (campaign.sponsor.toString() !== req.user.id) {
      return res.status(403).json({
        error: 'Not authorized',
        code: 'FORBIDDEN'
      });
    }

    const application = campaign.applications.id(req.params.applicationId);
    if (!application) {
      return res.status(404).json({
        error: 'Application not found',
        code: 'APPLICATION_NOT_FOUND'
      });
    }

    const { status, reviewNotes } = req.body;
    const validStatuses = ['pending', 'reviewing', 'shortlisted', 'accepted', 'rejected', 'withdrawn'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: 'Invalid status',
        code: 'INVALID_STATUS'
      });
    }

    application.status = status;
    application.reviewedAt = new Date();
    application.reviewNotes = reviewNotes;

    await campaign.save();

    // Notify influencer
    const io = getIO();
    if (io) {
      io.to(`user:${application.influencer}`).emit('application_update', {
        campaignId: campaign._id,
        campaignTitle: campaign.title,
        status,
        message: `Your application status has been updated to ${status}`
      });
    }

    // If accepted, create match
    if (status === 'accepted') {
      campaign.matches.push({
        influencer: application.influencer,
        matchedAt: new Date(),
        status: 'matched',
        contract: {
          compensation: application.proposedRate || campaign.budget.total,
          terms: 'Standard campaign agreement'
        }
      });
      campaign.analytics.matches = campaign.matches.length;
      await campaign.save();

      // Notify influencer of match
      if (io) {
        io.to(`user:${application.influencer}`).emit('match_notification', {
          campaignId: campaign._id,
          campaignTitle: campaign.title,
          message: 'Congratulations! You have been matched with this campaign'
        });
      }
    }

    res.json({
      success: true,
      message: 'Application updated successfully',
      application
    });
  } catch (error) {
    console.error('Update application error:', error);
    res.status(500).json({
      error: 'Failed to update application',
      code: 'UPDATE_APPLICATION_FAILED'
    });
  }
};

// @desc    Match influencer to campaign (direct match)
// @route   POST /api/campaigns/:id/match
// @access  Private (Sponsor - owner only)
const matchInfluencer = async (req, res) => {
  try {
    const { influencerId, compensation, terms } = req.body;

    const campaign = await Campaign.findById(req.params.id);

    if (!campaign) {
      return res.status(404).json({
        error: 'Campaign not found',
        code: 'CAMPAIGN_NOT_FOUND'
      });
    }

    // Check ownership
    if (campaign.sponsor.toString() !== req.user.id) {
      return res.status(403).json({
        error: 'Not authorized',
        code: 'FORBIDDEN'
      });
    }

    // Check if influencer exists
    const influencer = await User.findById(influencerId);
    if (!influencer || influencer.role !== 'influencer') {
      return res.status(404).json({
        error: 'Influencer not found',
        code: 'INFLUENCER_NOT_FOUND'
      });
    }

    // Check if already matched
    const existingMatch = campaign.matches.find(
      m => m.influencer.toString() === influencerId
    );
    if (existingMatch) {
      return res.status(400).json({
        error: 'Influencer already matched to this campaign',
        code: 'ALREADY_MATCHED'
      });
    }

    // Add match
    campaign.matches.push({
      influencer: influencerId,
      matchedAt: new Date(),
      status: 'matched',
      contract: {
        compensation: compensation || campaign.budget.total,
        terms: terms || 'Standard campaign agreement'
      }
    });

    campaign.analytics.matches = campaign.matches.length;
    await campaign.save();

    // Create conversation
    const conversation = await Conversation.findOrCreateDirect(campaign.sponsor, influencerId);

    // Send match notification message
    await Message.create({
      conversation: conversation._id,
      sender: req.user.id,
      content: `Congratulations! You've been matched with the campaign "${campaign.title}". Let's discuss the details.`,
      type: 'campaign_invite',
      relatedCampaign: campaign._id
    });

    // Notify influencer via socket
    const io = getIO();
    if (io) {
      io.to(`user:${influencerId}`).emit('match_notification', {
        campaignId: campaign._id,
        campaignTitle: campaign.title,
        sponsorId: req.user.id,
        message: 'You have been matched with a new campaign!'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Influencer matched successfully',
      match: campaign.matches[campaign.matches.length - 1]
    });
  } catch (error) {
    console.error('Match influencer error:', error);
    res.status(500).json({
      error: 'Failed to match influencer',
      code: 'MATCH_FAILED'
    });
  }
};

// @desc    Get sponsor's campaigns
// @route   GET /api/campaigns/my/campaigns
// @access  Private (Sponsor only)
const getMyCampaigns = async (req, res) => {
  try {
    if (req.user.role !== 'sponsor') {
      return res.status(403).json({
        error: 'Only sponsors can access this',
        code: 'FORBIDDEN'
      });
    }

    const { page = 1, limit = 10, status } = req.query;

    const filter = { sponsor: req.user.id };
    if (status) filter.status = status;

    const campaigns = await Campaign.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    const total = await Campaign.countDocuments(filter);

    res.json({
      success: true,
      campaigns,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get my campaigns error:', error);
    res.status(500).json({
      error: 'Failed to fetch campaigns',
      code: 'GET_MY_CAMPAIGNS_FAILED'
    });
  }
};

// @desc    Get influencer's matches
// @route   GET /api/campaigns/my/matches
// @access  Private (Influencer only)
const getMyMatches = async (req, res) => {
  try {
    if (req.user.role !== 'influencer') {
      return res.status(403).json({
        error: 'Only influencers can access this',
        code: 'FORBIDDEN'
      });
    }

    const { page = 1, limit = 10, status } = req.query;

    const campaigns = await Campaign.find({
      'matches.influencer': req.user.id,
      ...(status && { 'matches.status': status })
    })
      .populate('sponsor', 'firstName lastName username avatar companyName')
      .sort({ 'matches.matchedAt': -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    // Filter matches for this influencer
    const matches = campaigns.flatMap(campaign =>
      campaign.matches
        .filter(m => m.influencer.toString() === req.user.id)
        .map(m => ({
          ...m,
          campaign: {
            _id: campaign._id,
            title: campaign.title,
            status: campaign.status,
            startDate: campaign.startDate,
            endDate: campaign.endDate,
            sponsor: campaign.sponsor,
            budget: campaign.budget
          }
        }))
    );

    res.json({
      success: true,
      matches,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: matches.length,
        pages: Math.ceil(matches.length / limit)
      }
    });
  } catch (error) {
    console.error('Get my matches error:', error);
    res.status(500).json({
      error: 'Failed to fetch matches',
      code: 'GET_MATCHES_FAILED'
    });
  }
};

// @desc    Get campaign stats
// @route   GET /api/campaigns/stats
// @access  Private (Sponsor only)
const getCampaignStats = async (req, res) => {
  try {
    if (req.user.role !== 'sponsor') {
      return res.status(403).json({
        error: 'Only sponsors can access stats',
        code: 'FORBIDDEN'
      });
    }

    const stats = await Campaign.getStats(req.user.id);

    // Get recent campaigns
    const recentCampaigns = await Campaign.find({ sponsor: req.user.id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title status budget.total analytics createdAt')
      .lean();

    res.json({
      success: true,
      stats,
      recentCampaigns
    });
  } catch (error) {
    console.error('Get campaign stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch stats',
      code: 'GET_STATS_FAILED'
    });
  }
};

// @desc    Search campaigns for influencer
// @route   GET /api/campaigns/discover
// @access  Private (Influencer only)
const discoverCampaigns = async (req, res) => {
  try {
    if (req.user.role !== 'influencer') {
      return res.status(403).json({
        error: 'Only influencers can discover campaigns',
        code: 'FORBIDDEN'
      });
    }

    const { page = 1, limit = 12, niche, platform, minBudget, maxBudget } = req.query;

    const campaigns = await Campaign.findForInfluencer(req.user.id, {
      ...(niche && { 'requirements.niches': niche }),
      ...(platform && { 'requirements.platforms.platform': platform }),
      ...(minBudget && { 'budget.total': { $gte: Number(minBudget) } }),
      ...(maxBudget && { 'budget.total': { $lte: Number(maxBudget) } })
    })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();

    const total = await Campaign.countDocuments({
      status: { $in: ['published', 'active'] },
      'applications.influencer': { $ne: req.user.id },
      'matches.influencer': { $ne: req.user.id },
      ...(niche && { 'requirements.niches': niche }),
      ...(platform && { 'requirements.platforms.platform': platform }),
      ...(minBudget && { 'budget.total': { $gte: Number(minBudget) } }),
      ...(maxBudget && { 'budget.total': { $lte: Number(maxBudget) } })
    });

    res.json({
      success: true,
      campaigns,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Discover campaigns error:', error);
    res.status(500).json({
      error: 'Failed to discover campaigns',
      code: 'DISCOVER_FAILED'
    });
  }
};

module.exports = {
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
};