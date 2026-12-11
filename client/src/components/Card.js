import React from 'react';
import { cn } from '../utils/helpers';

const Card = ({ children, className = '', hover = false, padding = 'default', ...props }) => {
  const paddingClasses = {
    none: '',
    sm: 'p-4',
    default: 'p-6',
    lg: 'p-8',
  };

  return (
    <div
      className={cn(
        'card',
        hover && 'hover:shadow-md transition-shadow duration-200 cursor-pointer',
        paddingClasses[padding],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

Card.Header = ({ children, className = '', action, ...props }) => (
  <div className={cn('flex items-center justify-between px-6 py-4 border-b border-gray-200', className)} {...props}>
    <div>{children}</div>
    {action && <div className="flex-shrink-0 ml-4">{action}</div>}
  </div>
);

Card.Body = ({ children, className = '', ...props }) => (
  <div className={cn('p-6', className)} {...props}>
    {children}
  </div>
);

Card.Footer = ({ children, className = '', ...props }) => (
  <div className={cn('flex items-center px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-lg', className)} {...props}>
    {children}
  </div>
);

Card.Grid = ({ children, className = '', columns = 3, gap = 6, ...props }) => (
  <div
    className={cn('grid gap-6', className)}
    style={{
      gridTemplateColumns: `repeat(${columns}, 1fr)`,
      gap: `${gap * 4}px`,
    }}
    {...props}
  >
    {children}
  </div>
);

export default Card;