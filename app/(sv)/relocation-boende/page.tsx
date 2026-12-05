import { relocationMetadata } from '@/lib/relocation-metadata';
import RelocationBoende from '@/views/RelocationBoende';

export const metadata = relocationMetadata('sv');

export default function Page() {
  return <RelocationBoende />;
}
