import React from 'react';
import Image from 'next/image';

import flowerOrange from 'public/images/events/flower-orange.svg';
import flowerPink from 'public/images/events/flower-pink.svg';
import flowerBlue from 'public/images/events/flower-blue.svg';
// «Grønn» in the brand files: the lime colour src/styles/abstracts/_colors.scss calls yellow.
import flowerGreen from 'public/images/events/flower-green.svg';

// The pale yellow (Gul) flower is left out, as it barely shows on white.
const flowers = [flowerOrange, flowerPink, flowerBlue, flowerGreen];

type Props = {
  /**
   * The event's place among all events by start, past ones included and shows of the same event counted once
   * (see groupShows), so neighbours get different colours.
   */
  index: number;
  className?: string;
};

/** The flower from the logo in a brand colour, for an event. Decorative: the text says what the event is. */
const EventArt = ({ index, className }: Props) => (
  <Image className={className} src={flowers[index % flowers.length]} alt="" />
);

export default EventArt;
