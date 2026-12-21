/**
 * Utility to conditionally join Tailwind CSS class names.
 */
export function cn(...classes) {
  return classes.flat().filter(Boolean).join(' ');
}
