const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

let ioInstance = null;

// Initialize socket handlers
const initializeSocket = (io) => {
  ioInstance = io;

  // Authentication middleware for sockets
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
      const user = await User.findById(decoded.id).select('-password');

      if (!user || !user.isActive) {
        return next(new Error('User not found or inactive'));
      }

      socket.user = user;
      socket.userId = user._id.toString();
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.userId} (${socket.user.firstName} ${socket.user.lastName})`);

    // Join user's personal room
    socket.join(`user:${socket.userId}`);

    // Join conversation rooms
    socket.on('join_conversation', async (conversationId) => {
      try {
        const conversation = await Conversation.findOne({
          _id: conversationId,
          'participants.user': socket.userId,
          isActive: true
        });

        if (!conversation) {
          socket.emit('error', { message: 'Conversation not found' });
          return;
        }

        socket.join(`conversation:${conversationId}`);
        socket.emit('joined_conversation', { conversationId });

        // Notify others in conversation
        socket.to(`conversation:${conversationId}`).emit('user_joined', {
          conversationId,
          userId: socket.userId,
          userName: `${socket.user.firstName} ${socket.user.lastName}`
        });
      } catch (error) {
        console.error('Join conversation error:', error);
        socket.emit('error', { message: 'Failed to join conversation' });
      }
    });

    // Leave conversation
    socket.on('leave_conversation', (conversationId) => {
      socket.leave(`conversation:${conversationId}`);
      socket.to(`conversation:${conversationId}`).emit('user_left', {
        conversationId,
        userId: socket.userId,
        userName: `${socket.user.firstName} ${socket.user.lastName}`
      });
    });

    // Send message via socket
    socket.on('send_message', async (data) => {
      try {
        const { conversationId, content, type = 'text', attachments = [], replyTo } = data;

        // Verify conversation access
        const conversation = await Conversation.findOne({
          _id: conversationId,
          'participants.user': socket.userId,
          isActive: true
        });

        if (!conversation) {
          socket.emit('error', { message: 'Conversation not found' });
          return;
        }

        // Create message
        const message = await Message.create({
          conversation: conversationId,
          sender: socket.userId,
          content,
          type,
          attachments,
          replyTo
        });

        await message.populate('sender', 'firstName lastName username avatar');

        // Update conversation
        conversation.lastMessage = message._id;
        conversation.lastMessageAt = new Date();
        conversation.lastMessagePreview = content.substring(0, 100);

        conversation.participants.forEach(p => {
          if (p.user.toString() !== socket.userId) {
            p.unreadCount = (p.unreadCount || 0) + 1;
          }
        });

        await conversation.save();

        // Emit to all participants
        const messageData = {
          _id: message._id,
          conversation: message.conversation,
          sender: message.sender,
          content: message.content,
          type: message.type,
          attachments: message.attachments,
          replyTo: message.replyTo,
          createdAt: message.createdAt
        };

        io.to(`conversation:${conversationId}`).emit('new_message', {
          conversationId,
          message: messageData
        });

        // Send push notifications to offline users
        conversation.participants.forEach(p => {
          if (p.user.toString() !== socket.userId) {
            io.to(`user:${p.user}`).emit('notification', {
              type: 'new_message',
              conversationId,
              senderId: socket.userId,
              senderName: `${socket.user.firstName} ${socket.user.lastName}`,
              preview: content.substring(0, 50),
              timestamp: new Date()
            });
          }
        });
      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Typing indicator
    socket.on('typing_start', (conversationId) => {
      socket.to(`conversation:${conversationId}`).emit('typing', {
        conversationId,
        userId: socket.userId,
        userName: `${socket.user.firstName} ${socket.user.lastName}`,
        isTyping: true
      });
    });

    socket.on('typing_stop', (conversationId) => {
      socket.to(`conversation:${conversationId}`).emit('typing', {
        conversationId,
        userId: socket.userId,
        userName: `${socket.user.firstName} ${socket.user.lastName}`,
        isTyping: false
      });
    });

    // Mark as read
    socket.on('mark_read', async (conversationId) => {
      try {
        await Message.markAsRead(conversationId, socket.userId);

        await Conversation.findByIdAndUpdate(conversationId, {
          $set: {
            'participants.$[elem].unreadCount': 0,
            'participants.$[elem].lastReadAt': new Date()
          }
        }, {
          arrayFilters: [{ 'elem.user': socket.userId }]
        });

        io.to(`conversation:${conversationId}`).emit('messages_read', {
          conversationId,
          userId: socket.userId
        });
      } catch (error) {
        console.error('Mark read error:', error);
      }
    });

    // Reaction
    socket.on('add_reaction', async (data) => {
      try {
        const { messageId, emoji } = data;

        const message = await Message.findById(messageId);
        if (!message) return;

        const conversation = await Conversation.findById(message.conversation);
        if (!conversation || !conversation.settings?.allowReactions) return;

        const existingReaction = message.reactions.find(
          r => r.user.toString() === socket.userId && r.emoji === emoji
        );

        if (existingReaction) {
          message.reactions = message.reactions.filter(
            r => !(r.user.toString() === socket.userId && r.emoji === emoji)
          );
        } else {
          message.reactions.push({ user: socket.userId, emoji });
        }

        await message.save();

        io.to(`conversation:${message.conversation}`).emit('reaction_updated', {
          messageId,
          conversationId: message.conversation,
          reactions: message.reactions
        });
      } catch (error) {
        console.error('Add reaction error:', error);
      }
    });

    // Edit message
    socket.on('edit_message', async (data) => {
      try {
        const { messageId, content } = data;

        const message = await Message.findById(messageId);
        if (!message || message.sender.toString() !== socket.userId) return;

        const conversation = await Conversation.findById(message.conversation);
        if (!conversation || !conversation.settings?.allowEditing) return;

        // Check time limit
        if (Date.now() - message.createdAt > 15 * 60 * 1000) return;

        message.content = content;
        message.edited = true;
        message.editedAt = new Date();
        await message.save();

        io.to(`conversation:${message.conversation}`).emit('message_edited', {
          messageId,
          conversationId: message.conversation,
          content,
          editedAt: message.editedAt
        });
      } catch (error) {
        console.error('Edit message error:', error);
      }
    });

    // Delete message
    socket.on('delete_message', async (data) => {
      try {
        const { messageId, forEveryone } = data;

        const message = await Message.findById(messageId);
        if (!message || message.sender.toString() !== socket.userId) return;

        const conversation = await Conversation.findById(message.conversation);
        if (!conversation) return;

        message.deleted = true;
        message.deletedAt = new Date();
        message.deletedBy = socket.userId;
        if (forEveryone) {
          message.content = 'This message was deleted';
        }
        await message.save();

        // Update conversation last message if needed
        if (conversation.lastMessage?.toString() === messageId) {
          const lastMessage = await Message.findOne({
            conversation: conversation._id,
            deleted: false
          }).sort({ createdAt: -1 });

          conversation.lastMessage = lastMessage?._id || null;
          conversation.lastMessagePreview = lastMessage?.content?.substring(0, 100) || '';
          conversation.lastMessageAt = lastMessage?.createdAt || conversation.createdAt;
          await conversation.save();
        }

        io.to(`conversation:${message.conversation}`).emit('message_deleted', {
          messageId,
          conversationId: message.conversation,
          forEveryone
        });
      } catch (error) {
        console.error('Delete message error:', error);
      }
    });

    // Pin message
    socket.on('pin_message', async (data) => {
      try {
        const { messageId, pin } = data;

        const message = await Message.findById(messageId);
        if (!message) return;

        const conversation = await Conversation.findById(message.conversation);
        if (!conversation) return;

        const isParticipant = conversation.participants.some(
          p => p.user.toString() === socket.userId
        );
        if (!isParticipant) return;

        if (pin) {
          if (!conversation.pinnedMessages.includes(messageId)) {
            conversation.pinnedMessages.push(messageId);
          }
        } else {
          conversation.pinnedMessages = conversation.pinnedMessages.filter(
            id => id.toString() !== messageId
          );
        }

        await conversation.save();

        io.to(`conversation:${conversation._id}`).emit('message_pinned', {
          conversationId: conversation._id,
          messageId,
          pinned: pin
        });
      } catch (error) {
        console.error('Pin message error:', error);
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.userId}`);
    });
  });
};

// Get io instance
const getIO = () => ioInstance;

// Emit campaign update to matched influencers
const emitCampaignUpdate = (campaignId, updateData) => {
  if (!ioInstance) return;

  // This would be called from campaign controller
  // Implementation would fetch campaign and notify matched influencers
};

// Emit match notification
const emitMatchNotification = (influencerId, campaignData) => {
  if (!ioInstance) return;

  ioInstance.to(`user:${influencerId}`).emit('match_notification', {
    ...campaignData,
    timestamp: new Date()
  });
};

// Emit new application notification
const emitNewApplication = (sponsorId, applicationData) => {
  if (!ioInstance) return;

  ioInstance.to(`user:${sponsorId}`).emit('new_application', {
    ...applicationData,
    timestamp: new Date()
  });
};

// Emit application update notification
const emitApplicationUpdate = (influencerId, updateData) => {
  if (!ioInstance) return;

  ioInstance.to(`user:${influencerId}`).emit('application_update', {
    ...updateData,
    timestamp: new Date()
  });
};

module.exports = {
  initializeSocket,
  getIO,
  emitCampaignUpdate,
  emitMatchNotification,
  emitNewApplication,
  emitApplicationUpdate
};