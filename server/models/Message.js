const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  conversation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
    index: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: [true, 'Message content is required'],
    maxlength: [5000, 'Message cannot exceed 5000 characters']
  },
  type: {
    type: String,
    enum: ['text', 'image', 'file', 'system', 'campaign_invite', 'deliverable_submission', 'payment_update'],
    default: 'text'
  },
  // For file/image messages
  attachments: [{
    url: String,
    filename: String,
    mimeType: String,
    size: Number,
    thumbnail: String
  }],
  // For system messages
  systemEvent: {
    type: String,
    enum: [
      'user_joined', 'user_left', 'campaign_created', 'match_made',
      'deliverable_submitted', 'deliverable_approved', 'payment_sent',
      'contract_signed', 'campaign_completed'
    ]
  },
  // Related entities
  relatedCampaign: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign' },
  relatedDeliverable: { type: mongoose.Schema.Types.ObjectId },
  // Read receipts
  readBy: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    readAt: { type: Date, default: Date.now }
  }],
  // Edit history
  edited: { type: Boolean, default: false },
  editedAt: Date,
  // Reply/threading
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  // Reactions
  reactions: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    emoji: String,
    createdAt: { type: Date, default: Date.now }
  }],
  // Soft delete
  deleted: { type: Boolean, default: false },
  deletedAt: Date,
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for isRead by specific user
messageSchema.virtual('isReadBy').get(function() {
  return (userId) => this.readBy.some(r => r.user.toString() === userId.toString());
});

// Indexes
messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });
messageSchema.index({ 'readBy.user': 1 });
messageSchema.index({ createdAt: -1 });

// Pre-save middleware
messageSchema.pre('save', function(next) {
  // Ensure sender is in readBy
  if (this.isNew && !this.readBy.some(r => r.user.toString() === this.sender.toString())) {
    this.readBy.push({ user: this.sender, readAt: new Date() });
  }
  next();
});

// Static method to get conversation messages with pagination
messageSchema.statics.getConversationMessages = function(conversationId, options = {}) {
  const { page = 1, limit = 50, before = null } = options;
  const query = { conversation: conversationId, deleted: false };

  if (before) {
    query.createdAt = { $lt: new Date(before) };
  }

  return this.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('sender', 'firstName lastName username avatar')
    .populate('replyTo', 'content sender')
    .lean();
};

// Static method to mark messages as read
messageSchema.statics.markAsRead = async function(conversationId, userId) {
  return this.updateMany(
    {
      conversation: conversationId,
      sender: { $ne: userId },
      'readBy.user': { $ne: userId },
      deleted: false
    },
    {
      $push: { readBy: { user: userId, readAt: new Date() } }
    }
  );
};

// Static method to get unread count for user
messageSchema.statics.getUnreadCount = function(userId) {
  return this.countDocuments({
    sender: { $ne: userId },
    'readBy.user': { $ne: userId },
    deleted: false
  });
};

module.exports = mongoose.model('Message', messageSchema);