import { describe, expect, it } from 'vitest';

import { formatPrice, priceSummary, ticketInfo, ticketLink, ticketSummary } from './tickets';

const url = 'https://www.hoopla.no/konsert';

describe('ticketInfo', () => {
  it('says tickets are sold at the door, and online too when there is a link', () => {
    expect(ticketInfo({ ticketUrl: null, ticketSale: 'venue' })).toBe('Kjøpes på stedet');
    expect(ticketInfo({ ticketUrl: url, ticketSale: 'venue' })).toBe('Kjøpes på nett eller på stedet');
  });

  it('says when no ticket is needed, tickets are sold out, or tickets are not sold', () => {
    expect(ticketInfo({ ticketUrl: null, ticketSale: 'free' })).toBe('Ingen billett nødvendig');
    expect(ticketInfo({ ticketUrl: url, ticketSale: 'soldOut' })).toBe('Utsolgt');
    expect(ticketInfo({ ticketUrl: null, ticketSale: 'notSold' })).toBe('Selges ikke til dette arrangementet');
  });

  it('adds nothing to the ticket button, or when nothing is said about tickets', () => {
    expect(ticketInfo({ ticketUrl: url, ticketSale: null })).toBeNull();
    expect(ticketInfo({ ticketUrl: null, ticketSale: null })).toBeNull();
  });
});

describe('formatPrice', () => {
  it('writes the price in kroner, after the group if there is one', () => {
    expect(formatPrice({ group: null, amount: 250 })).toBe('250 kr');
    expect(formatPrice({ group: 'Voksne', amount: 250 })).toBe('Voksne 250 kr');
    expect(formatPrice({ group: null, amount: 1250 })).toBe('1 250 kr');
  });

  it('writes 0 as free', () => {
    expect(formatPrice({ group: null, amount: 0 })).toBe('Gratis');
    expect(formatPrice({ group: 'Barn under 16', amount: 0 })).toBe('Barn under 16 gratis');
  });
});

describe('ticketLink', () => {
  it('links to the ticket page, but not when the event is sold out', () => {
    expect(ticketLink({ ticketUrl: url, ticketSale: null })).toBe(url);
    expect(ticketLink({ ticketUrl: url, ticketSale: 'venue' })).toBe(url);
    expect(ticketLink({ ticketUrl: url, ticketSale: 'soldOut' })).toBeNull();
  });
});

describe('priceSummary', () => {
  it('says nothing when no price is given', () => {
    expect(priceSummary([])).toBeNull();
  });

  it('says «Gratis» when every price is 0', () => {
    expect(priceSummary([{ group: null, amount: 0 }])).toBe('Gratis');
    expect(
      priceSummary([
        { group: 'Voksne', amount: 0 },
        { group: 'Barn', amount: 0 },
      ]),
    ).toBe('Gratis');
  });

  it('gives the price when they are all the same', () => {
    expect(priceSummary([{ group: null, amount: 250 }])).toBe('250 kr');
    expect(
      priceSummary([
        { group: 'Voksne', amount: 100 },
        { group: 'Honnør', amount: 100 },
      ]),
    ).toBe('100 kr');
  });

  it('gives the range from the lowest to the highest price', () => {
    expect(
      priceSummary([
        { group: null, amount: 100 },
        { group: 'Barn under 16 år', amount: 0 },
        { group: 'Ledsager', amount: 0 },
      ]),
    ).toBe('0–100 kr');
    expect(
      priceSummary([
        { group: 'Barn', amount: 150 },
        { group: 'Voksne', amount: 1250 },
        { group: 'Honnør', amount: 200 },
      ]),
    ).toBe('150–1 250 kr');
  });
});

describe('ticketSummary', () => {
  const prices = [
    { group: null, amount: 100 },
    { group: 'Barn', amount: 0 },
  ];

  it('gives the prices and where tickets are sold', () => {
    expect(ticketSummary({ ticketUrl: null, ticketSale: 'venue', prices })).toBe('0–100 kr · Kjøpes på stedet');
    expect(ticketSummary({ ticketUrl: url, ticketSale: 'venue', prices })).toBe(
      '0–100 kr · Kjøpes på nett eller på stedet',
    );
  });

  it('says tickets are sold online when there is only a link', () => {
    expect(ticketSummary({ ticketUrl: url, ticketSale: null, prices })).toBe('0–100 kr · Kjøpes på nett');
    expect(ticketSummary({ ticketUrl: url, ticketSale: null, prices: [] })).toBe('Kjøpes på nett');
  });

  it('gives the prices alone when nothing is said about tickets', () => {
    expect(ticketSummary({ ticketUrl: null, ticketSale: null, prices })).toBe('0–100 kr');
  });

  it('says when no ticket is needed', () => {
    expect(ticketSummary({ ticketUrl: null, ticketSale: 'free', prices: [] })).toBe('Ingen billett nødvendig');
  });

  it('says «Utsolgt» and leaves out the prices when sold out', () => {
    expect(ticketSummary({ ticketUrl: url, ticketSale: 'soldOut', prices })).toBe('Utsolgt');
  });

  it('says nothing when tickets are not sold or nothing is given', () => {
    expect(ticketSummary({ ticketUrl: null, ticketSale: 'notSold', prices: [] })).toBeNull();
    expect(ticketSummary({ ticketUrl: null, ticketSale: null, prices: [] })).toBeNull();
  });
});
