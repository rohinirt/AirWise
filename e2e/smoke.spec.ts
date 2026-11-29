import { expect, test } from '@playwright/test';

const station = {
  station: 'Hyderabad Central Monitoring Station', city: 'Hyderabad', state: 'Telangana',
  updated: '2026-11-29T10:00:00+05:30', stale: false, lat: 17.385, lon: 78.487,
  aqi: 120, category: 'Moderate', primary: 'PM2.5', pollutants: 4,
  values: { pm25: 70, pm10: 110, no2: 25, o3: 40 }, distKm: 1.2,
};
const fixture = {
  lat: 17.385, lon: 78.487, city: 'Hyderabad', station, stations: [station],
  source: 'Central Pollution Control Board (CPCB), via data.gov.in', kind: 'cpcb-station', fetchedAt: new Date().toISOString(),
  now: { time: station.updated, naqi: 120, pm2_5: 70, pm10: 110, nitrogen_dioxide: 25, ozone: 40, sulphur_dioxide: null, carbon_monoxide: null, ammonia: null, primary: 'PM2.5' },
  weather: { temperature_2m: 26, relative_humidity_2m: 50, wind_speed_10m: 8, wind_direction_10m: 90 },
};

test.beforeEach(async ({ page }) => {
  await page.route('**/api/air*', (r) => r.fulfill({ json: fixture }));
  await page.route('**/api/stations*', (r) => r.fulfill({ json: { configured: true, stations: [station] } }));
});

test('home shows the CPCB NAQI gauge, pollutants and the info panel', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Today');
  await expect(page.getByRole('group', { name: /India CPCB NAQI 120/ })).toBeVisible();
  await page.getByRole('button', { name: /What is CPCB NAQI/ }).click();
  await expect(page.getByRole('dialog')).toContainText('CPCB National AQI');
});

test('daily plan can be personalised and ticked off', async ({ page }) => {
  await page.goto('/daily-plan');
  await page.getByRole('button', { name: /Personalise my plan/ }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: /Create my plan/ }).click();
  await expect(page.getByText('Your plan is personalised')).toBeVisible();
  const first = page.getByRole('checkbox').first();
  await first.check();
  await expect(first).toBeChecked();
});

test('every main page loads without a crash', async ({ page }) => {
  for (const path of ['/home-air', '/air-map', '/ask', '/progress']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
});
