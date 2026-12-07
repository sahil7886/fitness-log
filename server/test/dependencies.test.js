const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const mongoose = require('mongoose');
const Workouts = require('../models/workouts');

// Guards against accidentally running the stale node_modules committed upstream.
test('loads the audited Express and Mongoose releases', () => {
  const lock = require('../package-lock.json');
  for (const name of ['express', 'mongoose', 'mongodb', 'morgan', 'proxy-addr', 'body-parser']) {
    assert.equal(require(`${name}/package.json`).version, lock.packages[`node_modules/${name}`].version, `${name}: run npm ci in a clean deployment directory`);
  }
});

test('workout model still casts dates and numeric form fields', () => {
  const workout = new Workouts({ name: 'Squat', date: '2026-01-01', duration: '30', sets: '3', reps: '8', weight: '100', equipment: 'Barbell' });
  assert.equal(workout.validateSync(), undefined);
  assert.equal(workout.weight, 100);
  assert.equal(workout.sets, 3);
  assert.ok(workout.date instanceof Date);
});

test('sanitizeFilter wraps untrusted query operators', () => {
  const filter = mongoose.sanitizeFilter({ name: { $ne: null } });
  assert.deepEqual(filter, { name: { $eq: { $ne: null } } });
});

test('workout routes preserve HTTP contracts without contacting MongoDB', async (t) => {
  const id = '507f1f77bcf86cd799439011';
  const workout = { _id: id, name: 'Squat', equipment: 'Barbell', weight: 100 };
  t.mock.method(Workouts, 'find', async () => [workout]);
  t.mock.method(Workouts.prototype, 'save', async function () { return this; });
  t.mock.method(Workouts, 'findByIdAndUpdate', async (actualId, body, options) => {
    assert.equal(actualId, id);
    assert.equal(options.new, true);
    return { ...workout, ...body };
  });
  t.mock.method(Workouts, 'findByIdAndDelete', async () => workout);
  t.mock.method(Workouts, 'aggregate', async (pipeline) => {
    assert.deepEqual(pipeline[0].$match, { name: 'Squat', equipment: 'Barbell' });
    return [{ averageWeight: 100, averageDuration: 30 }];
  });
  const app = express();
  app.use(express.json());
  app.use(require('../routes/workouts'));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const send = (path, method, body) => fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });

  assert.deepEqual(await (await send('/getWorkouts', 'GET')).json(), [workout]);
  const created = await send('/addWorkouts', 'POST', { name: 'Squat', weight: '100' });
  assert.equal(created.status, 200);
  assert.equal((await created.json()).weight, 100);
  assert.equal((await (await send(`/updateWorkouts/${id}`, 'PUT', { weight: 110 })).json()).weight, 110);
  const removed = await send(`/deleteWorkouts/${id}`, 'DELETE');
  assert.equal(removed.status, 200);
  assert.match(await removed.text(), /deleted successfully/);
  assert.deepEqual(await (await send('/viewStats', 'POST', { name: 'Squat', equipment: 'Barbell' })).json(), { averageWeight: 100, averageDuration: 30 });

  Workouts.findByIdAndUpdate.mock.mockImplementation(async () => null);
  assert.equal((await send(`/updateWorkouts/${id}`, 'PUT', {})).status, 404);
  Workouts.findByIdAndDelete.mock.mockImplementation(async () => null);
  assert.equal((await send(`/deleteWorkouts/${id}`, 'DELETE')).status, 404);
  Workouts.aggregate.mock.mockImplementation(async () => []);
  assert.equal((await send('/viewStats', 'POST', {})).status, 404);
  const invalid = await fetch(base + '/addWorkouts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{invalid' });
  assert.equal(invalid.status, 400);
});
