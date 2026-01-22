import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', size = 'md', disabled, children, ...props }, ref) => {
    const baseStyles = 'font-medium uppercase tracking-wide transition-colors border disabled:opacity-50 disabled:cursor-not-allowed';

    const variantStyles = {
      primary: 'bg-slate-950 text-emerald-500 border-emerald-500 hover:bg-emerald-500/10',
      secondary: 'bg-slate-950 text-slate-50 border-slate-800 hover:bg-slate-800',
      danger: 'bg-slate-950 text-rose-600 border-rose-600 hover:bg-rose-600/10',
      ghost: 'bg-transparent text-slate-400 border-transparent hover:text-slate-50 hover:bg-slate-800/50',
    };

    const sizeStyles = {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-4 py-2 text-sm',
      lg: 'px-6 py-3 text-base',
    };

    return (
      <button
        ref={ref}
        className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        disabled={disabled}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
