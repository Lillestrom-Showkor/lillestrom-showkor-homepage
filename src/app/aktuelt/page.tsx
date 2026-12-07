import AktueltPage, { aktueltMetadata } from './AktueltPage';

export const metadata = aktueltMetadata(1);

export default function Page() {
  return <AktueltPage page={1} />;
}
