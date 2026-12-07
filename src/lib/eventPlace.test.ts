import { describe, expect, it } from 'vitest';

import { formatPlace, formatPlaces } from './eventPlace';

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

describe('formatPlaces', () => {
  const church = { ...place, address: 'Løkenåsveien 35', postalCode: '1473', city: 'Lørenskog' };

  it('gives the whole place when every show is at the same', () => {
    expect(formatPlaces([church, { ...church }])).toBe('Skårer kirke, Løkenåsveien 35, 1473 Lørenskog');
  });

  it('gives the names of the places, once each, when they differ', () => {
    const hall = { ...place, location: 'Kulturhuset' };
    expect(formatPlaces([church, church, hall])).toBe('Skårer kirke og Kulturhuset');
    expect(formatPlaces([church, hall, { ...place, location: 'Torvet' }])).toBe('Skårer kirke, Kulturhuset og Torvet');
  });

  it('says «Flere steder» for more than three places', () => {
    const others = ['Kulturhuset', 'Torvet', 'Biblioteket'].map((location) => ({ ...place, location }));
    expect(formatPlaces([church, ...others])).toBe('Flere steder');
  });
});
