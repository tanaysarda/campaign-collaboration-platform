import React from 'react';
import { cn, getInitials } from '../utils/helpers';

const Avatar = ({
  src,
  alt,
  name,
  firstName,
  lastName,
  size = 'md',
  shape = 'circle',
  status,
  className = '',
  ...props
}) => {
  const sizeClasses = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
    '2xl': 'w-24 h-24 text-xl',
  };

  const shapeClasses = {
    circle: 'rounded-full',
    square: 'rounded-lg',
    rounded: 'rounded-xl',
  };

  const statusSizeClasses = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3',
    xl: 'w-4 h-4',
    '2xl': 'w-5 h-5',
  };

  const statusColors = {
    online: 'bg-success',
    offline: 'bg-gray-400',
    busy: 'bg-error',
    away: 'bg-warning',
  };

  const initials = name || getInitials(firstName, lastName);

  return (
    <div className={cn('relative inline-flex', className)} {...props}>
      {src ? (
        <img
          src={src}
          alt={alt || initials}
          className={cn(
            'object-cover',
            sizeClasses[size],
            shapeClasses[shape]
          )}
        />
      ) : (
        <div
          className={cn(
            'bg-primary-bg text-primary font-semibold flex items-center justify-center',
            sizeClasses[size],
            shapeClasses[shape]
          )}
          aria-label={initials}
        >
          {initials}
        </div>
      )}
      {status && (
        <span
          className={cn(
            'absolute bottom-0 right-0 border-2 border-white',
            statusSizeClasses[size],
            'rounded-full',
            statusColors[status] || 'bg-gray-400'
          )}
          aria-label={status}
        />
      )}
    </div>
  );
};

const AvatarGroup = ({
  avatars = [],
  max = 5,
  size = 'md',
  className = '',
  ...props
}) => {
  const sizeClasses = {
    xs: '-ml-1',
    sm: '-ml-1.5',
    md: '-ml-2',
    lg: '-ml-3',
    xl: '-ml-4',
    '2xl': '-ml-5',
  };

  const visibleAvatars = avatars.slice(0, max);
  const remainingCount = avatars.length - max;

  return (
    <div className={cn('flex', className)} {...props}>
      {visibleAvatars.map((avatar, index) => (
        <Avatar
          key={avatar.id || index}
          {...avatar}
          size={size}
          className={cn(
            index > 0 && sizeClasses[size],
            'border-2 border-white'
          )}
        />
      ))}
      {remainingCount > 0 && (
        <div
          className={cn(
            'flex items-center justify-center bg-gray-100 text-gray-600 font-medium border-2 border-white',
            sizeClasses[size],
            'rounded-full'
          )}
          style={{
            width: size === 'xs' ? '24px' : size === 'sm' ? '32px' : size === 'md' ? '40px' : size === 'lg' ? '48px' : '64px',
            height: size === 'xs' ? '24px' : size === 'sm' ? '32px' : size === 'md' ? '40px' : size === 'lg' ? '48px' : '64px',
          }}
        >
          +{remainingCount}
        </div>
      )}
    </div>
  );
};

export { Avatar, AvatarGroup };