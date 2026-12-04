import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '../../lib/cn';

const VARIANT_CLASSES = {
  primary:
    'bg-navy text-white hover:bg-navy-light border border-navy shadow-subtle',
  accent:
    'bg-saffron text-navy hover:bg-saffron-hover border border-saffron font-semibold shadow-subtle',
  outline:
    'border border-navy/30 text-navy bg-white hover:border-navy hover:bg-lightgrey',
  'outline-light':
    'border border-white/50 text-white bg-transparent hover:bg-white hover:text-navy',
  ghost: 'text-navy hover:bg-lightgrey bg-transparent border border-transparent',
};

const SIZE_CLASSES = {
  sm: 'px-4 py-2 text-sm rounded-md gap-1.5',
  md: 'px-5 py-2.5 text-sm md:text-[15px] rounded-md gap-2',
  lg: 'px-6 py-3 text-sm md:text-base rounded-md gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  to,
  href,
  withArrow = false,
  className = '',
  disabled = false,
  type = 'button',
  ...props
}) {
  const baseClasses = cn(
    'group inline-flex items-center justify-center font-semibold tracking-tight transition-colors duration-200 cursor-pointer',
    'disabled:opacity-55 disabled:pointer-events-none',
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    className
  );

  const content = (
    <>
      <span>{children}</span>
      {withArrow && (
        <ArrowRight
          className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      )}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={baseClasses} {...props}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={baseClasses} {...props}>
        {content}
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      className={baseClasses}
      {...props}
    >
      {content}
    </button>
  );
}
