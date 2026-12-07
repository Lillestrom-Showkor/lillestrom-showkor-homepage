import AktueltPage, { aktueltMetadata } from 'src/components/AktueltPage';

export const metadata = aktueltMetadata(1);

export default function Page() {
  return <AktueltPage page={1} />;
}
