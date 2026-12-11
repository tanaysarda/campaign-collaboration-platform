import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const listenersRef = useRef(new Map());

  // Initialize socket connection
  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    const newSocket = io(process.env.REACT_APP_API_URL || 'http://localhost:5000', {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('Socket connected:', newSocket.id);
      setConnected(true);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    // Message events
    newSocket.on('new_message', (data) => {
      emitToListeners('new_message', data);
    });

    newSocket.on('message_edited', (data) => {
      emitToListeners('message_edited', data);
    });

    newSocket.on('message_deleted', (data) => {
      emitToListeners('message_deleted', data);
    });

    newSocket.on('reaction_updated', (data) => {
      emitToListeners('reaction_updated', data);
    });

    newSocket.on('typing', (data) => {
      emitToListeners('typing', data);
    });

    newSocket.on('messages_read', (data) => {
      emitToListeners('messages_read', data);
    });

    newSocket.on('message_pinned', (data) => {
      emitToListeners('message_pinned', data);
    });

    // Conversation events
    newSocket.on('user_joined', (data) => {
      emitToListeners('user_joined', data);
    });

    newSocket.on('user_left', (data) => {
      emitToListeners('user_left', data);
    });

    // Notification events
    newSocket.on('notification', (data) => {
      setNotifications(prev => [data, ...prev.slice(0, 49)]);
      setUnreadCount(prev => prev + 1);
      emitToListeners('notification', data);
    });

    newSocket.on('new_application', (data) => {
      emitToListeners('new_application', data);
    });

    newSocket.on('application_update', (data) => {
      emitToListeners('application_update', data);
    });

    newSocket.on('match_notification', (data) => {
      setNotifications(prev => [data, ...prev.slice(0, 49)]);
      setUnreadCount(prev => prev + 1);
      emitToListeners('match_notification', data);
    });

    // Campaign events
    newSocket.on('campaign_update', (data) => {
      emitToListeners('campaign_update', data);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
      listenersRef.current.clear();
    };
  }, [isAuthenticated, user]);

  // Emit to all registered listeners for an event
  const emitToListeners = useCallback((event, data) => {
    const listeners = listenersRef.current.get(event);
    if (listeners) {
      listeners.forEach(callback => callback(data));
    }
  }, []);

  // Subscribe to socket events
  const subscribe = useCallback((event, callback) => {
    if (!listenersRef.current.has(event)) {
      listenersRef.current.set(event, new Set());
    }
    listenersRef.current.get(event).add(callback);

    // Return unsubscribe function
    return () => {
      const listeners = listenersRef.current.get(event);
      if (listeners) {
        listeners.delete(callback);
      }
    };
  }, []);

  // Socket actions
  const joinConversation = useCallback((conversationId) => {
    if (socket?.connected) {
      socket.emit('join_conversation', conversationId);
    }
  }, [socket]);

  const leaveConversation = useCallback((conversationId) => {
    if (socket?.connected) {
      socket.emit('leave_conversation', conversationId);
    }
  }, [socket]);

  const sendMessage = useCallback((data) => {
    if (socket?.connected) {
      socket.emit('send_message', data);
    }
  }, [socket]);

  const typingStart = useCallback((conversationId) => {
    if (socket?.connected) {
      socket.emit('typing_start', conversationId);
    }
  }, [socket]);

  const typingStop = useCallback((conversationId) => {
    if (socket?.connected) {
      socket.emit('typing_stop', conversationId);
    }
  }, [socket]);

  const markAsRead = useCallback((conversationId) => {
    if (socket?.connected) {
      socket.emit('mark_read', conversationId);
    }
  }, [socket]);

  const addReaction = useCallback((messageId, emoji) => {
    if (socket?.connected) {
      socket.emit('add_reaction', { messageId, emoji });
    }
  }, [socket]);

  const editMessage = useCallback((messageId, content) => {
    if (socket?.connected) {
      socket.emit('edit_message', { messageId, content });
    }
  }, [socket]);

  const deleteMessage = useCallback((messageId, forEveryone = false) => {
    if (socket?.connected) {
      socket.emit('delete_message', { messageId, forEveryone });
    }
  }, [socket]);

  const pinMessage = useCallback((messageId, pin) => {
    if (socket?.connected) {
      socket.emit('pin_message', { messageId, pin });
    }
  }, [socket]);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
  }, []);

  const removeNotification = useCallback((index) => {
    setNotifications(prev => prev.filter((_, i) => i !== index));
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);

  const value = {
    socket,
    connected,
    notifications,
    unreadCount,
    subscribe,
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
    clearNotifications,
    removeNotification,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};