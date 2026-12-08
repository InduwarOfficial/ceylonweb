'use client';
import { usePathname } from 'next/navigation';

// A very short cross-fade each time the route changes. Opacity only, so
// fixed elements (the live-chat button, the market tape) stay put.
export default function RouteFade({ children }) {
  const pathname = usePathname();
  return (
    <div key={pathname || 'root'} className="route-fade">
      {children}
    </div>
  );
}
