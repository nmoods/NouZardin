// JSON-LD builders shared by pages.
import { BUSINESS } from '../config';

export const localBusiness = (site: URL | undefined) => ({
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: BUSINESS.name,
  url: site?.href,
  image: new URL('/og-default.png', site).href,
  telephone: BUSINESS.phoneDisplay,
  openingHours: BUSINESS.hours,
  address: { '@type': 'PostalAddress', addressCountry: 'MU' },
  areaServed: { '@type': 'Country', name: 'Mauritius' },
  currenciesAccepted: 'MUR',
  paymentAccepted: 'Cash, Juice',
});

export const breadcrumbList = (site: URL | undefined, items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: new URL(item.path, site).href,
  })),
});
