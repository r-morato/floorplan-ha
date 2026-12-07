// "Ask first" for actions that are risky to trigger by accident.
//
// A wall tablet or a phone in a pocket gets mis-tapped. For a light that's
// harmless, but a tap that unlocks the front door or opens the garage should
// ask first, the way Home Assistant's own `confirmation:` option does.
//
// Kept free of runtime imports so it can be tested on its own (npm test).
import type { ActionConfig, HassEntity } from './types';

/** Domains where an accidental toggle or service call can open up the house. */
const SENSITIVE_DOMAINS = new Set(['lock', 'alarm_control_panel', 'valve', 'siren']);
/** Covers that are a way in. Blinds, shades and curtains are left alone. */
const SENSITIVE_COVERS = new Set(['garage', 'gate', 'door']);

/** Does this action change something (as opposed to showing info or navigating)? */
const changesState = (a: ActionConfig) => a.action === 'toggle' || a.action === 'call-service';

/** True when this action on this entity is risky enough to ask about by default. */
export function sensitiveByDefault(action: ActionConfig, entityId: string, entity?: HassEntity): boolean {
  if (!changesState(action)) return false;
  const service = action.action === 'call-service' ? action.service ?? '' : '';
  const domain = (service.split('.')[0] || entityId.split('.')[0]).trim();
  if (SENSITIVE_DOMAINS.has(domain)) return true;
  if (domain === 'cover' || (domain === 'homeassistant' && entityId.startsWith('cover.'))) {
    return SENSITIVE_COVERS.has(String(entity?.attributes.device_class ?? ''));
  }
  return false;
}

/** Should we ask before running? An explicit Always/Never wins over the automatic rule. */
export function needsConfirm(action: ActionConfig, entityId: string, entity?: HassEntity): boolean {
  if (!changesState(action)) return false;
  return action.confirm ?? sensitiveByDefault(action, entityId, entity);
}

/** The question to show, phrased as what will actually happen, e.g. "Unlock Front door?". */
export function confirmQuestion(action: ActionConfig, entityId: string, name: string, entity?: HassEntity): string {
  if (action.action === 'call-service') return `Run ${action.service || 'this action'} on ${name}?`;
  const state = entity?.state;
  switch (entityId.split('.')[0]) {
    case 'lock':
      return state === 'locked' ? `Unlock ${name}?` : `Lock ${name}?`;
    case 'cover':
      return state === 'closed' || state === 'closing' ? `Open ${name}?` : `Close ${name}?`;
    case 'valve':
      return state === 'closed' ? `Open ${name}?` : `Close ${name}?`;
    case 'alarm_control_panel':
      return state === 'disarmed' ? `Arm ${name}?` : `Disarm ${name}?`;
    default:
      return state === 'on' ? `Turn off ${name}?` : state === 'off' ? `Turn on ${name}?` : `Toggle ${name}?`;
  }
}
