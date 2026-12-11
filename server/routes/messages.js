const express = require('express');
const router = express.Router();

const {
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
} = require('../controllers/messageController');

const { protect } = require('../middleware/auth');
const {
  createConversationValidation,
  sendMessageValidation,
  mongoIdValidation,
  paginationValidation
} = require('../middleware/validation');

router.use(protect);

// Conversation routes
router.get('/conversations', paginationValidation, getConversations);
router.get('/conversations/:id', mongoIdValidation(), getConversation);
router.post('/conversations', createConversationValidation, createConversation);
router.put('/conversations/:id/read', mongoIdValidation(), markAsRead);
router.put('/conversations/:id/archive', mongoIdValidation(), archiveConversation);
router.post('/conversations/:id/typing', mongoIdValidation(), typingIndicator);

// Message routes
router.get('/:conversationId', mongoIdValidation('conversationId'), paginationValidation, getMessages);
router.post('/', sendMessageValidation, sendMessage);
router.put('/:id', mongoIdValidation(), editMessage);
router.delete('/:id', mongoIdValidation(), deleteMessage);
router.post('/:id/reactions', mongoIdValidation(), addReaction);
router.put('/:id/pin', mongoIdValidation(), pinMessage);

// Unread count
router.get('/unread/count', getUnreadCount);

module.exports = router;