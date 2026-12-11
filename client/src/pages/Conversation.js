import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { messageAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Card, Button, Avatar, Badge, Input, Loading, Skeleton, Modal, Dropdown } from '../components';
import { formatRelativeTime, formatDateTime, getInitials, cn } from '../utils/helpers';
import {
  FiArrowLeft, FiSend, FiPaperclip, FiImage, FiVideo, FiFile,
  FiMoreVertical, FiX, FiCheck, FiStar, FiFlag, FiTrash,
  FiEdit, FiPin, FiUnpin, FiReply, FiExternalLink
} from 'react-icons/fi';

const Conversation = () => {
  const { conversationId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    joinConversation,
    leaveConversation,
    sendMessage,
    typingStart,
    typingStop,
    markAsRead,
    addReaction,
    editMessage,
    deleteMessage,
    pinMessage,
    subscribe,
  } = useSocket();

  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [editText, setEditText] = useState('');
  const messagesEndRef = useRef(null);
  const messageInputRef = useRef(null);

  useEffect(() => {
    const fetchConversation = async () => {
      try {
        setLoading(true);
        const response = await messageAPI.getConversation(conversationId);
        setConversation(response.data.conversation);
        setMessages(response.data.messages);
      } catch (err) {
        console.error('Failed to fetch conversation:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchConversation();

    joinConversation(conversationId);
    return () => leaveConversation(conversationId);
  }, [conversationId, joinConversation, leaveConversation]);

  // Subscribe to real-time events
  useEffect(() => {
    const unsubNewMessage = subscribe('new_message', (data) => {
      if (data.conversationId === conversationId) {
        setMessages(prev => [...prev, data.message]);
      }
    });
    const unsubEdited = subscribe('message_edited', (data) => {
      if (data.conversationId === conversationId) {
        setMessages(prev => prev.map(m => m._id === data.messageId ? { ...m, content: data.content, edited: true, editedAt: data.editedAt } : m));
      }
    });
    const unsubDeleted = subscribe('message_deleted', (data) => {
      if (data.conversationId === conversationId) {
        setMessages(prev => prev.map(m => m._id === data.messageId ? { ...m, deleted: true, content: 'This message was deleted' } : m));
      }
    });
    const unsubReaction = subscribe('reaction_updated', (data) => {
      if (data.conversationId === conversationId) {
        setMessages(prev => prev.map(m => m._id === data.messageId ? { ...m, reactions: data.reactions } : m));
      }
    });
    const unsubTyping = subscribe('typing', (data) => {
      // Handle typing indicator
    });
    const unsubRead = subscribe('messages_read', (data) => {
      if (data.conversationId === conversationId) {
        setMessages(prev => prev.map(m => m.sender._id === data.userId ? { ...m, read: true } : m));
      }
    });
    const unsubPinned = subscribe('message_pinned', (data) => {
      if (data.conversationId === conversationId) {
        setConversation(prev => prev ? { ...prev, pinnedMessages: data.pinned ? [...prev.pinnedMessages, data.messageId] : prev.pinnedMessages.filter(id => id !== data.messageId) } : prev);
      }
    });

    return () => {
      unsubNewMessage();
      unsubEdited();
      unsubDeleted();
      unsubReaction();
      unsubTyping();
      unsubRead();
      unsubPinned();
    };
  }, [conversationId, subscribe]);

  // Scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || sending) return;

    const content = messageText.trim();
    setMessageText('');
    setSending(true);
    setReplyingTo(null);

    try {
      sendMessage({
        conversationId,
        content,
        type: 'text',
        replyTo: replyingTo?._id,
      });
      markAsRead(conversationId);
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  const handleTyping = () => {
    typingStart(conversationId);
    if (typingTimeout) clearTimeout(typingTimeout);
    setTypingTimeout(setTimeout(() => typingStop(conversationId), 2000));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  const handleReply = (message) => {
    setReplyingTo(message);
    messageInputRef.current?.focus();
  };

  const handleEdit = (message) => {
    setEditingMessage(message);
    setEditText(message.content);
  };

  const handleSaveEdit = async (message) => {
    try {
      await editMessage(message._id, editText);
      setEditingMessage(null);
      setEditText('');
    } catch (err) {
      console.error('Failed to edit message:', err);
    }
  };

  const handleDelete = async (messageId) => {
    try {
      await deleteMessage(messageId, true);
    } catch (err) {
      console.error('Failed to delete message:', err);
    }
  };

  const handlePin = async (messageId, pin) => {
    try {
      await pinMessage(messageId, pin);
    } catch (err) {
      console.error('Failed to pin message:', err);
    }
  };

  const handleReaction = async (messageId, emoji) => {
    try {
      await addReaction(messageId, emoji);
    } catch (err) {
      console.error('Failed to add reaction:', err);
    }
  };

  const otherUser = conversation?.participants?.find(p => p.user._id !== user._id)?.user;

  if (loading) {
    return (
      <div className="h-[calc(100vh-200px)] flex flex-col">
        <div className="flex items-center gap-4 p-4 border-b border-gray-200">
          <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-100">
            <FiArrowLeft size={20} />
          </button>
          <Skeleton variant="avatar" width="48px" height="48px" />
          <div className="flex-1">
            <Skeleton variant="text" width="120px" />
            <Skeleton variant="text" width="80px" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} variant="card" />
          ))}
        </div>
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="h-[calc(100vh-200px)] flex items-center justify-center">
        <Card className="text-center py-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Conversation not found</h2>
          <Button onClick={() => navigate('/messages')}>Back to Messages</Button>
        </Card>
      </div>
    );
  }

  const emojis = ['👍', '❤️', '😂', '😮', '😢', '😡', '🎉', '🔥', '💯', '👏'];

  return (
    <div className="h-[calc(100vh-200px)] flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-4 p-4 border-b border-gray-200 bg-white sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-gray-100 lg:hidden">
          <FiArrowLeft size={20} />
        </button>
        <Avatar src={otherUser?.avatar} name={`${otherUser?.firstName} ${otherUser?.lastName}`} size="lg" />
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-gray-900 truncate">
            {otherUser?.firstName} {otherUser?.lastName}
          </h2>
          <p className="text-sm text-gray-500 truncate">@{otherUser?.username}</p>
        </div>
        <Dropdown
          trigger={
            <button className="p-2 rounded-lg hover:bg-gray-100 text-gray-500" aria-label="More options">
              <FiMoreVertical size={20} />
            </button>
          }
          items={[
            { label: 'View Profile', icon: <FiExternalLink size={16} />, onClick: () => navigate(`/profile/${otherUser?._id}`) },
            { label: 'Pinned Messages', icon: <FiPin size={16} />, onClick: () => {} },
            { divider: true },
            { label: 'Clear History', icon: <FiTrash size={16} />, onClick: () => {}, danger: true },
          ]}
        />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ background: '#f3f4f6' }}>
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 py-12">
            <FiMessageSquare className="w-16 h-16 mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">No messages yet</h3>
            <p className="mb-4">Start the conversation!</p>
          </div>
        ) : (
          <>
            {conversation?.pinnedMessages?.length && (
              <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-yellow-800 flex items-center gap-1">
                    <FiPin className="w-3 h-3" /> Pinned Messages
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {conversation.pinnedMessages.map(msgId => {
                    const msg = messages.find(m => m._id === msgId);
                    return msg ? (
                      <button
                        key={msgId}
                        onClick={() => {
                          const element = document.getElementById(`message-${msgId}`);
                          element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          element?.classList.add('ring-2', 'ring-yellow-400');
                          setTimeout(() => element?.classList.remove('ring-2', 'ring-yellow-400'), 3000);
                        }}
                        className="text-xs text-yellow-700 hover:underline px-2 py-1 bg-yellow-100 rounded"
                      >
                        {msg.content.slice(0, 50)}...
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {messages.map((message, index) => (
              <MessageBubble
                key={message._id}
                message={message}
                currentUserId={user._id}
                isFirst={index === 0 || messages[index - 1]?.sender._id !== message.sender._id}
                isLast={index === messages.length - 1 || messages[index + 1]?.sender._id !== message.sender._id}
                showAvatar={index === messages.length - 1 || messages[index + 1]?.sender._id !== message.sender._id}
                onReply={handleReply}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onPin={handlePin}
                onReaction={handleReaction}
                editingMessage={editingMessage}
                editText={editText}
                setEditText={setEditText}
                setEditingMessage={setEditingMessage}
              />
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Message Input */}
      <div className="p-4 border-t border-gray-200 bg-white">
        {replyingTo && (
          <div className="mb-3 p-3 bg-gray-50 rounded-lg flex items-center justify-between">
            <div className="flex-1">
              <p className="text-xs text-gray-500">Replying to</p>
              <p className="text-sm font-medium text-gray-900 truncate">{replyingTo.content.slice(0, 50)}</p>
            </div>
            <button onClick={() => setReplyingTo(null)} className="p-1 text-gray-400 hover:text-gray-600">
              <FiX size={18} />
            </button>
          </div>
        )}

        <form onSubmit={handleSendMessage} className="flex items-end gap-3">
          <div className="relative flex-1">
            <div className="flex gap-1 p-1 border border-gray-200 rounded-lg bg-white focus-within:border-primary focus-within:ring-2 focus-within:ring-primary-bg">
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                aria-label="Emojis"
              >
                😊
              </button>
              <textarea
                ref={messageInputRef}
                value={messageText}
                onChange={(e) => { setMessageText(e.target.value); handleTyping(); }}
                onKeyDown={handleKeyDown}
                placeholder="Type a message..."
                className="flex-1 bg-transparent resize-none outline-none text-sm"
                rows={1}
                style={{ minHeight: '44px', maxHeight: '150px' }}
                disabled={sending}
              />
              <button
                type="button"
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                aria-label="Attach file"
              >
                <FiPaperclip size={20} />
              </button>
            </div>
            {showEmojiPicker && (
              <div className="absolute bottom-full left-0 right-0 mb-1 p-2 bg-white border border-gray-200 rounded-lg shadow-lg">
                <div className="flex flex-wrap gap-1 justify-center">
                  {emojis.map(emoji => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setMessageText(prev => prev + emoji)}
                      className="p-2 text-2xl hover:bg-gray-100 rounded"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Button
            type="submit"
            disabled={!messageText.trim() || sending}
            className="h-11"
            aria-label="Send message"
          >
            <FiSend size={20} />
          </Button>
        </form>
      </div>
    </div>
  );
};

const MessageBubble = ({
  message,
  currentUserId,
  isFirst,
  isLast,
  showAvatar,
  onReply,
  onEdit,
  onDelete,
  onPin,
  onReaction,
  editingMessage,
  editText,
  setEditText,
  setEditingMessage,
}) => {
  const isOwn = message.sender._id === currentUserId;
  const isPinned = message.pinned;

  if (editingMessage?._id === message._id) {
    return (
      <div className="flex items-end gap-3" style={{ justifyContent: isOwn ? 'flex-end' : 'flex-start' }}>
        {!isOwn && showAvatar && (
          <Avatar src={message.sender.avatar} name={`${message.sender.firstName} ${message.sender.lastName}`} size="md" />
        )}
        <div className={cn(
          'max-w-[70%] rounded-2xl p-4',
          isOwn ? 'bg-primary text-white rounded-br-md' : 'bg-white text-gray-900 rounded-bl-md shadow-sm'
        )}>
          <textarea
            ref={el => el?.focus()}
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onEdit(message);
              }
              if (e.key === 'Escape') setEditingMessage(null);
            }}
            className="w-full bg-transparent border-none outline-none resize-none text-sm"
            rows={2}
            style={{ minHeight: '60px' }}
          />
          <div className="flex justify-end gap-2 mt-2">
            <button onClick={() => setEditingMessage(null)} className="text-xs text-gray-500 hover:text-gray-700">Cancel</button>
            <button onClick={() => onEdit(message)} className="btn btn-sm btn-primary">Save</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      id={`message-${message._id}`}
      className={cn(
        'flex gap-3',
        isOwn ? 'justify-end' : 'justify-start'
      )}
    >
      {!isOwn && showAvatar && (
        <Avatar src={message.sender.avatar} name={`${message.sender.firstName} ${message.sender.lastName}`} size="md" />
      )}
      <div className={cn(
        'relative max-w-[70%]',
        isOwn ? 'flex flex-col items-end' : 'flex flex-col items-start'
      )}>
        {isFirst && !isOwn && (
          <p className="text-xs text-gray-400 mb-1 ml-1">
            {message.sender.firstName} {message.sender.lastName}
          </p>
        )}

        <div className={cn(
          'rounded-2xl p-3 p-4',
          isOwn
            ? 'bg-primary text-white rounded-br-md'
            : 'bg-white text-gray-900 rounded-bl-md shadow-sm'
        )}>
          {message.replyTo && (
            <div className="mb-2 p-2 bg-white/20 bg-gray-100 rounded-lg text-xs">
              <p className="font-medium">{message.replyTo.sender.firstName} {message.replyTo.sender.lastName}</p>
              <p className="truncate">{message.replyTo.content}</p>
            </div>
          )}

          <div className={cn(
            message.edited ? 'relative' : ''
          )}>
            <p className="whitespace-pre-wrap">{message.content}</p>
            {message.edited && (
              <span className="text-xs opacity-60 ml-2">Edited</span>
            )}
          </div>

          {message.attachments?.length && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              {message.attachments.map((att, i) => (
                <div key={i} className="relative aspect-square rounded-lg overflow-hidden">
                  {att.mimeType?.startsWith('image/') ? (
                    <img src={att.url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-100">
                      <FiFile className="w-8 h-8 text-gray-400" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between mt-2 gap-2">
            <span className={cn('text-xs', isOwn ? 'text-white/70' : 'text-gray-400')}>
              {formatDateTime(message.createdAt)}
            </span>
            <div className="flex items-center gap-1">
              {/* Reactions */}
              {message.reactions?.length && (
                <div className="flex gap-1">
                  {message.reactions.map(r => (
                    <span
                      key={`${r.user}-${r.emoji}`}
                      className="text-sm cursor-pointer hover:scale-110 transition-transform"
                      onClick={() => onReaction(message._id, r.emoji)}
                    >
                      {r.emoji} {r.user._id === currentUserId ? '✓' : ''}
                    </span>
                  ))}
                </div>
              )}
              <button
                onClick={() => onReaction(message._id, '👍')}
                className="p-1 rounded hover:bg-white/20 hover:bg-gray-100"
                aria-label="Add reaction"
              >
                <FiStar className="w-4 h-4" />
              </button>

              {/* Message Menu */}
              <Dropdown
                trigger={
                  <button className="p-1 rounded hover:bg-white/20 hover:bg-gray-100 text-gray-400 hover:text-gray-600" aria-label="Message options">
                    <FiMoreVertical size={16} />
                  </button>
                }
                items={[
                  { label: 'Reply', icon: <FiReply size={14} />, onClick: () => onReply(message) },
                  { label: isOwn ? 'Edit' : 'Edit', icon: <FiEdit size={14} />, onClick: () => setEditingMessage(message), disabled: !isOwn },
                  { label: 'Pin', icon: <FiPin size={14} />, onClick: () => onPin(message._id, !message.pinned) },
                  { divider: true },
                  { label: 'Delete', icon: <FiTrash size={14} />, onClick: () => onDelete(message._id), danger: true },
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const formatDateTime = (date) => {
  return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export default Conversation;