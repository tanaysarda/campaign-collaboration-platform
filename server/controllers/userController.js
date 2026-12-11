const User = require('../models/User');
const Campaign = require('../models/Campaign');

// @desc    Get user profile by ID
// @route   GET /api/users/profile/:id
// @access  Public
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    if (!user.isActive) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    // Get additional stats based on role
    let stats = {};
    if (user.role === 'sponsor') {
      const campaignStats = await Campaign.aggregate([
        { $match: { sponsor: user._id } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalBudget: { $sum: '$budget.total' }
          }
        }
      ]);
      stats.campaigns = campaignStats;
    } else if (user.role === 'influencer') {
      const matchStats = await Campaign.aggregate([
        { $match: { 'matches.influencer': user._id } },
        { $unwind: '$matches' },
        { $match: { 'matches.influencer': user._id } },
        {
          $group: {
            _id: '$matches.status',
            count: { $sum: 1 },
            totalEarnings: { $sum: '$matches.contract.compensation' }
          }
        }
      ]);
      stats.matches = matchStats;
    }

    res.json({
      success: true,
      user: user.getPublicProfile(),
      stats
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      error: 'Failed to fetch profile',
      code: 'GET_PROFILE_FAILED'
    });
  }
};

// @desc    Search users
// @route   GET /api/users/search
// @access  Private
const searchUsers = async (req, res) => {
  try {
    const {
      q = '',
      role,
      niche,
      platform,
      minFollowers,
      maxFollowers,
      minRating,
      location,
      verified,
      page = 1,
      limit = 20,
      sort = '-metrics.averageRating'
    } = req.query;

    const filters = { isActive: true };

    if (role) filters.role = role;
    if (niche) filters.niches = niche;
    if (verified === 'true') filters['verification.isVerified'] = true;

    let users = await User.search(q, filters);

    // Apply additional filters
    if (platform) {
      users = users.filter(u =>
        u.platforms?.some(p => p.platform === platform)
      );
    }
    if (minFollowers) {
      users = users.filter(u =>
        u.platforms?.some(p => p.followers >= Number(minFollowers))
      );
    }
    if (maxFollowers) {
      users = users.filter(u =>
        u.platforms?.some(p => p.followers <= Number(maxFollowers))
      );
    }
    if (minRating) {
      users = users.filter(u =>
        u.metrics?.averageRating >= Number(minRating)
      );
    }
    if (location) {
      users = users.filter(u =>
        u.location?.country?.toLowerCase().includes(location.toLowerCase()) ||
        u.location?.city?.toLowerCase().includes(location.toLowerCase())
      );
    }

    // Sort
    if (sort.startsWith('-')) {
      const field = sort.slice(1);
      users.sort((a, b) => (b.metrics?.[field] || 0) - (a.metrics?.[field] || 0));
    } else {
      users.sort((a, b) => (a.metrics?.[sort] || 0) - (b.metrics?.[sort] || 0));
    }

    // Paginate
    const start = (page - 1) * limit;
    const paginatedUsers = users.slice(start, start + Number(limit));

    res.json({
      success: true,
      users: paginatedUsers.map(u => u.getPublicProfile()),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: users.length,
        pages: Math.ceil(users.length / limit)
      }
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({
      error: 'Failed to search users',
      code: 'SEARCH_USERS_FAILED'
    });
  }
};

// @desc    Get suggested matches for sponsor
// @route   GET /api/users/matches/suggested
// @access  Private (Sponsor only)
const getSuggestedMatches = async (req, res) => {
  try {
    if (req.user.role !== 'sponsor') {
      return res.status(403).json({
        error: 'Only sponsors can get suggested matches',
        code: 'FORBIDDEN'
      });
    }

    const { campaignId, limit = 10 } = req.query;

    let campaign = null;
    if (campaignId) {
      campaign = await Campaign.findById(campaignId);
      if (!campaign) {
        return res.status(404).json({
          error: 'Campaign not found',
          code: 'CAMPAIGN_NOT_FOUND'
        });
      }
      if (campaign.sponsor.toString() !== req.user.id) {
        return res.status(403).json({
          error: 'Not authorized',
          code: 'FORBIDDEN'
        });
      }
    }

    // Build query for matching influencers
    const query = {
      role: 'influencer',
      isActive: true,
      'verification.isVerified': true
    };

    if (campaign) {
      // Match by niches
      if (campaign.requirements?.niches?.length) {
        query.niches = { $in: campaign.requirements.niches };
      }

      // Match by platforms
      if (campaign.requirements?.platforms?.length) {
        const platformNames = campaign.requirements.platforms.map(p => p.platform);
        query['platforms.platform'] = { $in: platformNames };
      }

      // Match by follower count
      if (campaign.requirements?.platforms?.length) {
        const minFollowers = Math.min(
          ...campaign.requirements.platforms
            .filter(p => p.minFollowers)
            .map(p => p.minFollowers)
        );
        if (minFollowers) {
          query['platforms.followers'] = { $gte: minFollowers };
        }
      }
    }

    const influencers = await User.find(query)
      .select('-password -emailVerificationToken -passwordResetToken -passwordResetExpires')
      .limit(Number(limit))
      .sort({ 'metrics.averageRating': -1, 'metrics.totalCampaigns': -1 })
      .lean();

    // Calculate match scores
    const scoredInfluencers = influencers.map(influencer => {
      let score = 0;
      let reasons = [];

      if (campaign) {
        // Niche match
        const nicheOverlap = influencer.niches?.filter(n =>
          campaign.requirements.niches?.includes(n)
        ).length || 0;
        score += nicheOverlap * 20;
        if (nicheOverlap > 0) reasons.push(`${nicheOverlap} matching niche(s)`);

        // Platform match
        const platformMatches = influencer.platforms?.filter(p =>
          campaign.requirements.platforms?.some(cp => cp.platform === p.platform)
        ).length || 0;
        score += platformMatches * 15;
        if (platformMatches > 0) reasons.push(`${platformMatches} matching platform(s)`);

        // Follower count match
        campaign.requirements.platforms?.forEach(cp => {
          const ip = influencer.platforms?.find(p => p.platform === cp.platform);
          if (ip && cp.minFollowers && ip.followers >= cp.minFollowers) {
            score += 10;
            reasons.push(`Meets follower requirements for ${cp.platform}`);
          }
        });
      }

      // Base score from metrics
      score += (influencer.metrics?.averageRating || 0) * 5;
      score += Math.min(influencer.metrics?.totalCampaigns || 0, 20) * 2;
      score += (influencer.metrics?.responseRate || 0) / 10;

      return {
        ...influencer,
        matchScore: Math.round(score),
        matchReasons: reasons
      };
    });

    // Sort by match score
    scoredInfluencers.sort((a, b) => b.matchScore - a.matchScore);

    res.json({
      success: true,
      influencers: scoredInfluencers
    });
  } catch (error) {
    console.error('Get suggested matches error:', error);
    res.status(500).json({
      error: 'Failed to get suggested matches',
      code: 'SUGGESTED_MATCHES_FAILED'
    });
  }
};

// @desc    Get user's matches
// @route   GET /api/users/matches
// @access  Private
const getUserMatches = async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;

    let matches = [];

    if (req.user.role === 'sponsor') {
      // Get campaigns with matches
      const campaigns = await Campaign.find({
        sponsor: req.user.id,
        ...(status && { 'matches.status': status })
      })
        .populate('matches.influencer', 'firstName lastName username avatar niches platforms metrics verification')
        .lean();

      matches = campaigns.flatMap(campaign =>
        campaign.matches
          .filter(m => !status || m.status === status)
          .map(m => ({
            ...m,
            campaign: {
              _id: campaign._id,
              title: campaign.title,
              status: campaign.status,
              startDate: campaign.startDate,
              endDate: campaign.endDate,
              budget: campaign.budget
            }
          }))
      );
    } else {
      // Influencer matches
      const campaigns = await Campaign.find({
        'matches.influencer': req.user.id,
        ...(status && { 'matches.status': status })
      })
        .populate('sponsor', 'firstName lastName username avatar companyName')
        .lean();

      matches = campaigns.flatMap(campaign =>
        campaign.matches
          .filter(m => m.influencer.toString() === req.user.id && (!status || m.status === status))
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
    }

    // Sort by matched date
    matches.sort((a, b) => new Date(b.matchedAt) - new Date(a.matchedAt));

    // Paginate
    const start = (page - 1) * limit;
    const paginatedMatches = matches.slice(start, start + Number(limit));

    res.json({
      success: true,
      matches: paginatedMatches,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: matches.length,
        pages: Math.ceil(matches.length / limit)
      }
    });
  } catch (error) {
    console.error('Get user matches error:', error);
    res.status(500).json({
      error: 'Failed to fetch matches',
      code: 'GET_MATCHES_FAILED'
    });
  }
};

// @desc    Get top influencers
// @route   GET /api/users/top-influencers
// @access  Public
const getTopInfluencers = async (req, res) => {
  try {
    const { limit = 10, niche } = req.query;

    const query = {
      role: 'influencer',
      isActive: true,
      'verification.isVerified': true
    };

    if (niche) query.niches = niche;

    const influencers = await User.find(query)
      .select('-password -emailVerificationToken -passwordResetToken -passwordResetExpires')
      .sort({ 'metrics.averageRating': -1, 'metrics.totalCampaigns': -1 })
      .limit(Number(limit))
      .lean();

    res.json({
      success: true,
      influencers: influencers.map(u => u.getPublicProfile())
    });
  } catch (error) {
    console.error('Get top influencers error:', error);
    res.status(500).json({
      error: 'Failed to fetch top influencers',
      code: 'TOP_INFLUENCERS_FAILED'
    });
  }
};

// @desc    Get top sponsors
// @route   GET /api/users/top-sponsors
// @access  Public
const getTopSponsors = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const sponsors = await User.find({
      role: 'sponsor',
      isActive: true,
      'verification.isVerified': true
    })
      .select('-password -emailVerificationToken -passwordResetToken -passwordResetExpires')
      .sort({ 'metrics.totalCampaigns': -1, 'metrics.averageRating': -1 })
      .limit(Number(limit))
      .lean();

    res.json({
      success: true,
      sponsors: sponsors.map(u => u.getPublicProfile())
    });
  } catch (error) {
    console.error('Get top sponsors error:', error);
    res.status(500).json({
      error: 'Failed to fetch top sponsors',
      code: 'TOP_SPONSORS_FAILED'
    });
  }
};

// @desc    Follow/Unfollow user
// @route   POST /api/users/:id/follow
// @access  Private
const toggleFollow = async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    if (targetUser._id.toString() === req.user.id) {
      return res.status(400).json({
        error: 'Cannot follow yourself',
        code: 'SELF_FOLLOW'
      });
    }

    // For now, just return success (would need a Follow model for real implementation)
    res.json({
      success: true,
      message: 'Follow toggled successfully',
      following: true // Would be dynamic
    });
  } catch (error) {
    console.error('Toggle follow error:', error);
    res.status(500).json({
      error: 'Failed to toggle follow',
      code: 'TOGGLE_FOLLOW_FAILED'
    });
  }
};

// @desc    Report user
// @route   POST /api/users/:id/report
// @access  Private
const reportUser = async (req, res) => {
  try {
    const { reason, description } = req.body;

    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    if (targetUser._id.toString() === req.user.id) {
      return res.status(400).json({
        error: 'Cannot report yourself',
        code: 'SELF_REPORT'
      });
    }

    // TODO: Create report in database
    // For now, just log and return success
    console.log(`User ${req.user.id} reported user ${targetUser._id}: ${reason} - ${description}`);

    res.json({
      success: true,
      message: 'Report submitted successfully. Our team will review it.'
    });
  } catch (error) {
    console.error('Report user error:', error);
    res.status(500).json({
      error: 'Failed to submit report',
      code: 'REPORT_FAILED'
    });
  }
};

// @desc    Block user
// @route   POST /api/users/:id/block
// @access  Private
const blockUser = async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    if (targetUser._id.toString() === req.user.id) {
      return res.status(400).json({
        error: 'Cannot block yourself',
        code: 'SELF_BLOCK'
      });
    }

    // TODO: Add to user's blocked list
    // For now, just return success
    res.json({
      success: true,
      message: 'User blocked successfully'
    });
  } catch (error) {
    console.error('Block user error:', error);
    res.status(500).json({
      error: 'Failed to block user',
      code: 'BLOCK_FAILED'
    });
  }
};

// @desc    Upload avatar
// @route   POST /api/users/avatar
// @access  Private
const uploadAvatar = async (req, res) => {
  try {
    // This would integrate with multer/cloudinary
    // For now, return placeholder
    res.json({
      success: true,
      message: 'Avatar upload endpoint ready',
      avatarUrl: 'https://via.placeholder.com/150'
    });
  } catch (error) {
    console.error('Upload avatar error:', error);
    res.status(500).json({
      error: 'Failed to upload avatar',
      code: 'UPLOAD_AVATAR_FAILED'
    });
  }
};

module.exports = {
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
};