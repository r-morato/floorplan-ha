// Runs the TypeScript module directly (Node 22.18+ strips types): npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { confirmQuestion, needsConfirm, sensitiveByDefault } from './confirm.ts';

const toggle = { action: 'toggle' };
const ent = (state, attributes = {}) => ({ entity_id: 'x', state, attributes, last_changed: '', last_updated: '' });

test('locks, alarms, valves and sirens ask by default', () => {
  assert.equal(needsConfirm(toggle, 'lock.front_door', ent('locked')), true);
  assert.equal(needsConfirm(toggle, 'alarm_control_panel.house', ent('armed_away')), true);
  assert.equal(needsConfirm(toggle, 'valve.water_main', ent('open')), true);
  assert.equal(needsConfirm(toggle, 'siren.hall', ent('off')), true);
});

test('covers ask only when they are a way in', () => {
  assert.equal(needsConfirm(toggle, 'cover.garage', ent('closed', { device_class: 'garage' })), true);
  assert.equal(needsConfirm(toggle, 'cover.side_gate', ent('closed', { device_class: 'gate' })), true);
  assert.equal(needsConfirm(toggle, 'cover.lounge_blinds', ent('open', { device_class: 'blind' })), false);
  assert.equal(needsConfirm(toggle, 'cover.unknown', undefined), false);
});

test('everyday entities and non-changing actions never ask by default', () => {
  assert.equal(needsConfirm(toggle, 'light.kitchen', ent('on')), false);
  assert.equal(needsConfirm(toggle, 'switch.kettle', ent('off')), false);
  assert.equal(needsConfirm({ action: 'more-info' }, 'lock.front_door', ent('locked')), false);
  assert.equal(needsConfirm({ action: 'navigate', path: '/' }, 'lock.front_door', ent('locked')), false);
  assert.equal(needsConfirm({ action: 'none' }, 'lock.front_door', ent('locked')), false);
});

test('call-service is judged by the service it calls, not just the entity', () => {
  const unlock = { action: 'call-service', service: 'lock.unlock' };
  assert.equal(needsConfirm(unlock, 'binary_sensor.door', ent('off')), true);
  assert.equal(needsConfirm({ action: 'call-service', service: 'light.turn_on' }, 'lock.front_door', ent('locked')), false);
  assert.equal(sensitiveByDefault({ action: 'call-service', service: 'cover.open_cover' }, 'cover.garage', ent('closed', { device_class: 'garage' })), true);
});

test('Always and Never override the automatic rule', () => {
  assert.equal(needsConfirm({ ...toggle, confirm: false }, 'lock.front_door', ent('locked')), false);
  assert.equal(needsConfirm({ ...toggle, confirm: true }, 'light.kitchen', ent('on')), true);
  // but there's never anything to confirm for info-only actions
  assert.equal(needsConfirm({ action: 'more-info', confirm: true }, 'light.kitchen', ent('on')), false);
});

test('the question says what will actually happen', () => {
  assert.equal(confirmQuestion(toggle, 'lock.front_door', 'Front door', ent('locked')), 'Unlock Front door?');
  assert.equal(confirmQuestion(toggle, 'lock.front_door', 'Front door', ent('unlocked')), 'Lock Front door?');
  assert.equal(confirmQuestion(toggle, 'cover.garage', 'Garage', ent('closed')), 'Open Garage?');
  assert.equal(confirmQuestion(toggle, 'cover.garage', 'Garage', ent('open')), 'Close Garage?');
  assert.equal(confirmQuestion(toggle, 'alarm_control_panel.house', 'Alarm', ent('armed_home')), 'Disarm Alarm?');
  assert.equal(confirmQuestion(toggle, 'light.kitchen', 'Kitchen', ent('on')), 'Turn off Kitchen?');
  assert.equal(confirmQuestion(toggle, 'light.kitchen', 'Kitchen', undefined), 'Toggle Kitchen?');
  assert.equal(confirmQuestion({ action: 'call-service', service: 'lock.unlock' }, 'lock.front_door', 'Front door', ent('locked')), 'Run lock.unlock on Front door?');
});
