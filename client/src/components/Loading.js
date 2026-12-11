import React from 'react';

const Loading = ({ fullscreen = false, size = 'md', text = 'Loading...' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  const containerClasses = fullscreen
    ? 'fixed inset-0 flex items-center justify-center bg-white z-50'
    : 'flex items-center justify-center';

  return (
    <div className={containerClasses} role="status" aria-live="polite" aria-label={text}>
      <div className="flex flex-col items-center gap-3">
        <div
          className={cn(
            'rounded-full border-primary border-t-transparent animate-spin',
            sizeClasses[size]
          )}
        />
        {text && !fullscreen && <span className="text-sm text-gray-500">{text}</span>}
        {fullscreen && <span className="text-lg text-gray-600">{text}</span>}
      </div>
    </div>
  );
};

const Skeleton = ({ className = '', variant = 'text', width = '100%', height, count = 1 }) => {
  const baseStyles = 'bg-gray-200 rounded animate-pulse';
  const variantStyles = {
    text: 'h-4',
    title: 'h-6 w-3/4',
    avatar: 'rounded-full',
    card: 'rounded-lg',
    button: 'h-10 rounded-lg',
    image: 'rounded-lg',
  };

  const items = Array.from({ length: count }, (_, i) => (
    <div
      key={i}
      className={cn(baseStyles, variantStyles[variant], className)}
      style={{ width, height: height || (variant === 'avatar' ? width : undefined) }}
    />
  ));

  return <div className="space-y-3">{items}</div>;
};

const CardSkeleton = () => (
  <div className="card animate-pulse">
    <div className="h-48 bg-gray-200 rounded-t-lg" />
    <div className="p-6 space-y-4">
      <div className="h-6 bg-gray-200 rounded w-3/4" />
      <div className="h-4 bg-gray-200 rounded w-1/2" />
      <div className="h-4 bg-gray-200 rounded w-1/3" />
      <div className="flex gap-2">
        <div className="h-8 bg-gray-200 rounded flex-1" />
        <div className="h-8 bg-gray-200 rounded flex-1" />
      </div>
    </div>
  </div>
);

const TableSkeleton = ({ rows = 5, columns = 4 }) => (
  <div className="card animate-pulse">
    <div className="p-6">
      {/* Header */}
      <div className="flex gap-4 mb-4">
        {Array.from({ length: columns }, (_, i) => (
          <div key={i} className="h-5 bg-gray-200 rounded flex-1" style={{ width: i === 0 ? '40%' : '20%' }} />
        ))}
      </div>
      {/* Rows */}
      <div className="space-y-3">
        {Array.from({ length: rows }, (_, row) => (
          <div key={row} className="flex gap-4">
            {Array.from({ length: columns }, (_, col) => (
              <div key={col} className="h-10 bg-gray-200 rounded flex-1" style={{ width: col === 0 ? '40%' : '20%' }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  </div>
);

const ListSkeleton = ({ count = 5 }) => (
  <div className="space-y-3">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex items-center gap-4 p-4 bg-white rounded-lg border border-gray-200 animate-pulse">
        <div className="w-12 h-12 rounded-full bg-gray-200" />
        <div className="flex-1 space-y-2">
          <div className="h-5 bg-gray-200 rounded w-1/3" />
          <div className="h-4 bg-gray-200 rounded w-1/2" />
        </div>
        <div className="h-10 w-24 bg-gray-200 rounded" />
      </div>
    ))}
  </div>
);

const cn = (...classes) => classes.filter(Boolean).join(' ');

export { Loading, Skeleton, CardSkeleton, TableSkeleton, ListSkeleton };