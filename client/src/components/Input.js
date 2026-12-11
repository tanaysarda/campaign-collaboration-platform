import React, { forwardRef, useId } from 'react';
import { cn } from '../utils/helpers';

const Input = forwardRef(
  ({
    label,
    error,
    helperText,
    leftIcon,
    rightIcon,
    className = '',
    inputClassName = '',
    id: providedId,
    ...props
  }, ref) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const errorId = `${id}-error`;
    const helperId = `${id}-helper`;
    const hasError = !!error;
    const describedBy = [hasError && errorId, helperText && helperId].filter(Boolean).join(' ') || undefined;

    return (
      <div className={cn('w-full', className)}>
        {label && (
          <label htmlFor={id} className="label">
            {label}
            {props.required && <span className="text-error ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={id}
            className={cn(
              'input w-full',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              hasError && 'input-error',
              inputClassName
            )}
            aria-invalid={hasError}
            aria-describedby={describedBy}
            {...props}
          />
          {rightIcon && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-400">
              {rightIcon}
            </div>
          )}
          {props.type === 'password' && (
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
              aria-label="Toggle password visibility"
              onClick={(e) => {
                e.preventDefault();
                const input = document.getElementById(id);
                if (input) {
                  input.type = input.type === 'password' ? 'text' : 'password';
                }
              }}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </button>
          )}
        }
        </div>
        {hasError && (
          <p id={errorId} className="error-text" role="alert">
            {error}
          </p>
        )}
        {helperText && !hasError && (
          <p id={helperId} className="help-text">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

const Textarea = forwardRef(
  ({
    label,
    error,
    helperText,
    className = '',
    textareaClassName = '',
    id: providedId,
    rows = 4,
    ...props
  }, ref) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const errorId = `${id}-error`;
    const helperId = `${id}-helper`;
    const hasError = !!error;
    const describedBy = [hasError && errorId, helperText && helperId].filter(Boolean).join(' ') || undefined;

    return (
      <div className={cn('w-full', className)}>
        {label && (
          <label htmlFor={id} className="label">
            {label}
            {props.required && <span className="text-error ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          className={cn(
            'input w-full resize-y min-h-[100px]',
            hasError && 'input-error',
            textareaClassName
          )}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          {...props}
        />
        {hasError && (
          <p id={errorId} className="error-text" role="alert">
            {error}
          </p>
        )}
        {helperText && !hasError && (
          <p id={helperId} className="help-text">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

const Select = forwardRef(
  ({
    label,
    error,
    helperText,
    options = [],
    placeholder = 'Select an option',
    className = '',
    selectClassName = '',
    id: providedId,
    ...props
  }, ref) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const errorId = `${id}-error`;
    const helperId = `${id}-helper`;
    const hasError = !!error;
    const describedBy = [hasError && errorId, helperText && helperId].filter(Boolean).join(' ') || undefined;

    return (
      <div className={cn('w-full', className)}>
        {label && (
          <label htmlFor={id} className="label">
            {label}
            {props.required && <span className="text-error ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={id}
            className={cn(
              'input w-full appearance-none bg-white',
              hasError && 'input-error',
              'pr-10',
              selectClassName
            )}
            aria-invalid={hasError}
            aria-describedby={describedBy}
            {...props}
          >
            <option value="" disabled>{placeholder}</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-400">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
        {hasError && (
          <p id={errorId} className="error-text" role="alert">
            {error}
          </p>
        )}
        {helperText && !hasError && (
          <p id={helperId} className="help-text">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';

export { Input, Textarea, Select };