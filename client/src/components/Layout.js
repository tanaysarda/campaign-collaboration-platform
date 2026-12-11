import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { formatRelativeTime, getInitials } from '../utils/helpers';
import {
  FiHome, FiUsers, FiPlus, FiSearch, FiMessageSquare,
  FiUser, FiSettings, FiLogOut, FiBell, FiMenu, FiX,
  FiGrid, FiHeart, FiDollarSign, FiTrendingUp
} from 'react-icons/fi';

const Layout = () => {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, clearNotifications, removeNotification } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage('sidebarCollapsed', false);

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: FiHome },
    { name: 'Campaigns', href: '/campaigns', icon: FiGrid },
    { name: 'Discover', href: '/campaigns/discover', icon: FiSearch },
    { name: 'My Campaigns', href: '/campaigns/my', icon: FiHeart, roles: ['sponsor'] },
    { name: 'Messages', href: '/messages', icon: FiMessageSquare, badge: unreadCount },
  ];

  const sponsorNavigation = [
    { name: 'Create Campaign', href: '/campaigns/create', icon: FiPlus },
    { name: 'Analytics', href: '/analytics', icon: FiTrendingUp, comingSoon: true },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleNotificationClick = (notification, index) => {
    removeNotification(index);
    // Navigate based on notification type
    if (notification.type === 'new_message' && notification.conversationId) {
      navigate(`/messages/${notification.conversationId}`);
    } else if (notification.type === 'match_notification' && notification.campaignId) {
      navigate(`/campaigns/${notification.campaignId}`);
    } else if (notification.type === 'new_application' && notification.campaignId) {
      navigate(`/campaigns/${notification.campaignId}`);
    } else if (notification.type === 'application_update' && notification.campaignId) {
      navigate(`/campaigns/${notification.campaignId}`);
    }
    setNotificationsOpen(false);
  };

  // Close sidebar on mobile when navigating
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, [location]);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 h-screen bg-white border-r border-gray-200 z-30 transition-all duration-300 flex flex-col',
          sidebarCollapsed ? 'w-20' : 'w-72',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        style={{ width: sidebarCollapsed ? '80px' : '280px' }}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
          {!sidebarCollapsed && (
            <NavLink to="/dashboard" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">🤝</span>
              </div>
              <span className="font-semibold text-xl text-gray-900">CampaignHub</span>
            </NavLink>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 lg:hidden"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <FiGrid size={20} /> : <FiX size={20} />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" role="navigation" aria-label="Main navigation">
          {navigation.map((item) => {
            if (item.roles && !item.roles.includes(user?.role)) return null;

            const isActive = location.pathname.startsWith(item.href);
            return (
              <NavLink
                key={item.name}
                to={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
                  'group relative',
                  isActive
                    ? 'bg-primary-bg text-primary'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                  sidebarCollapsed && 'justify-center px-2'
                )}
                aria-current={isActive ? 'page' : undefined}
                title={sidebarCollapsed ? item.name : undefined}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span className="font-medium">{item.name}</span>}
                {item.badge && !sidebarCollapsed && (
                  <span className="ml-auto px-2 py-0.5 text-xs font-medium bg-primary-bg text-primary rounded-full">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
                {item.comingSoon && !sidebarCollapsed && (
                  <span className="ml-auto px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-500 rounded-full">
                    Soon
                  </span>
                )}
              </NavLink>
            );
          })}

          {/* Divider */}
          {!sidebarCollapsed && (
            <>
              <div className="border-t border-gray-200 my-4" />
              <h3 className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Sponsor Tools
              </h3>
            </>
          )}

          {sponsorNavigation.map((item) => {
            if (user?.role !== 'sponsor') return null;

            const isActive = location.pathname.startsWith(item.href);
            return (
              <NavLink
                key={item.name}
                to={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
                  'group relative',
                  isActive
                    ? 'bg-primary-bg text-primary'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                  sidebarCollapsed && 'justify-center px-2'
                )}
                aria-current={isActive ? 'page' : undefined}
                title={sidebarCollapsed ? item.name : undefined}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span className="font-medium">{item.name}</span>}
                {item.comingSoon && !sidebarCollapsed && (
                  <span className="ml-auto px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-500 rounded-full">
                    Soon
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* User menu bottom */}
        <div className="p-3 border-t border-gray-200">
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-bg flex items-center justify-center flex-shrink-0">
                {user?.avatar ? (
                  <img src={user.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  <span className="text-primary font-semibold">
                    {getInitials(user?.firstName, user?.lastName)}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 truncate">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-gray-500 truncate capitalize">{user?.role}</p>
              </div>
              <NavLink
                to="/settings"
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                title="Settings"
              >
                <FiSettings size={18} />
              </NavLink>
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                title="Logout"
              >
                <FiLogOut size={18} />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-primary-bg flex items-center justify-center relative">
                {user?.avatar ? (
                  <img src={user.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                ) : (
                  <span className="text-primary font-semibold">
                    {getInitials(user?.firstName, user?.lastName)}
                  </span>
                )}
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-medium rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              <NavLink
                to="/settings"
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                title="Settings"
              >
                <FiSettings size={18} />
              </NavLink>
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                title="Logout"
              >
                <FiLogOut size={18} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-0">
        {/* Top header */}
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200">
          <div className="flex items-center justify-between h-16 px-4 lg:px-6">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                aria-label="Toggle menu"
              >
                <FiMenu size={24} />
              </button>
              <h1 className="text-lg font-semibold text-gray-900 lg:text-xl hidden sm:block">
                {location.pathname === '/dashboard' && 'Dashboard'}
                {location.pathname.startsWith('/campaigns') && 'Campaigns'}
                {location.pathname.startsWith('/messages') && 'Messages'}
                {location.pathname.startsWith('/profile') && 'Profile'}
                {location.pathname.startsWith('/settings') && 'Settings'}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className={cn(
                    'relative p-2 rounded-lg hover:bg-gray-100 text-gray-500',
                    unreadCount > 0 && 'text-primary'
                  )}
                  aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                >
                  <FiBell size={22} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-medium rounded-full flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden z-50 animate-slide-down">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
                      <h3 className="font-semibold text-gray-900">Notifications</h3>
                      {notifications.length > 0 && (
                        <button
                          onClick={clearNotifications}
                          className="text-sm text-primary hover:text-primary-dark"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-gray-500">
                          <FiBell className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                          <p>No notifications yet</p>
                        </div>
                      ) : (
                        notifications.map((notification, index) => (
                          <button
                            key={index}
                            onClick={() => handleNotificationClick(notification, index)}
                            className="w-full px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-0 text-left transition-colors"
                          >
                            <div className="flex items-start gap-3">
                              <div className={cn(
                                'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
                                notification.type === 'new_message' && 'bg-blue-100 text-blue-600',
                                notification.type === 'match_notification' && 'bg-green-100 text-green-600',
                                notification.type === 'new_application' && 'bg-purple-100 text-purple-600',
                                notification.type === 'application_update' && 'bg-yellow-100 text-yellow-600',
                              )}>
                                {notification.type === 'new_message' && <FiMessageSquare size={16} />}
                                {notification.type === 'match_notification' && <FiUsers size={16} />}
                                {notification.type === 'new_application' && <FiDollarSign size={16} />}
                                {notification.type === 'application_update' && <FiHeart size={16} />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-gray-900 text-sm">{notification.senderName || 'System'}</p>
                                <p className="text-sm text-gray-500 truncate">{notification.preview || notification.message}</p>
                                <p className="text-xs text-gray-400 mt-1">
                                  {formatRelativeTime(notification.timestamp)}
                                </p>
                              </div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User avatar */}
              <div className="relative">
                <button
                  className="flex items-center gap-2 p-1 rounded-lg hover:bg-gray-100"
                  aria-label="User menu"
                >
                  <div className="w-8 h-8 rounded-full bg-primary-bg flex items-center justify-center">
                    {user?.avatar ? (
                      <img src={user.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <span className="text-primary font-semibold text-sm">
                        {getInitials(user?.firstName, user?.lastName)}
                      </span>
                    )}
                  </div>
                  {!sidebarCollapsed && (
                    <span className="hidden sm:block font-medium text-gray-700">
                      {user?.firstName}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 lg:p-8 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

// Helper for conditional class names
const cn = (...classes) => classes.filter(Boolean).join(' ');

// useLocalStorage hook inline (since we can't import in this context)
function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = React.useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };

  return [storedValue, setValue];
}

export default Layout;