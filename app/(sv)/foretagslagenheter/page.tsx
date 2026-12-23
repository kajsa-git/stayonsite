import { corporateApartmentMetadata } from '@/lib/corporate-apartments-metadata';
import CorporateApartments from '@/views/CorporateApartments';

export const metadata = corporateApartmentMetadata('sv');

export default function Page() {
  return <CorporateApartments />;
}
