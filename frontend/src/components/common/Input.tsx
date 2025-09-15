import { InputHTMLAttributes, forwardRef } from 'react';

type InputSize = 'sm' | 'default' | 'lg';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  error?: string;
  description?: string;
  size?: InputSize;
  fullWidth?: boolean;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className = '',
      label,
      error,
      description,
      size = 'default',
      fullWidth = false,
      startIcon,
      endIcon,
      id,
      ...props
    },
    ref
  ) => {
    const baseStyles = 'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
    
    const sizes = {
      sm: 'h-8 px-2 py-1 text-xs',
      default: 'h-10 px-3 py-2 text-sm',
      lg: 'h-12 px-4 py-3 text-base',
    };

    const width = fullWidth ? 'w-full' : '';
    const hasIcon = startIcon || endIcon;

    const inputElement = (
      <div className={`relative ${width}`}>
        {startIcon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            {startIcon}
          </div>
        )}
        <input
          ref={ref}
          id={id}
          className={`${baseStyles} ${sizes[size]} ${hasIcon ? (startIcon ? 'pl-10' : 'pr-10') : ''} ${error ? 'border-destructive focus-visible:ring-destructive' : 'border-input'} ${className} ${width}`}
          {...props}
        />
        {endIcon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            {endIcon}
          </div>
        )}
      </div>
    );

    if (label || description || error) {
      return (
        <div className={`space-y-1.5 ${width}`}>
          {label && (
            <label htmlFor={id} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
              {label}
            </label>
          )}
          {inputElement}
          {error ? (
            <p className="text-sm font-medium text-destructive">{error}</p>
          ) : description ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
      );
    }

    return inputElement;
  }
);

Input.displayName = 'Input';
