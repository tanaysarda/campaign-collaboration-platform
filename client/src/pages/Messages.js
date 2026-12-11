import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { messageAPI, userAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Card, Button, Avatar, Badge, Input, Loading, Skeleton, Modal } from '../components';
import { formatRelativeTime, getInitials, cn } from '../utils/helpers';
import {
  FiMessageSquare, FiSearch, FiPlus, FiArrowLeft, FiUsers,
  FiX, FiChevronRight, FiBell, FiBellOff
} from 'react-icons/fi';

const Messages = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { conversations, unreadCount, subscribe, joinConversation, leaveConversation, getUnreadCount } = useSocket();
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        setLoading(true);
        const response = await messageAPI.getConversations();
        // conversations would be set via socket, but we fetch initial data
      } catch (err) {
        console.error('Failed to fetch conversations:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchConversations();
    getUnreadCount();
  }, [getUnreadCount]);

  // Subscribe to socket events
  useEffect(() => {
    const unsubNewMessage = subscribe('new_message', (data) => {
      // Update conversations list with new message
    });
    const unsubNotif = subscribe('notification', () => {
      getUnreadCount();
    });
    return () => {
      unsubNewMessage();
      unsubNotif();
    };
  }, [subscribe, getUnreadCount]);

  const handleUserSearch = async (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (query.length >= 2) {
      setSearching(true);
      try {
        const response = await userAPI.search({ q: query, limit: 10 });
        setSearchResults(response.data.users);
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setSearching(false);
      }
    } else {
      setSearchResults([]);
    }
  };

  const startConversation = async (userId) => {
    try {
      const response = await messageAPI.createConversation({ participantId: userId });
      setShowNewChat(false);
      setSearchQuery('');
      setSearchResults([]);
      navigate(`/messages/${response.data.conversation._id}`);
    } catch (err) {
      console.error('Failed to start conversation:', err);
    }
  };

  const filteredConversations = conversations.filter(conv => {
    if (!searchQuery) return true;
    const otherUser = conv.participants.find(p => p.user._id !== user._id)?.user;
    return otherUser && (
      `${otherUser.firstName} ${otherUser.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      otherUser.username?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="h-[calc(100vh-200px)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
        <Button onClick={() => setShowNewChat(true)} leftIcon={<FiPlus size={18} />}>
          New Message
        </Button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search conversations..."
          className="input pl-10"
        />
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} variant="card" />
            ))}
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 py-12">
            <FiMessageSquare className="w-16 h-16 mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">No conversations yet</h3>
            <p className="mb-4">Start a conversation with a sponsor or influencer</p>
            <Button onClick={() => setShowNewChat(true)} leftIcon={<FiPlus size={18} />}>
              New Message
            </Button>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredConversations.map(conv => (
              <ConversationItem
                key={conv._id}
                conversation={conv}
                currentUserId={user._id}
                onClick={() => navigate(`/messages/${conv._id}`)}
              />
            ))}
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      <Modal
        isOpen={showNewChat}
        onClose={() => { setShowNewChat(false); setSearchQuery(''); setSearchResults([]); }}
        title="New Message"
        size="lg"
      >
        <div className="space-y-4">
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleUserSearch}
              placeholder="Search users..."
              className="input pl-10"
              autoFocus
            />
          </div>
          {searching ? (
            <div className="flex justify-center py-8">
              <Loading />
            </div>
          ) : searchResults.length === 0 && searchQuery.length >= 2 ? (
            <p className="text-center text-gray-500 py-8">No users found</p>
          ) : (
            <div className="max-h-64 overflow-y-auto space-y-1">
              {searchResults.map(u => (
                <button
                  key={u._id}
                  onClick={() => startConversation(u._id)}
                  className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Avatar src={u.avatar} name={`${u.firstName} ${u.lastName}`} size="md" />
                  <div className="flex-1 text-left">
                    <p className="font-medium text-gray-900">{u.firstName} {u.lastName}</p>
                    <p className="text-sm text-gray-500">@{u.username} • {u.role}</p>
                  </div>
                  <FiChevronRight className="text-gray-400" />
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

const ConversationItem = ({ conversation, currentUserId, onClick }) => {
  const otherParticipant = conversation.participants.find(p => p.user._id !== currentUserId);
  const otherUser = otherParticipant?.user;
  const lastMessage = conversation.lastMessage;
  const unreadCount = otherParticipant?.unreadCount || 0;

  return (
    <Link to={`/messages/${conversation._id}`} onClick={onClick} className="block">
      <div className="p-4 hover:bg-gray-50 border-b border-gray-100 transition-colors">
        <div className="flex items-start gap-4">
          <div className="relative flex-shrink-0">
            <Avatar src={otherUser?.avatar} name={`${otherUser?.firstName} ${otherUser?.lastName}`} size="lg" />
            {otherUser?.verification?.isVerified && (
              <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 text-white text-xs font-medium rounded-full flex items-center justify-center">
                <FiCheck className="w-3 h-3" />
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold text-gray-900 truncate">
                  {otherUser?.firstName} {otherUser?.lastName}
                </h3>
                <p className="text-sm text-gray-500 truncate">@{otherUser?.username}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                {lastMessage?.createdAt && (
                  <span className="text-xs text-gray-400 whitespace-nowrap">
                    {formatRelativeTime(lastMessage.createdAt)}
                  </span>
                )}
                {unreadCount > 0 && (
                  <span className="w-5 h-5 bg-primary text-white text-xs font-medium rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
            </div>
            {lastMessage && (
              <p className="text-sm text-gray-500 truncate mt-1 flex items-center gap-2">
                {lastMessage.sender._id !== currentUserId && (
                  <FiMessageSquare className="w-3 h-3 text-primary flex-shrink-0" />
                )}
                {lastMessage.type === 'image' ? '📷 Image' : lastMessage.type === 'file' ? '📎 File' : lastMessage.content}
              </p>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default Messages;