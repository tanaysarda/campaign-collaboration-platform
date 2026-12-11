const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const Campaign = require('../models/Campaign');
const { getIO } = require('../sockets');

// @desc    Get user conversations
// @route   GET /api/messages/conversations
// @access  Private
const getConversations = async (req, res) => {
  try {
    const { page = 1, limit = 20, archived = false } = req.query;

    const conversations = await Conversation.getUserConversations(req.user.id, {
      page: Number(page),
      limit: Number(limit),
      archived: archived === 'true'
    });

    // Get total count
    const total = await Conversation.countDocuments({
      'participants.user': req.user.id,
      isActive: true,
      isArchived: archived === 'true'
    });

    res.json({
      success: true,
      conversations,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      error: 'Failed to fetch conversations',
      code: 'GET_CONVERSATIONS_FAILED'
    });
  }
};

// @desc    Get single conversation with messages
// @route   GET /api/messages/conversations/:id
// @access  Private
const getConversation = async (req, res) => {
  try {
    const { page = 1, limit = 50, before } = req.query;

    const conversation = await Conversation.getWithDetails(req.params.id, req.user.id);

    if (!conversation) {
      return res.status(404).json({
        error: 'Conversation not found',
        code: 'CONVERSATION_NOT_FOUND'
      });
    }

    // Get messages
    const messages = await Message.getConversationMessages(req.params.id, {
      page: Number(page),
      limit: Number(limit),
      before
    });

    // Mark as read
    await Message.markAsRead(req.params.id, req.user.id);
    await Conversation.findByIdAndUpdate(req.params.id, {
      $set: {
        'participants.$[elem].unreadCount': 0,
        'participants.$[elem].lastReadAt': new Date()
      }
    }, {
      arrayFilters: [{ 'elem.user': req.user.id }]
    });

    res.json({
      success: true,
      conversation,
      messages: messages.reverse() // Return in chronological order
    });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({
      error: 'Failed to fetch conversation',
      code: 'GET_CONVERSATION_FAILED'
    });
  }
};

// @desc    Create or get direct conversation
// @route   POST /api/messages/conversations
// @access  Private
const createConversation = async (req, res) => {
  try {
    const { participantId, type = 'direct', campaignId } = req.body;

    // Verify participant exists
    const participant = await User.findById(participantId);
    if (!participant) {
      return res.status(404).json({
        error: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    if (participantId === req.user.id) {
      return res.status(400).json({
        error: 'Cannot create conversation with yourself',
        code: 'SELF_CONVERSATION'
      });
    }

    let conversation;

    if (type === 'direct') {
      conversation = await Conversation.findOrCreateDirect(req.user.id, participantId);
    } else if (type === 'campaign' && campaignId) {
      // Check campaign access
      const campaign = await Campaign.findById(campaignId);
      if (!campaign) {
        return res.status(404).json({
          error: 'Campaign not found',
          code: 'CAMPAIGN_NOT_FOUND'
        });
      }

      // Verify both users have access to campaign
      const userHasAccess = campaign.sponsor.toString() === req.user.id ||
        campaign.matches.some(m => m.influencer.toString() === req.user.id) ||
        campaign.applications.some(a => a.influencer.toString() === req.user.id);

      const participantHasAccess = campaign.sponsor.toString() === participantId ||
        campaign.matches.some(m => m.influencer.toString() === participantId) ||
        campaign.applications.some(a => a.influencer.toString() === participantId);

      if (!userHasAccess || !participantHasAccess) {
        return res.status(403).json({
          error: 'Both users must have access to the campaign',
          code: 'CAMPAIGN_ACCESS_DENIED'
        });
      }

      // Find or create campaign conversation
      conversation = await Conversation.findOne({
        type: 'campaign',
        campaign: campaignId,
        'participants.user': { $all: [req.user.id, participantId] }
      });

      if (!conversation) {
        conversation = await Conversation.create({
          type: 'campaign',
          campaign: campaignId,
          participants: [
            { user: req.user.id, role: 'owner' },
            { user: participantId, role: 'member' }
          ]
        });
      }
    } else {
      return res.status(400).json({
        error: 'Invalid conversation type or missing campaignId',
        code: 'INVALID_CONVERSATION_TYPE'
      });
    }

    await conversation.populate('participants.user', 'firstName lastName username avatar verification.isVerified');

    res.status(201).json({
      success: true,
      conversation
    });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({
      error: 'Failed to create conversation',
      code: 'CREATE_CONVERSATION_FAILED'
    });
  }
};

// @desc    Send message
// @route   POST /api/messages
// @access  Private
const sendMessage = async (req, res) => {
  try {
    const { conversationId, content, type = 'text', attachments = [], replyTo } = req.body;

    // Verify conversation exists and user is participant
    const conversation = await Conversation.findOne({
      _id: conversationId,
      'participants.user': req.user.id,
      isActive: true
    });

    if (!conversation) {
      return res.status(404).json({
        error: 'Conversation not found',
        code: 'CONVERSATION_NOT_FOUND'
      });
    }

    // Create message
    const message = await Message.create({
      conversation: conversationId,
      sender: req.user.id,
      content,
      type,
      attachments,
      replyTo
    });

    // Populate sender info
    await message.populate('sender', 'firstName lastName username avatar');

    // Update conversation
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();
    conversation.lastMessagePreview = content.substring(0, 100);

    // Increment unread for other participants
    conversation.participants.forEach(p => {
      if (p.user.toString() !== req.user.id) {
        p.unreadCount = (p.unreadCount || 0) + 1;
      }
    });

    await conversation.save();

    // Emit real-time event
    const io = getIO();
    if (io) {
      // Send to all participants except sender
      conversation.participants.forEach(p => {
        if (p.user.toString() !== req.user.id) {
          io.to(`user:${p.user}`).emit('new_message', {
            conversationId,
            message: {
              _id: message._id,
              conversation: message.conversation,
              sender: message.sender,
              content: message.content,
              type: message.type,
              attachments: message.attachments,
              replyTo: message.replyTo,
              createdAt: message.createdAt
            }
          });

          // Send notification
          io.to(`user:${p.user}`).emit('notification', {
            type: 'new_message',
            conversationId,
            senderId: req.user.id,
            senderName: `${req.user.firstName} ${req.user.lastName}`,
            preview: content.substring(0, 50),
            timestamp: new Date()
          });
        }
      });
    }

    res.status(201).json({
      success: true,
      message
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      error: 'Failed to send message',
      code: 'SEND_MESSAGE_FAILED'
    });
  }
};

// @desc    Get messages for conversation
// @route   GET /api/messages/:conversationId
// @access  Private
const getMessages = async (req, res) => {
  try {
    const { page = 1, limit = 50, before } = req.query;

    // Verify access
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      'participants.user': req.user.id
    });

    if (!conversation) {
      return res.status(404).json({
        error: 'Conversation not found',
        code: 'CONVERSATION_NOT_FOUND'
      });
    }

    const messages = await Message.getConversationMessages(req.params.conversationId, {
      page: Number(page),
      limit: Number(limit),
      before
    });

    res.json({
      success: true,
      messages: messages.reverse()
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      error: 'Failed to fetch messages',
      code: 'GET_MESSAGES_FAILED'
    });
  }
};

// @desc    Mark messages as read
// @route   PUT /api/messages/conversations/:id/read
// @access  Private
const markAsRead = async (req, res) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      'participants.user': req.user.id
    });

    if (!conversation) {
      return res.status(404).json({
        error: 'Conversation not found',
        code: 'CONVERSATION_NOT_FOUND'
      });
    }

    await Message.markAsRead(req.params.id, req.user.id);

    await Conversation.findByIdAndUpdate(req.params.id, {
      $set: {
        'participants.$[elem].unreadCount': 0,
        'participants.$[elem].lastReadAt': new Date()
      }
    }, {
      arrayFilters: [{ 'elem.user': req.user.id }]
    });

    res.json({
      success: true,
      message: 'Messages marked as read'
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      error: 'Failed to mark as read',
      code: 'MARK_READ_FAILED'
    });
  }
};

// @desc    Delete message (for everyone or just me)
// @route   DELETE /api/messages/:id
// @access  Private
const deleteMessage = async (req, res) => {
  try {
    const { forEveryone = false } = req.query;

    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        error: 'Message not found',
        code: 'MESSAGE_NOT_FOUND'
      });
    }

    // Check if user is sender
    if (message.sender.toString() !== req.user.id) {
      return res.status(403).json({
        error: 'Can only delete your own messages',
        code: 'FORBIDDEN'
      });
    }

    // Check if conversation allows deletion
    const conversation = await Conversation.findById(message.conversation);
    if (!conversation.settings?.deleteForEveryone && forEveryone) {
      return res.status(400).json({
        error: 'Conversation does not allow deleting for everyone',
        code: 'DELETE_NOT_ALLOWED'
      });
    }

    if (forEveryone) {
      message.deleted = true;
      message.deletedAt = new Date();
      message.deletedBy = req.user.id;
      message.content = 'This message was deleted';
      await message.save();
    } else {
      // Soft delete for user only (would need a separate field)
      // For now, just delete for everyone
      message.deleted = true;
      message.deletedAt = new Date();
      message.deletedBy = req.user.id;
      await message.save();
    }

    // Update conversation last message if needed
    if (conversation.lastMessage?.toString() === message._id.toString()) {
      const lastMessage = await Message.findOne({
        conversation: conversation._id,
        deleted: false
      }).sort({ createdAt: -1 });

      conversation.lastMessage = lastMessage?._id || null;
      conversation.lastMessagePreview = lastMessage?.content?.substring(0, 100) || '';
      conversation.lastMessageAt = lastMessage?.createdAt || conversation.createdAt;
      await conversation.save();
    }

    // Emit deletion event
    const io = getIO();
    if (io) {
      conversation.participants.forEach(p => {
        io.to(`user:${p.user}`).emit('message_deleted', {
          messageId: message._id,
          conversationId: conversation._id,
          forEveryone
        });
      });
    }

    res.json({
      success: true,
      message: forEveryone ? 'Message deleted for everyone' : 'Message deleted for you'
    });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({
      error: 'Failed to delete message',
      code: 'DELETE_MESSAGE_FAILED'
    });
  }
};

// @desc    Edit message
// @route   PUT /api/messages/:id
// @access  Private
const editMessage = async (req, res) => {
  try {
    const { content } = req.body;

    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        error: 'Message not found',
        code: 'MESSAGE_NOT_FOUND'
      });
    }

    // Check if user is sender
    if (message.sender.toString() !== req.user.id) {
      return res.status(403).json({
        error: 'Can only edit your own messages',
        code: 'FORBIDDEN'
      });
    }

    // Check if conversation allows editing
    const conversation = await Conversation.findById(message.conversation);
    if (!conversation.settings?.allowEditing) {
      return res.status(400).json({
        error: 'Conversation does not allow editing messages',
        code: 'EDIT_NOT_ALLOWED'
      });
    }

    // Check time limit (e.g., 15 minutes)
    const timeLimit = 15 * 60 * 1000; // 15 minutes
    if (Date.now() - message.createdAt > timeLimit) {
      return res.status(400).json({
        error: 'Edit time limit exceeded (15 minutes)',
        code: 'EDIT_TIME_EXPIRED'
      });
    }

    message.content = content;
    message.edited = true;
    message.editedAt = new Date();
    await message.save();

    // Update conversation preview if this is the last message
    if (conversation.lastMessage?.toString() === message._id.toString()) {
      conversation.lastMessagePreview = content.substring(0, 100);
      await conversation.save();
    }

    // Emit edit event
    const io = getIO();
    if (io) {
      conversation.participants.forEach(p => {
        io.to(`user:${p.user}`).emit('message_edited', {
          messageId: message._id,
          conversationId: conversation._id,
          content: message.content,
          editedAt: message.editedAt
        });
      });
    }

    res.json({
      success: true,
      message
    });
  } catch (error) {
    console.error('Edit message error:', error);
    res.status(500).json({
      error: 'Failed to edit message',
      code: 'EDIT_MESSAGE_FAILED'
    });
  }
};

// @desc    Add reaction to message
// @route   POST /api/messages/:id/reactions
// @access  Private
const addReaction = async (req, res) => {
  try {
    const { emoji } = req.body;

    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        error: 'Message not found',
        code: 'MESSAGE_NOT_FOUND'
      });
    }

    // Check if conversation allows reactions
    const conversation = await Conversation.findById(message.conversation);
    if (!conversation.settings?.allowReactions) {
      return res.status(400).json({
        error: 'Conversation does not allow reactions',
        code: 'REACTIONS_NOT_ALLOWED'
      });
    }

    // Check if user already reacted with this emoji
    const existingReaction = message.reactions.find(
      r => r.user.toString() === req.user.id && r.emoji === emoji
    );

    if (existingReaction) {
      // Remove reaction (toggle)
      message.reactions = message.reactions.filter(
        r => !(r.user.toString() === req.user.id && r.emoji === emoji)
      );
    } else {
      // Add reaction
      message.reactions.push({
        user: req.user.id,
        emoji
      });
    }

    await message.save();

    // Emit reaction event
    const io = getIO();
    if (io) {
      conversation.participants.forEach(p => {
        io.to(`user:${p.user}`).emit('reaction_updated', {
          messageId: message._id,
          conversationId: conversation._id,
          reactions: message.reactions
        });
      });
    }

    res.json({
      success: true,
      reactions: message.reactions
    });
  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({
      error: 'Failed to add reaction',
      code: 'ADD_REACTION_FAILED'
    });
  }
};

// @desc    Get unread message count
// @route   GET /api/messages/unread/count
// @access  Private
const getUnreadCount = async (req, res) => {
  try {
    const count = await Message.getUnreadCount(req.user.id);

    // Also get per-conversation unread counts
    const conversations = await Conversation.find({
      'participants.user': req.user.id,
      isActive: true
    }).select('participants').lean();

    let totalUnread = 0;
    const byConversation = {};

    conversations.forEach(conv => {
      const participant = conv.participants.find(p => p.user.toString() === req.user.id);
      if (participant && participant.unreadCount > 0) {
        byConversation[conv._id] = participant.unreadCount;
        totalUnread += participant.unreadCount;
      }
    });

    res.json({
      success: true,
      total: totalUnread,
      byConversation
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      error: 'Failed to get unread count',
      code: 'GET_UNREAD_COUNT_FAILED'
    });
  }
};

// @desc    Typing indicator
// @route   POST /api/messages/conversations/:id/typing
// @access  Private
const typingIndicator = async (req, res) => {
  try {
    const { isTyping } = req.body;

    const conversation = await Conversation.findOne({
      _id: req.params.id,
      'participants.user': req.user.id
    });

    if (!conversation) {
      return res.status(404).json({
        error: 'Conversation not found',
        code: 'CONVERSATION_NOT_FOUND'
      });
    }

    const io = getIO();
    if (io) {
      // Broadcast to other participants
      conversation.participants.forEach(p => {
        if (p.user.toString() !== req.user.id) {
          io.to(`user:${p.user}`).emit('typing', {
            conversationId: req.params.id,
            userId: req.user.id,
            userName: `${req.user.firstName} ${req.user.lastName}`,
            isTyping
          });
        }
      });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Typing indicator error:', error);
    res.status(500).json({
      error: 'Failed to send typing indicator',
      code: 'TYPING_FAILED'
    });
  }
};

// @desc    Pin/Unpin message
// @route   PUT /api/messages/:id/pin
// @access  Private
const pinMessage = async (req, res) => {
  try {
    const { pin = true } = req.body;

    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        error: 'Message not found',
        code: 'MESSAGE_NOT_FOUND'
      });
    }

    const conversation = await Conversation.findById(message.conversation);

    if (!conversation) {
      return res.status(404).json({
        error: 'Conversation not found',
        code: 'CONVERSATION_NOT_FOUND'
      });
    }

    // Check if user is participant
    const isParticipant = conversation.participants.some(
      p => p.user.toString() === req.user.id
    );

    if (!isParticipant) {
      return res.status(403).json({
        error: 'Not a participant in this conversation',
        code: 'FORBIDDEN'
      });
    }

    if (pin) {
      if (!conversation.pinnedMessages.includes(message._id)) {
        conversation.pinnedMessages.push(message._id);
      }
    } else {
      conversation.pinnedMessages = conversation.pinnedMessages.filter(
        id => id.toString() !== message._id.toString()
      );
    }

    await conversation.save();

    // Emit pin event
    const io = getIO();
    if (io) {
      conversation.participants.forEach(p => {
        io.to(`user:${p.user}`).emit('message_pinned', {
          conversationId: conversation._id,
          messageId: message._id,
          pinned: pin
        });
      });
    }

    res.json({
      success: true,
      pinnedMessages: conversation.pinnedMessages
    });
  } catch (error) {
    console.error('Pin message error:', error);
    res.status(500).json({
      error: 'Failed to pin message',
      code: 'PIN_MESSAGE_FAILED'
    });
  }
};

// @desc    Archive/Unarchive conversation
// @route   PUT /api/messages/conversations/:id/archive
// @access  Private
const archiveConversation = async (req, res) => {
  try {
    const { archive = true } = req.body;

    const conversation = await Conversation.findOne({
      _id: req.params.id,
      'participants.user': req.user.id
    });

    if (!conversation) {
      return res.status(404).json({
        error: 'Conversation not found',
        code: 'CONVERSATION_NOT_FOUND'
      });
    }

    if (archive) {
      if (!conversation.archivedBy.includes(req.user.id)) {
        conversation.archivedBy.push(req.user.id);
      }
      conversation.isArchived = conversation.archivedBy.length >= conversation.participants.length;
    } else {
      conversation.archivedBy = conversation.archivedBy.filter(
        id => id.toString() !== req.user.id
      );
      conversation.isArchived = false;
    }

    await conversation.save();

    res.json({
      success: true,
      isArchived: conversation.isArchived
    });
  } catch (error) {
    console.error('Archive conversation error:', error);
    res.status(500).json({
      error: 'Failed to archive conversation',
      code: 'ARCHIVE_FAILED'
    });
  }
};

module.exports = {
  getConversations,
  getConversation,
  createConversation,
  sendMessage,
  getMessages,
  markAsRead,
  deleteMessage,
  editMessage,
  addReaction,
  getUnreadCount,
  typingIndicator,
  pinMessage,
  archiveConversation
};