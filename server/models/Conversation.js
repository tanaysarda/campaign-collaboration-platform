const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  participants: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['owner', 'member'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
    leftAt: Date,
    // Notification settings per conversation
    notifications: {
      enabled: { type: Boolean, default: true },
      mutedUntil: Date
    },
    // Unread count per participant
    unreadCount: { type: Number, default: 0 },
    lastReadAt: Date
  }],
  // Conversation type
  type: {
    type: String,
    enum: ['direct', 'group', 'campaign', 'support'],
    default: 'direct'
  },
  // For campaign-related conversations
  campaign: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign' },
  // For group conversations
  name: String,
  description: String,
  avatar: String,
  // Settings
  settings: {
    allowFileSharing: { type: Boolean, default: true },
    allowReactions: { type: Boolean, default: true },
    allowEditing: { type: Boolean, default: true },
    deleteForEveryone: { type: Boolean, default: true },
    ephemeralMessages: { type: Boolean, default: false },
    ephemeralDuration: { type: Number, default: 86400 } // 24 hours in seconds
  },
  // Last activity
  lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  lastMessageAt: { type: Date, default: Date.now },
  lastMessagePreview: String,
  // Status
  isActive: { type: Boolean, default: true },
  isArchived: { type: Boolean, default: false },
  archivedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  // Pinned messages
  pinnedMessages: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Message' }],
  // Typing indicators (stored temporarily)
  typingUsers: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    startedAt: { type: Date, default: Date.now }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for other participant (in direct conversations)
conversationSchema.virtual('otherParticipant').get(function() {
  if (this.type !== 'direct' || this.participants.length !== 2) return null;
  return this.participants[1];
});

// Indexes
conversationSchema.index({ participants: 1 });
conversationSchema.index({ campaign: 1 });
conversationSchema.index({ type: 1 });
conversationSchema.index({ lastMessageAt: -1 });
conversationSchema.index({ isActive: 1, isArchived: 1 });

// Pre-save middleware to update lastMessageAt
conversationSchema.pre('save', function(next) {
  if (this.isModified('lastMessage')) {
    this.lastMessageAt = new Date();
  }
  next();
});

// Method to get participant data for a user
conversationSchema.methods.getParticipant = function(userId) {
  return this.participants.find(p => p.user.toString() === userId.toString());
};

// Method to add participant
conversationSchema.methods.addParticipant = function(userId, role = 'member') {
  const exists = this.participants.some(p => p.user.toString() === userId.toString());
  if (!exists) {
    this.participants.push({ user: userId, role, joinedAt: new Date() });
  }
  return this.save();
};

// Method to remove participant
conversationSchema.methods.removeParticipant = function(userId) {
  const participant = this.participants.find(p => p.user.toString() === userId.toString());
  if (participant) {
    participant.leftAt = new Date();
  }
  return this.save();
};

// Method to increment unread count
conversationSchema.methods.incrementUnread = function(userId, count = 1) {
  const participant = this.participants.find(p => p.user.toString() === userId.toString());
  if (participant) {
    participant.unreadCount += count;
  }
  return this.save();
};

// Method to reset unread count
conversationSchema.methods.resetUnread = function(userId) {
  const participant = this.participants.find(p => p.user.toString() === userId.toString());
  if (participant) {
    participant.unreadCount = 0;
    participant.lastReadAt = new Date();
  }
  return this.save();
};

// Static method to find or create direct conversation
conversationSchema.statics.findOrCreateDirect = async function(userId1, userId2) {
  const existing = await this.findOne({
    type: 'direct',
    'participants.user': { $all: [userId1, userId2] },
    'participants.2': { $exists: false }
  }).populate('participants.user', 'firstName lastName username avatar');

  if (existing) return existing;

  return this.create({
    type: 'direct',
    participants: [
      { user: userId1, role: 'owner' },
      { user: userId2, role: 'member' }
    ]
  });
};

// Static method to get user conversations
conversationSchema.statics.getUserConversations = function(userId, options = {}) {
  const { page = 1, limit = 20, archived = false } = options;

  return this.find({
    'participants.user': userId,
    isActive: true,
    isArchived: archived
  })
    .sort({ lastMessageAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('participants.user', 'firstName lastName username avatar verification.isVerified')
    .populate('lastMessage')
    .populate('campaign', 'title status')
    .lean();
};

// Static method to get conversation with full details
conversationSchema.statics.getWithDetails = function(conversationId, userId) {
  return this.findOne({ _id: conversationId, 'participants.user': userId })
    .populate('participants.user', 'firstName lastName username avatar email verification.isVerified role')
    .populate('campaign', 'title status sponsor')
    .populate('pinnedMessages')
    .lean();
};

module.exports = mongoose.model('Conversation', conversationSchema);