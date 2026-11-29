import Link from 'next/link';
import { routes } from '@/lib/routes';

export default function NotFound() {
  return (
    <main style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh', padding: 16 }}>
      <div className="glass-panel" style={{ padding: '28px 32px', maxWidth: 420, textAlign: 'center' }}>
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>This cell is empty</h1>
        <p style={{ color: 'var(--ink-muted)', marginBottom: 16 }}>The page you are looking for is not in the apiary.</p>
        <Link href={routes.home}>Back to the apiary</Link>
      </div>
    </main>
  );
}
