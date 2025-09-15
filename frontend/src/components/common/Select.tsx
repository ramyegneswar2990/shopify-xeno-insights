import { SelectHTMLAttributes, forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';

type SelectSize = 'sm' | 'default' | 'lg';

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'className' | 'id'> {
  label?: string;
  error?: string;
  description?: string;
  size?: SelectSize;
  fullWidth?: boolean;
  options: Array<{ value: string; label: string }>;
  className?: string;
  id?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className = '',
      label,
      error,
      description,
      size = 'default',
      fullWidth = false,
      options,
      id,
      ...props
    },
    ref
  ) => {
    const baseStyles = 'flex h-10 w-full appearance-none rounded-md border border-input bg-background pl-3 pr-8 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
    
    const sizes = {
      sm: 'h-8 px-2 py-1 text-xs',
      default: 'h-10 px-3 py-2 text-sm',
      lg: 'h-12 px-4 py-3 text-base',
    };

    const width = fullWidth ? 'w-full' : '';

    const selectElement = (
      <div className={`relative ${width}`}>
        <select
          ref={ref}
          id={id}
          className={`${baseStyles} ${sizes[size]} ${error ? 'border-destructive focus:ring-destructive' : 'border-input'} ${className} ${width}`}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </div>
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
          {selectElement}
          {error ? (
            <p className="text-sm font-medium text-destructive">{error}</p>
          ) : description ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
      );
    }

    return selectElement;
  }
);

Select.displayName = 'Select';
