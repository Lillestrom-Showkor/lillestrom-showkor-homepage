import { describe, expect, it } from 'vitest';

import { formatPrice, ticketInfo, ticketLink } from './tickets';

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
