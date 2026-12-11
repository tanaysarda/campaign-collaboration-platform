const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema({
  // Basic Info
  title: {
    type: String,
    required: [true, 'Campaign title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Campaign description is required'],
    maxlength: [5000, 'Description cannot exceed 5000 characters']
  },
  shortDescription: {
    type: String,
    maxlength: [300, 'Short description cannot exceed 300 characters']
  },
  // Sponsor
  sponsor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Status & Timeline
  status: {
    type: String,
    enum: ['draft', 'published', 'active', 'paused', 'completed', 'cancelled'],
    default: 'draft'
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  applicationDeadline: Date,
  // Budget & Compensation
  budget: {
    total: {
      type: Number,
      required: [true, 'Total budget is required'],
      min: [0, 'Budget cannot be negative']
    },
    currency: {
      type: String,
      default: 'USD',
      enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']
    },
    paymentTerms: {
      type: String,
      enum: ['upfront', 'milestone', 'completion', 'net15', 'net30', 'net60'],
      default: 'completion'
    },
    breakdown: [{
      item: String,
      amount: Number,
      description: String
    }]
  },
  // Requirements
  requirements: {
    niches: [{
      type: String,
      enum: [
        'Technology', 'Fashion', 'Beauty', 'Health & Wellness', 'Food & Beverage',
        'Travel', 'Entertainment', 'Gaming', 'Education', 'Finance', 'Lifestyle',
        'Parenting', 'Sports', 'Home & Decor', 'Automotive', 'Other'
      ]
    }],
    platforms: [{
      platform: {
        type: String,
        enum: ['Instagram', 'YouTube', 'TikTok', 'Twitter', 'LinkedIn', 'Blog', 'Podcast']
      },
      minFollowers: Number,
      maxFollowers: Number,
      minEngagementRate: Number,
      contentTypes: [{
        type: String,
        enum: ['post', 'story', 'reel', 'video', 'short', 'blog', 'podcast', 'live']
      }],
      deliverables: Number
    }],
    locations: [String],
    languages: [String],
    ageRange: {
      min: { type: Number, default: 18 },
      max: { type: Number, default: 65 }
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'any', 'non-binary'],
      default: 'any'
    },
    exclusivity: {
      type: Boolean,
      default: false
    },
    usageRights: {
      type: String,
      enum: ['campaign_only', 'brand_channels', 'full_rights', 'custom'],
      default: 'campaign_only'
    }
  },
  // Deliverables
  deliverables: [{
    title: String,
    description: String,
    type: {
      type: String,
      enum: ['post', 'story', 'reel', 'video', 'short', 'blog', 'podcast', 'live', 'other']
    },
    platform: String,
    dueDate: Date,
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'submitted', 'under_review', 'approved', 'rejected', 'revision_requested'],
      default: 'pending'
    },
    submissions: [{
      influencer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      content: String,
      mediaUrls: [String],
      metrics: {
        views: Number,
        likes: Number,
        comments: Number,
        shares: Number,
        saves: Number,
        reach: Number,
        engagementRate: Number
      },
      submittedAt: Date,
      reviewedAt: Date,
      feedback: String,
      status: {
        type: String,
        enum: ['submitted', 'approved', 'rejected', 'revision_requested'],
        default: 'submitted'
      }
    }]
  }],
  // Applications & Matches
  applications: [{
    influencer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    coverLetter: String,
    proposedRate: Number,
    proposedDeliverables: [{
      type: String,
      description: String,
      dueDate: Date
    }],
    status: {
      type: String,
      enum: ['pending', 'reviewing', 'shortlisted', 'accepted', 'rejected', 'withdrawn'],
      default: 'pending'
    },
    appliedAt: { type: Date, default: Date.now },
    reviewedAt: Date,
    reviewNotes: String
  }],
  matches: [{
    influencer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    matchedAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['matched', 'contracted', 'active', 'completed', 'cancelled'],
      default: 'matched'
    },
    contract: {
      signedAt: Date,
      terms: String,
      compensation: Number,
      paymentSchedule: [{
        amount: Number,
        dueDate: Date,
        status: { type: String, enum: ['pending', 'paid', 'overdue'], default: 'pending' }
      }]
    },
    performance: {
      totalDeliverables: { type: Number, default: 0 },
      completedDeliverables: { type: Number, default: 0 },
      totalViews: { type: Number, default: 0 },
      totalEngagement: { type: Number, default: 0 },
      averageEngagementRate: { type: Number, default: 0 },
      rating: { type: Number, min: 0, max: 5 },
      review: String
    }
  }],
  // Analytics & Metrics
  analytics: {
    views: { type: Number, default: 0 },
    applications: { type: Number, default: 0 },
    matches: { type: Number, default: 0 },
    completionRate: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
    totalSpend: { type: Number, default: 0 }
  },
  // Media & Assets
  assets: {
    images: [String],
    videos: [String],
    documents: [String],
    brandGuidelines: String
  },
  // Tags & Categories
  tags: [String],
  category: {
    type: String,
    enum: [
      'Product Launch', 'Brand Awareness', 'App Promotion', 'Event Promotion',
      'Sale/Promotion', 'Content Creation', 'UGC Campaign', 'Affiliate Program',
      'Ambassador Program', 'Giveaway', 'Review', 'Tutorial', 'Other'
    ]
  },
  // Settings
  settings: {
    autoMatch: { type: Boolean, default: false },
    requireApproval: { type: Boolean, default: true },
    allowNegotiation: { type: Boolean, default: true },
    maxApplications: { type: Number, default: 50 },
    visibility: {
      type: String,
      enum: ['public', 'private', 'invite_only'],
      default: 'public'
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for days remaining
campaignSchema.virtual('daysRemaining').get(function() {
  if (!this.endDate) return null;
  const diff = this.endDate - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
});

// Virtual for isActive
campaignSchema.virtual('isActive').get(function() {
  return ['published', 'active'].includes(this.status) &&
         new Date() >= this.startDate &&
         new Date() <= this.endDate;
});

// Virtual for progress percentage
campaignSchema.virtual('progress').get(function() {
  if (this.deliverables.length === 0) return 0;
  const totalSubDeliverables = this.deliverables.reduce((sum, d) => sum + (d.submissions?.length || 0), 0);
  const approvedDeliverables = this.deliverables.reduce((sum, d) => {
    return sum + (d.submissions?.filter(s => s.status === 'approved').length || 0);
  }, 0);
  return totalSubDeliverables > 0 ? Math.round((approvedDeliverables / totalSubDeliverables) * 100) : 0;
});

// Indexes
campaignSchema.index({ sponsor: 1, status: 1 });
campaignSchema.index({ status: 1, startDate: 1, endDate: 1 });
campaignSchema.index({ 'requirements.niches': 1 });
campaignSchema.index({ 'requirements.platforms.platform': 1 });
campaignSchema.index({ category: 1 });
campaignSchema.index({ tags: 1 });
campaignSchema.index({ createdAt: -1 });
campaignSchema.index({ 'analytics.views': -1 });
campaignSchema.index({
  title: 'text',
  description: 'text',
  tags: 'text'
});

// Pre-save middleware
campaignSchema.pre('save', function(next) {
  // Update analytics
  this.analytics.applications = this.applications.length;
  this.analytics.matches = this.matches.length;

  // Auto-generate short description if not provided
  if (!this.shortDescription && this.description) {
    this.shortDescription = this.description.substring(0, 300).trim() + '...';
  }

  next();
});

// Static method to find active campaigns
campaignSchema.statics.findActive = function(filters = {}) {
  return this.find({
    status: { $in: ['published', 'active'] },
    startDate: { $lte: new Date() },
    endDate: { $gte: new Date() },
    ...filters
  }).populate('sponsor', 'firstName lastName username avatar companyName verification');
};

// Static method to find campaigns for influencer
campaignSchema.statics.findForInfluencer = function(influencerId, filters = {}) {
  return this.find({
    status: { $in: ['published', 'active'] },
    'applications.influencer': { $ne: influencerId },
    'matches.influencer': { $ne: influencerId },
    ...filters
  }).populate('sponsor', 'firstName lastName username avatar companyName verification');
};

// Static method to get campaign stats
campaignSchema.statics.getStats = function(sponsorId) {
  return this.aggregate([
    { $match: { sponsor: mongoose.Types.ObjectId(sponsorId) } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalBudget: { $sum: '$budget.total' },
        totalViews: { $sum: '$analytics.views' },
        totalApplications: { $sum: '$analytics.applications' },
        totalMatches: { $sum: '$analytics.matches' }
      }
    }
  ]);
};

module.exports = mongoose.model('Campaign', campaignSchema);