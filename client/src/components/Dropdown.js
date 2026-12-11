import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FiChevronDown, FiX } from 'react-icons/fi';
import { cn } from '../utils/helpers';

const Dropdown = ({
  trigger,
  items,
  align = 'right',
  width = 'auto',
  className = '',
  closeOnSelect = true,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        if (triggerRef.current && !triggerRef.current.contains(e.target)) {
          setIsOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleItemClick = (item, onClose) => {
    if (item.onClick) {
      item.onClick();
    }
    if (closeOnSelect) {
      setIsOpen(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  const dropdownContent = isOpen ? (
    <div
      ref={dropdownRef}
      className={cn(
        'fixed z-50 mt-1 min-w-[160px] bg-white rounded-lg shadow-lg border border-gray-200',
        'animate-slide-down',
        align === 'right' ? 'right-0' : 'left-0',
        width !== 'auto' && `w-${width}`,
        className
      )}
      role="menu"
      onKeyDown={handleKeyDown}
    >
      <div className="py-1">
        {items.map((item, index) => {
          if (item.divider) {
            return <hr key={index} className="border-gray-200 my-1" />;
          }

          return (
            <button
              key={index}
              onClick={() => handleItemClick(item)}
              disabled={item.disabled}
              className={cn(
                'w-full px-4 py-2 text-left text-sm flex items-center gap-2',
                'hover:bg-gray-100 focus:outline-none focus:bg-gray-100',
                item.disabled && 'opacity-50 cursor-not-allowed text-gray-400',
                item.danger && 'text-red-600 hover:bg-red-50',
                item.icon && 'pl-2'
              )}
              role="menuitem"
              tabIndex={-1}
            >
              {item.icon && <span className="w-4 h-4 flex-shrink-0">{item.icon}</span>}
              <span className="flex-1">{item.label}</span>
              {item.shortcut && (
                <span className="text-xs text-gray-400 font-mono">{item.shortcut}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <div
        ref={triggerRef}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen(!isOpen);
          }
        }}
        className={cn(
          'inline-flex items-center gap-1.5',
          trigger.className
        )}
        tabIndex={0}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label={trigger['aria-label'] || 'Open menu'}
      >
        {trigger.children}
        {trigger.showArrow !== false && <FiChevronDown size={16} className={cn(isOpen && 'rotate-180')} />}
      </div>
      {createPortal(dropdownContent, document.body)}
    </div>
  );
};

const UserMenu = ({ user, onProfile, onSettings, onLogout }) => {
  return (
    <Dropdown
      trigger={
        <button className="flex items-center gap-2 p-1 rounded-lg hover:bg-gray-100" aria-label="User menu">
          <span className="w-8 h-8 rounded-full bg-primary-bg flex items-center justify-center text-primary font-semibold">
            {user?.avatar ? (
              <img src={user.avatar} alt="" className="w-full h-full rounded-full object-cover" />
            ) : (
              user?.firstName?.[0]?.toUpperCase() + user?.lastName?.[0]?.toUpperCase()
            )}
          </span>
        </button>
      }
      items={[
        { label: 'Profile', icon: <FiUser size={16} />, onClick: onProfile },
        { label: 'Settings', icon: <FiSettings size={16} />, onClick: onSettings },
        { divider: true },
        { label: 'Logout', icon: <FiLogOut size={16} />, onClick: onLogout, danger: true },
      ]}
    />
  );
};

import { FiUser, FiSettings, FiLogOut } from 'react-icons/fi';

export { Dropdown, UserMenu };