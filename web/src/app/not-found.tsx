import type { Metadata } from 'next';
import '@/lost-at-sea/notfound/sank.css';
import { NotFoundClient } from './not-found/NotFoundClient';

export const metadata: Metadata = {
  title: 'RunD — Page not found',
  description: 'This page drifted away. Give it a shake and bring it back to shore, or head home.',
};

export default function NotFound() {
  return <NotFoundClient />;
}
