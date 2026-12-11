import { formatDistanceToNow, format, parseISO } from 'date-fns';

/**
 * Format date to relative time (e.g., "2 hours ago")
 */
export const formatRelativeTime = (date) => {
  if (!date) return '';
  try {
    return formatDistanceToNow(parseISO(date), { addSuffix: true });
  } catch {
    return '';
  }
};

/**
 * Format date to readable string
 */
export const formatDate = (date, pattern = 'MMM d, yyyy') => {
  if (!date) return '';
  try {
    return format(parseISO(date), pattern);
  } catch {
    return '';
  }
};

/**
 * Format date and time
 */
export const formatDateTime = (date) => {
  return formatDate(date, 'MMM d, yyyy h:mm a');
};

/**
 * Format number with commas
 */
export const formatNumber = (num) => {
  if (num === null || num === undefined) return '0';
  return new Intl.NumberFormat().format(num);
};

/**
 * Format compact number (e.g., 1.2K, 1.5M)
 */
export const formatCompactNumber = (num) => {
  if (num === null || num === undefined) return '0';
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    compactDisplay: 'short',
  }).format(num);
};

/**
 * Format currency
 */
export const formatCurrency = (amount, currency = 'USD') => {
  if (amount === null || amount === undefined) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

/**
 * Get initials from name
 */
export const getInitials = (firstName, lastName) => {
  const first = firstName?.charAt(0)?.toUpperCase() || '';
  const last = lastName?.charAt(0)?.toUpperCase() || '';
  return first + last;
};

/**
 * Truncate text
 */
export const truncate = (text, length = 100) => {
  if (!text) return '';
  if (text.length <= length) return text;
  return text.slice(0, length).trim() + '...';
};

/**
 * Generate random ID
 */
export const generateId = () => {
  return Math.random().toString(36).substring(2, 15);
};

/**
 * Class names utility
 */
export const cn = (...classes) => {
  return classes.filter(Boolean).join(' ');
};

/**
 * Sleep utility
 */
export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Debounce function
 */
export const debounce = (fn, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
};

/**
 * Format file size
 */
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Validate email
 */
export const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

/**
 * Validate URL
 */
export const isValidUrl = (url) => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

/**
 * Get color for status
 */
export const getStatusColor = (status) => {
  const colors = {
    draft: 'gray',
    published: 'blue',
    active: 'green',
    paused: 'yellow',
    completed: 'purple',
    cancelled: 'red',
    pending: 'yellow',
    reviewing: 'blue',
    shortlisted: 'purple',
    accepted: 'green',
    rejected: 'red',
    withdrawn: 'gray',
    matched: 'blue',
    contracted: 'purple',
  };
  return colors[status] || 'gray';
};

/**
 * Get status label
 */
export const getStatusLabel = (status) => {
  const labels = {
    draft: 'Draft',
    published: 'Published',
    active: 'Active',
    paused: 'Paused',
    completed: 'Completed',
    cancelled: 'Cancelled',
    pending: 'Pending',
    reviewing: 'Reviewing',
    shortlisted: 'Shortlisted',
    accepted: 'Accepted',
    rejected: 'Rejected',
    withdrawn: 'Withdrawn',
    matched: 'Matched',
    contracted: 'Contracted',
  };
  return labels[status] || status;
};

/**
 * Get platform icon
 */
export const getPlatformIcon = (platform) => {
  const icons = {
    Instagram: '📷',
    YouTube: '▶️',
    TikTok: '🎵',
    Twitter: '🐦',
    LinkedIn: '💼',
    Blog: '📝',
    Podcast: '🎙️',
  };
  return icons[platform] || '🌐';
};

/**
 * Calculate engagement rate
 */
export const calculateEngagementRate = (likes, comments, shares, saves, followers) => {
  if (!followers || followers === 0) return 0;
  const engagement = (likes || 0) + (comments || 0) + (shares || 0) + (saves || 0);
  return ((engagement / followers) * 100).toFixed(2);
};

/**
 * Sort array by key
 */
export const sortBy = (array, key, order = 'asc') => {
  return [...array].sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    if (aVal < bVal) return order === 'asc' ? -1 : 1;
    if (aVal > bVal) return order === 'asc' ? 1 : -1;
    return 0;
  });
};

/**
 * Group array by key
 */
export const groupBy = (array, key) => {
  return array.reduce((result, item) => {
    const group = item[key];
    if (!result[group]) result[group] = [];
    result[group].push(item);
    return result;
  }, {});
};

/**
 * Unique array by key
 */
export const uniqueBy = (array, key) => {
  const seen = new Set();
  return array.filter(item => {
    const val = item[key];
    if (seen.has(val)) return false;
    seen.add(val);
    return true;
  });
};