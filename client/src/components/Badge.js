import React from 'react';
import { cn } from '../utils/helpers';

const Badge = ({
  children,
  variant = 'default',
  size = 'md',
  dot = false,
  className = '',
  ...props
}) => {
  const variantClasses = {
    default: 'bg-gray-100 text-gray-700',
    primary: 'bg-primary-bg text-primary-dark',
    success: 'bg-green-100 text-green-800',
    warning: 'bg-yellow-100 text-yellow-800',
    error: 'bg-red-100 text-red-800',
    info: 'bg-blue-100 text-blue-800',
    purple: 'bg-purple-100 text-purple-800',
    pink: 'bg-pink-100 text-pink-800',
    outline: 'bg-transparent border border-gray-300 text-gray-700',
    outlinePrimary: 'bg-transparent border border-primary text-primary',
  };

  const sizeClasses = {
    xs: 'px-1.5 py-0.5 text-xs gap-0.5',
    sm: 'px-2 py-0.5 text-xs gap-1',
    md: 'px-2.5 py-1 text-sm gap-1',
    lg: 'px-3 py-1 text-base gap-1.5',
  };

  const dotColors = {
    default: 'bg-gray-400',
    primary: 'bg-primary',
    success: 'bg-success',
    warning: 'bg-warning',
    error: 'bg-error',
    info: 'bg-blue-500',
    purple: 'bg-purple-500',
    pink: 'bg-pink-500',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-full',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full flex-shrink-0',
            dotColors[variant]
          )}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
};

const StatusBadge = ({ status, size = 'md', className = '', ...props }) => {
  const statusConfig = {
    draft: { label: 'Draft', variant: 'default' },
    published: { label: 'Published', variant: 'info' },
    active: { label: 'Active', variant: 'success' },
    paused: { label: 'Paused', variant: 'warning' },
    completed: { label: 'Completed', variant: 'purple' },
    cancelled: { label: 'Cancelled', variant: 'error' },
    pending: { label: 'Pending', variant: 'warning' },
    reviewing: { label: 'Reviewing', variant: 'info' },
    shortlisted: { label: 'Shortlisted', variant: 'purple' },
    accepted: { label: 'Accepted', variant: 'success' },
    rejected: { label: 'Rejected', variant: 'error' },
    withdrawn: { label: 'Withdrawn', variant: 'default' },
    matched: { label: 'Matched', variant: 'primary' },
    contracted: { label: 'Contracted', variant: 'purple' },
  };

  const config = statusConfig[status] || { label: status, variant: 'default' };

  return (
    <Badge
      variant={config.variant}
      size={size}
      className={className}
      {...props}
    >
      {config.label}
    </Badge>
  );
};

export { Badge, StatusBadge };