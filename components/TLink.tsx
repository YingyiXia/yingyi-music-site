'use client';
import Link from 'next/link';
import { useTransition } from './Main';

/** Link that lets the current page fade out before navigating. */
export function TLink({ href, ...rest }: React.ComponentProps<typeof Link> & { href: string }) {
  const { go } = useTransition();
  return (
    <Link
      href={href}
      {...rest}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        go(href);
      }}
    />
  );
}
