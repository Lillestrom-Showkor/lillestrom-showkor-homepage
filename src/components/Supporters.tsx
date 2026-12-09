import NewTabLink from 'src/components/NewTabLink';
import type { Supporter } from 'src/types/event';

import style from 'src/styles/components/Supporters.module.scss';

/** A supporter's logo on a white tile, or its name when it has none. */
function SupporterMark({ name, logo }: Pick<Supporter, 'name' | 'logo'>) {
  if (logo === null) return <span className={style.name}>{name}</span>;
  return (
    <span className={style.tile}>
      {/* A plain img, as logos are often SVG and are shown at a fixed height whatever their size. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={style.logo} src={logo} alt={name} loading="lazy" />
    </span>
  );
}

/**
 * «Med støtte fra» and the event's supporters, at the bottom of the facts on its page: each its logo or name,
 * linking to its website if it has one. Nothing when the event has none.
 */
const Supporters = ({ supporters }: { supporters: Supporter[] }) => {
  if (supporters.length === 0) return null;
  return (
    <div className={style.supporters}>
      <p className={style.label} id="supporters">
        Med støtte fra
      </p>
      <ul aria-labelledby="supporters">
        {supporters.map(({ name, logo, url }) => (
          <li key={name}>
            {url !== null ? (
              <NewTabLink href={url} className={style.link}>
                <SupporterMark name={name} logo={logo} />
              </NewTabLink>
            ) : (
              <SupporterMark name={name} logo={logo} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Supporters;
