const { body, param, query, validationResult } = require('express-validator');

// Handle validation results
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
        value: err.value
      }))
    });
  }

  next();
};

// Auth validation rules
const registerValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  body('role')
    .isIn(['sponsor', 'influencer'])
    .withMessage('Role must be either sponsor or influencer'),
  body('firstName')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('First name is required and cannot exceed 50 characters'),
  body('lastName')
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Last name is required and cannot exceed 50 characters'),
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 30 })
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username must be 3-30 characters and contain only letters, numbers, and underscores'),
  handleValidationErrors
];

const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors
];

const forgotPasswordValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  handleValidationErrors
];

const resetPasswordValidation = [
  body('token')
    .notEmpty()
    .withMessage('Reset token is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  handleValidationErrors
];

// User profile validation
const updateProfileValidation = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('First name cannot exceed 50 characters'),
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Last name cannot exceed 50 characters'),
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 30 })
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username must be 3-30 characters and contain only letters, numbers, and underscores'),
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Bio cannot exceed 500 characters'),
  body('website')
    .optional()
    .isURL()
    .withMessage('Please enter a valid URL'),
  body('location.country')
    .optional()
    .trim()
    .isLength({ max: 100 }),
  body('location.city')
    .optional()
    .trim()
    .isLength({ max: 100 }),
  body('location.timezone')
    .optional()
    .trim(),
  handleValidationErrors
];

const updateSponsorProfileValidation = [
  body('companyName')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Company name cannot exceed 100 characters'),
  body('companySize')
    .optional()
    .isIn(['1-10', '11-50', '51-200', '201-500', '500+'])
    .withMessage('Invalid company size'),
  body('industry')
    .optional()
    .isIn([
      'Technology', 'Fashion', 'Beauty', 'Health & Wellness', 'Food & Beverage',
      'Travel', 'Entertainment', 'Gaming', 'Education', 'Finance', 'Other'
    ])
    .withMessage('Invalid industry'),
  body('budgetRange.min')
    .optional()
    .isNumeric()
    .withMessage('Minimum budget must be a number'),
  body('budgetRange.max')
    .optional()
    .isNumeric()
    .withMessage('Maximum budget must be a number'),
  handleValidationErrors
];

const updateInfluencerProfileValidation = [
  body('niches')
    .optional()
    .isArray()
    .withMessage('Niches must be an array'),
  body('niches.*')
    .optional()
    .isIn([
      'Technology', 'Fashion', 'Beauty', 'Health & Wellness', 'Food & Beverage',
      'Travel', 'Entertainment', 'Gaming', 'Education', 'Finance', 'Lifestyle',
      'Parenting', 'Sports', 'Home & Decor', 'Automotive', 'Other'
    ])
    .withMessage('Invalid niche'),
  body('platforms')
    .optional()
    .isArray()
    .withMessage('Platforms must be an array'),
  body('platforms.*.platform')
    .optional()
    .isIn(['Instagram', 'YouTube', 'TikTok', 'Twitter', 'LinkedIn', 'Blog', 'Podcast'])
    .withMessage('Invalid platform'),
  body('platforms.*.handle')
    .optional()
    .trim()
    .isLength({ max: 100 }),
  body('platforms.*.followers')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Followers must be a positive number'),
  body('platforms.*.engagementRate')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Engagement rate must be between 0 and 100'),
  handleValidationErrors
];

// Campaign validation
const createCampaignValidation = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 100 })
    .withMessage('Title must be between 5 and 100 characters'),
  body('description')
    .trim()
    .isLength({ min: 50, max: 5000 })
    .withMessage('Description must be between 50 and 5000 characters'),
  body('shortDescription')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Short description cannot exceed 300 characters'),
  body('startDate')
    .isISO8601()
    .withMessage('Valid start date is required')
    .custom((value) => {
      if (new Date(value) < new Date()) {
        throw new Error('Start date cannot be in the past');
      }
      return true;
    }),
  body('endDate')
    .isISO8601()
    .withMessage('Valid end date is required')
    .custom((value, { req }) => {
      if (new Date(value) <= new Date(req.body.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    }),
  body('applicationDeadline')
    .optional()
    .isISO8601()
    .withMessage('Valid application deadline required')
    .custom((value, { req }) => {
      if (value && new Date(value) > new Date(req.body.startDate)) {
        throw new Error('Application deadline must be before start date');
      }
      return true;
    }),
  body('budget.total')
    .isNumeric()
    .withMessage('Total budget is required')
    .custom((value) => {
      if (value <= 0) throw new Error('Budget must be positive');
      return true;
    }),
  body('budget.currency')
    .optional()
    .isIn(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'])
    .withMessage('Invalid currency'),
  body('budget.paymentTerms')
    .optional()
    .isIn(['upfront', 'milestone', 'completion', 'net15', 'net30', 'net60'])
    .withMessage('Invalid payment terms'),
  body('requirements.niches')
    .optional()
    .isArray()
    .withMessage('Niches must be an array'),
  body('requirements.platforms')
    .optional()
    .isArray()
    .withMessage('Platforms must be an array'),
  body('requirements.platforms.*.platform')
    .optional()
    .isIn(['Instagram', 'YouTube', 'TikTok', 'Twitter', 'LinkedIn', 'Blog', 'Podcast'])
    .withMessage('Invalid platform'),
  body('requirements.platforms.*.minFollowers')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Minimum followers must be a positive number'),
  body('requirements.platforms.*.contentTypes')
    .optional()
    .isArray()
    .withMessage('Content types must be an array'),
  body('category')
    .optional()
    .isIn([
      'Product Launch', 'Brand Awareness', 'App Promotion', 'Event Promotion',
      'Sale/Promotion', 'Content Creation', 'UGC Campaign', 'Affiliate Program',
      'Ambassador Program', 'Giveaway', 'Review', 'Tutorial', 'Other'
    ])
    .withMessage('Invalid category'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('settings.autoMatch')
    .optional()
    .isBoolean()
    .withMessage('autoMatch must be a boolean'),
  body('settings.requireApproval')
    .optional()
    .isBoolean()
    .withMessage('requireApproval must be a boolean'),
  body('settings.allowNegotiation')
    .optional()
    .isBoolean()
    .withMessage('allowNegotiation must be a boolean'),
  body('settings.visibility')
    .optional()
    .isIn(['public', 'private', 'invite_only'])
    .withMessage('Invalid visibility setting'),
  handleValidationErrors
];

const updateCampaignValidation = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 100 })
    .withMessage('Title must be between 5 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 50, max: 5000 })
    .withMessage('Description must be between 50 and 5000 characters'),
  body('status')
    .optional()
    .isIn(['draft', 'published', 'active', 'paused', 'completed', 'cancelled'])
    .withMessage('Invalid status'),
  handleValidationErrors
];

// Message validation
const sendMessageValidation = [
  body('conversationId')
    .isMongoId()
    .withMessage('Valid conversation ID required'),
  body('content')
    .trim()
    .isLength({ min: 1, max: 5000 })
    .withMessage('Message content is required and cannot exceed 5000 characters'),
  body('type')
    .optional()
    .isIn(['text', 'image', 'file', 'campaign_invite', 'deliverable_submission', 'payment_update'])
    .withMessage('Invalid message type'),
  body('attachments')
    .optional()
    .isArray()
    .withMessage('Attachments must be an array'),
  body('replyTo')
    .optional()
    .isMongoId()
    .withMessage('Invalid reply-to message ID'),
  handleValidationErrors
];

const createConversationValidation = [
  body('participantId')
    .isMongoId()
    .withMessage('Valid participant ID required'),
  body('type')
    .optional()
    .isIn(['direct', 'group', 'campaign'])
    .withMessage('Invalid conversation type'),
  body('campaignId')
    .optional()
    .isMongoId()
    .withMessage('Valid campaign ID required'),
  handleValidationErrors
];

// Search/filter validation
const searchValidation = [
  query('q')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query too long'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('sort')
    .optional()
    .isIn(['createdAt', '-createdAt', 'title', '-title', 'budget', '-budget'])
    .withMessage('Invalid sort field'),
  handleValidationErrors
];

const campaignFilterValidation = [
  query('status')
    .optional()
    .isIn(['draft', 'published', 'active', 'paused', 'completed', 'cancelled'])
    .withMessage('Invalid status'),
  query('category')
    .optional()
    .isIn([
      'Product Launch', 'Brand Awareness', 'App Promotion', 'Event Promotion',
      'Sale/Promotion', 'Content Creation', 'UGC Campaign', 'Affiliate Program',
      'Ambassador Program', 'Giveaway', 'Review', 'Tutorial', 'Other'
    ])
    .withMessage('Invalid category'),
  query('niche')
    .optional()
    .trim(),
  query('platform')
    .optional()
    .isIn(['Instagram', 'YouTube', 'TikTok', 'Twitter', 'LinkedIn', 'Blog', 'Podcast'])
    .withMessage('Invalid platform'),
  query('minBudget')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum budget must be a positive number'),
  query('maxBudget')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Maximum budget must be a positive number'),
  query('startDateFrom')
    .optional()
    .isISO8601()
    .withMessage('Invalid start date'),
  query('startDateTo')
    .optional()
    .isISO8601()
    .withMessage('Invalid end date'),
  handleValidationErrors
];

// Param validation
const mongoIdValidation = (paramName = 'id') => [
  param(paramName)
    .isMongoId()
    .withMessage(`Invalid ${paramName}`),
  handleValidationErrors
];

const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  registerValidation,
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  updateProfileValidation,
  updateSponsorProfileValidation,
  updateInfluencerProfileValidation,
  createCampaignValidation,
  updateCampaignValidation,
  sendMessageValidation,
  createConversationValidation,
  searchValidation,
  campaignFilterValidation,
  mongoIdValidation,
  paginationValidation
};