import AktueltPage, { aktueltMetadata } from 'src/components/AktueltPage';
import { getPostSlugs } from 'src/lib/api';
import { pageCount } from 'src/lib/pagination';

// Page 1 is /aktuelt (/aktuelt/side/1 redirects there, see next.config.mjs), so this builds page 2 and on.
// Any other page number is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  const totalPages = pageCount(getPostSlugs().length);
  return Array.from({ length: totalPages - 1 }, (_, i) => ({ page: String(i + 2) }));
}

export async function generateMetadata({ params }: PageProps<'/aktuelt/side/[page]'>) {
  return aktueltMetadata(Number((await params).page));
}

export default async function Page({ params }: PageProps<'/aktuelt/side/[page]'>) {
  return <AktueltPage page={Number((await params).page)} />;
}
