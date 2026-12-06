import { describe, expect, it } from 'vitest';

import { formatPlace } from './eventPlace';

const place = { location: 'Skårer kirke', address: null, postalCode: null, city: null };

describe('formatPlace', () => {
  it('gives the place, street, postal code and city once each', () => {
    expect(formatPlace({ ...place, address: 'Løkenåsveien 35', postalCode: '1473', city: 'Lørenskog' })).toBe(
      'Skårer kirke, Løkenåsveien 35, 1473 Lørenskog',
    );
  });

  it('gives only the place without the optional fields', () => {
    expect(formatPlace(place)).toBe('Skårer kirke');
  });

  it('gives the city without a postal code or street', () => {
    expect(formatPlace({ ...place, city: 'Lørenskog' })).toBe('Skårer kirke, Lørenskog');
  });

  it('writes Lillestrøm after a postal code without a city', () => {
    expect(formatPlace({ ...place, address: 'Storgata 1', postalCode: '2000' })).toBe(
      'Skårer kirke, Storgata 1, 2000 Lillestrøm',
    );
  });
});
