import { describe, it, expect } from 'vitest';
import { assetUrl } from '../assetUrl';

const PAGE = 'https://ridership.example.org/';

describe('assetUrl', () => {
  // Regression: a '/' base once produced '//metro_lines.geojson' and an empty map.
  it('emits a single slash when the app is served from the domain root', () => {
    expect(assetUrl('metro_lines.geojson', '/', PAGE)).toBe(
      'https://ridership.example.org/metro_lines.geojson',
    );
  });

  it('keeps the base path when the app is served from a subdirectory', () => {
    expect(assetUrl('metro_lines.geojson', '/app/', PAGE)).toBe(
      'https://ridership.example.org/app/metro_lines.geojson',
    );
  });

  it('supplies the trailing slash a raw base path lacks', () => {
    expect(assetUrl('metro_lines.geojson', '/app', PAGE)).toBe(
      'https://ridership.example.org/app/metro_lines.geojson',
    );
  });

  it('resolves a relative base against the page', () => {
    expect(assetUrl('metro_lines.geojson', './', PAGE)).toBe(
      'https://ridership.example.org/metro_lines.geojson',
    );
  });

  it('resolves every asset the app fetches', () => {
    expect(assetUrl('ridership.json', '/app/', PAGE)).toBe(
      'https://ridership.example.org/app/ridership.json',
    );
  });
});
