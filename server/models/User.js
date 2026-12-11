const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false
  },
  role: {
    type: String,
    enum: ['sponsor', 'influencer'],
    required: [true, 'Role is required']
  },
  // Basic profile info
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  username: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    lowercase: true,
    minlength: [3, 'Username must be at least 3 characters'],
    maxlength: [30, 'Username cannot exceed 30 characters'],
    match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores']
  },
  bio: {
    type: String,
    maxlength: [500, 'Bio cannot exceed 500 characters'],
    default: ''
  },
  avatar: {
    type: String,
    default: ''
  },
  // Location
  location: {
    country: String,
    city: String,
    timezone: String
  },
  // Contact & Social
  website: String,
  socialLinks: {
    instagram: String,
    twitter: String,
    youtube: String,
    tiktok: String,
    linkedin: String
  },
  // Sponsor-specific fields
  companyName: {
    type: String,
    trim: true
  },
  companySize: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '500+']
  },
  industry: {
    type: String,
    enum: [
      'Technology', 'Fashion', 'Beauty', 'Health & Wellness', 'Food & Beverage',
      'Travel', 'Entertainment', 'Gaming', 'Education', 'Finance', 'Other'
    ]
  },
  budgetRange: {
    min: Number,
    max: Number,
    currency: { type: String, default: 'USD' }
  },
  // Influencer-specific fields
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
    handle: String,
    followers: Number,
    engagementRate: Number,
    verified: { type: Boolean, default: false }
  }],
  audienceDemographics: {
    ageGroups: {
      '13-17': Number,
      '18-24': Number,
      '25-34': Number,
      '35-44': Number,
      '45-54': Number,
      '55+': Number
    },
    genderSplit: {
      male: Number,
      female: Number,
      other: Number
    },
    topCountries: [String]
  },
  // Metrics & Verification
  metrics: {
    totalCampaigns: { type: Number, default: 0 },
    completedCampaigns: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    totalEarnings: { type: Number, default: 0 },
    responseRate: { type: Number, default: 100 },
    averageResponseTime: { type: Number, default: 0 } // in hours
  },
  verification: {
    isVerified: { type: Boolean, default: false },
    verifiedAt: Date,
    verificationLevel: {
      type: String,
      enum: ['none', 'basic', 'premium', 'enterprise'],
      default: 'none'
    },
    documents: [{
      type: String,
      url: String,
      verifiedAt: Date
    }]
  },
  // Preferences
  preferences: {
    emailNotifications: { type: Boolean, default: true },
    pushNotifications: { type: Boolean, default: true },
    campaignAlerts: { type: Boolean, default: true },
    matchingAlerts: { type: Boolean, default: true },
    messageAlerts: { type: Boolean, default: true },
    preferredCategories: [String],
    minimumBudget: { type: Number, default: 0 },
    autoAcceptMatches: { type: Boolean, default: false }
  },
  // Account status
  isActive: { type: Boolean, default: true },
  lastActiveAt: { type: Date, default: Date.now },
  emailVerified: { type: Boolean, default: false },
  emailVerificationToken: String,
  passwordResetToken: String,
  passwordResetExpires: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for profile completion percentage
userSchema.virtual('profileCompletion').get(function() {
  const fields = [
    'firstName', 'lastName', 'bio', 'avatar', 'location',
    'socialLinks.instagram', 'socialLinks.twitter', 'socialLinks.youtube'
  ];
  let completed = 0;
  fields.forEach(field => {
    const value = field.split('.').reduce((obj, key) => obj?.[key], this);
    if (value) completed++;
  });
  return Math.round((completed / fields.length) * 100);
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ username: 1 });
userSchema.index({ role: 1 });
userSchema.index({ 'metrics.averageRating': -1 });
userSchema.index({ niches: 1 });
userSchema.index({ 'platforms.platform': 1 });
userSchema.index({ createdAt: -1 });

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Pre-save middleware to update lastActiveAt
userSchema.pre('save', function(next) {
  if (this.isModified('lastActiveAt') === false) {
    this.lastActiveAt = new Date();
  }
  next();
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to generate JWT token
userSchema.methods.generateAuthToken = function() {
  const jwt = require('jsonwebtoken');
  return jwt.sign(
    { id: this._id, role: this.role, email: this.email },
    process.env.JWT_SECRET || 'fallback-secret',
    { expiresIn: process.env.JWT_EXPIRE || '30d' }
  );
};

// Method to get public profile
userSchema.methods.getPublicProfile = function() {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.emailVerificationToken;
  delete userObject.passwordResetToken;
  delete userObject.passwordResetExpires;
  delete userObject.__v;
  return userObject;
};

// Static method to find by email
userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase() });
};

// Static method to search users
userSchema.statics.search = function(query, filters = {}) {
  const searchQuery = { ...filters, isActive: true };

  if (query) {
    searchQuery.$or = [
      { firstName: { $regex: query, $options: 'i' } },
      { lastName: { $regex: query, $options: 'i' } },
      { username: { $regex: query, $options: 'i' } },
      { bio: { $regex: query, $options: 'i' } },
      { companyName: { $regex: query, $options: 'i' } },
      { niches: { $in: [new RegExp(query, 'i')] } }
    ];
  }

  return this.find(searchQuery).select('-password -emailVerificationToken -passwordResetToken -passwordResetExpires');
};

module.exports = mongoose.model('User', userSchema);