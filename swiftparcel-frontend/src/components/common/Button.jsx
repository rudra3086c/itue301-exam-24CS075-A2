import { forwardRef } from 'react';
import LoadingSpinner from './LoadingSpinner';
import styles from './Button.module.css';

const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    className = '',
    type = 'button',
    disabled,
    ...props
  },
  ref
) {
  const classes = [styles.button, styles[variant], styles[size], className]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <LoadingSpinner size="sm" label="Working" />}
      <span>{children}</span>
    </button>
  );
});

export default Button;
