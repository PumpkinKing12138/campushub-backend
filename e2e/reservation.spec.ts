import { expect, test } from '@playwright/test';

import { sign } from 'jsonwebtoken';
import { loadEnvFile } from 'node:process';
import { existsSync } from 'node:fs';

if (process.env.COMPOSE_TEST_URL && existsSync('.env')) loadEnvFile('.env');

const apiBase = process.env.COMPOSE_TEST_URL ? process.env.E2E_API_BASE_URL || '' : '';

function tokenFor(studentId: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('Set JWT_SECRET for local reservation tests.');
  return sign({}, secret, { subject: studentId, expiresIn: '5m' });
}

test('a student successfully reserves an available study room', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Access Token').fill(tokenFor('user-456'));
  await page.getByRole('button', { name: 'Continue' }).click();

  const roomName = 'Study Room 302';
  await page.getByRole('button', { name: 'ROOM', exact: true }).click();
  await expect(page.getByText(roomName, { exact: true })).toBeVisible();
  await expect(page.getByText('3D Printer A', { exact: true })).toBeHidden();
  await page.getByRole('button', { name: `Book ${roomName}`, exact: true }).click();

  const form = page.getByRole('region', { name: `Book ${roomName}`, exact: true });
  await expect(form.getByLabel('Start Time')).toBeVisible();
  await expect(form.getByLabel('End Time')).toBeVisible();
    const slot = await page.evaluate(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const day = String(tomorrow.getDate()).padStart(2, '0');
    const date = `${year}-${month}-${day}`;
    const start = `${date}T10:00`;
    const end = `${date}T11:00`;

    return {
      start,
      end,
      startText: new Date(start).toLocaleString(),
      endText: new Date(end).toLocaleString(),
    };
  });

  const resourcesResponse = await page.request.get(apiBase + '/api/v1/resources?type=ROOM');
  await expect(resourcesResponse).toBeOK();
  const rooms: { id: string; name: string }[] = await resourcesResponse.json();
  const room = rooms.find(resource => resource.name === roomName);
  if (!room) throw new Error(`Room not found: ${roomName}`);

  await form.getByLabel('Start Time').fill(slot.start);
  await form.getByLabel('End Time').fill(slot.end);

  const [response] = await Promise.all([
    page.waitForResponse(res =>
      new URL(res.url()).pathname === '/api/v1/reservations' &&
      res.request().method() === 'POST'
    ),
    form.getByRole('button', { name: 'Create Reservation' }).click(),
  ]);

  expect(response.ok(), `Booking returned HTTP ${response.status()}`).toBe(true);
  const reservation: { id: string } = await response.json();
  let cancelled = false;

  try {
    await expect(form.getByRole('status')).toHaveText(
      'Reservation created successfully.'
    );

    const bookings = page.getByRole('region', { name: 'My Bookings' });
    const entry = bookings.getByRole('listitem').filter({
      has: page.getByText(`Reservation ID: ${reservation.id}`, { exact: true }),
    });

    await expect(entry.getByText(`Resource ID: ${room.id}`, { exact: true })).toBeVisible();
    await expect(entry.getByText(`Start: ${slot.startText}`, { exact: true })).toBeVisible();
    await expect(entry.getByText(`End: ${slot.endText}`, { exact: true })).toBeVisible();
    await form.getByRole('button', { name: 'Create Reservation' }).click();
    await expect(form.getByRole('alert')).toContainText('already reserved');
    await entry.getByRole('button', { name: `Cancel reservation ${reservation.id}` }).click();
    await expect(bookings.getByText('Reservation cancelled successfully.')).toBeVisible();
    cancelled = true;
    await expect(entry).toHaveCount(0);
    await expect(form.getByRole('alert')).toHaveCount(0);
    await expect(form.getByLabel('Start Time')).toHaveValue(slot.start);
  } finally {
    if (!cancelled) {
      const cleanup = await page.request.patch(
        `${apiBase}/api/v1/reservations/${reservation.id}/cancel`, { headers: { Authorization: `Bearer ${tokenFor('user-456')}` } }
      );
      await expect(cleanup).toBeOK();
    }
  }
});

test('a student cannot reserve an already-booked resource', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Access Token').fill(tokenFor('user-456'));
  await page.getByRole('button', { name: 'Continue' }).click();

  const printerName = '3D Printer A';
  const resources = await page.request.get(apiBase + '/api/v1/resources?type=EQUIPMENT');
  await expect(resources).toBeOK();

  const equipment: { id: string; name: string }[] = await resources.json();
  const printer = equipment.find(item => item.name === printerName);
  if (!printer) throw new Error(`Equipment not found: ${printerName}`);

  const slot = await page.evaluate(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const day = String(tomorrow.getDate()).padStart(2, '0');
    const start = `${year}-${month}-${day}T14:00`;
    const end = `${year}-${month}-${day}T15:00`;

    return {
      start,
      end,
      startISO: new Date(start).toISOString(),
      endISO: new Date(end).toISOString(),
      startText: new Date(start).toLocaleString(),
    };
  });

  // Reserve the printer as a different student before the UI attempt.
  const setup = await page.request.post(apiBase + '/api/v1/reservations', {
    headers: { Authorization: `Bearer ${tokenFor('user-123')}` },
    data: {
      resourceId: printer.id,
      userId: 'user-123',
      startTime: slot.startISO,
      endTime: slot.endISO,
    },
  });
  await expect(setup).toBeOK();
  const existing: { id: string } = await setup.json();
  const createdIds = [existing.id];

  try {
    await page.getByRole('button', { name: 'EQUIPMENT', exact: true }).click();
    await page.getByRole('button', { name: `Book ${printerName}`, exact: true }).click();

    const form = page.getByRole('region', { name: `Book ${printerName}`, exact: true });
    await form.getByLabel('Start Time').fill(slot.start);
    await form.getByLabel('End Time').fill(slot.end);

    const [response] = await Promise.all([
      page.waitForResponse(res =>
        new URL(res.url()).pathname === '/api/v1/reservations' &&
        res.request().method() === 'POST'
      ),
      form.getByRole('button', { name: 'Create Reservation' }).click(),
    ]);

    if (response.ok()) {
      const duplicate: { id: string } = await response.json();
      createdIds.push(duplicate.id);
    }

    expect(response.status()).toBe(409);
    await expect(form.getByRole('alert')).toHaveText(
      'This resource is already reserved for the selected time window.'
    );

    const bookings = page.getByRole('region', { name: 'My Bookings' });
    const [refresh] = await Promise.all([
      page.waitForResponse(res =>
        new URL(res.url()).pathname === '/api/v1/reservations/user/user-456' &&
        res.request().method() === 'GET'
      ),
      bookings.getByRole('button', { name: 'Refresh Bookings' }).click(),
    ]);
    expect([200, 304], 'Refresh Bookings HTTP status').toContain(refresh.status());
    await expect(bookings.getByText('You have no active reservations.').or(bookings.getByRole('listitem').first())).toBeVisible();

    const duplicateEntry = bookings.getByRole('listitem')
      .filter({ has: page.getByText(`Resource ID: ${printer.id}`, { exact: true }) })
      .filter({ has: page.getByText(`Start: ${slot.startText}`, { exact: true }) });
    await expect(duplicateEntry).toHaveCount(0);
  } finally {
    for (const id of createdIds) {
      const cleanup = await page.request.patch(`${apiBase}/api/v1/reservations/${id}/cancel`, { headers: { Authorization: `Bearer ${tokenFor(id === existing.id ? 'user-123' : 'user-456')}` } });
      await expect(cleanup).toBeOK();
    }
  }
});

test('malformed resource data produces a readable error', async ({ page }) => {
  await page.route('**/api/v1/resources*', route => route.fulfill({ json: [{ id: 'missing-fields' }] }));
  await page.goto('/');
  await page.getByLabel('Access Token').fill(tokenFor('user-456'));
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('The server returned an invalid response.')).toBeVisible();
});

test('invalid credentials stay on the login screen and a fresh token recovers', async ({ page }) => {
  await page.goto('/');
  const field = page.getByLabel('Access Token');
  const submit = page.getByRole('button', { name: 'Continue' });
  await field.fill('invalid-test-value');
  await submit.click();
  await expect(page.getByRole('alert')).toContainText('Invalid or expired');
  await expect(field).toHaveValue('');
  await expect(page.getByRole('heading', {name: 'My Bookings'})).toHaveCount(0);
  await field.fill(tokenFor('user-123'));
  await submit.click();
  await expect(page.getByRole('alert')).toContainText('student ID does not match');
  await field.fill(tokenFor('user-456'));
  await submit.click();
  await expect(page.getByRole('heading', {name: 'My Bookings'})).toBeVisible();
});
