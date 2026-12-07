import type { ActionConfig, ActionKind, HassEntity } from '../types';
import { canToggle } from '../icons';
import { sensitiveByDefault } from '../confirm';

const LABELS: Record<ActionKind, string> = {
  none: 'None',
  toggle: 'Toggle',
  'more-info': 'More info',
  'call-service': 'Call service',
  navigate: 'Navigate',
};

export function ActionEditor({ label, value, entityId, entity, onChange }: { label: string; value: ActionConfig; entityId: string; entity?: HassEntity; onChange: (a: ActionConfig) => void }) {
  const kinds = (Object.keys(LABELS) as ActionKind[]).filter((k) => k !== 'toggle' || canToggle(entityId));
  const set = (patch: Partial<ActionConfig>) => onChange({ ...value, ...patch });
  return (
    <fieldset>
      <legend>{label}</legend>
      <select value={kinds.includes(value.action) ? value.action : 'more-info'} onChange={(e) => set({ action: e.target.value as ActionKind })}>
        {kinds.map((k) => (
          <option key={k} value={k}>{LABELS[k]}</option>
        ))}
      </select>
      {value.action === 'call-service' && (
        <>
          <input placeholder="domain.service, e.g. light.turn_on" value={value.service ?? ''} onChange={(e) => set({ service: e.target.value })} />
          <textarea
            rows={3}
            placeholder={'Service data (JSON), e.g. {"brightness_pct": 40}\nThe entity is added automatically.'}
            value={value.data ?? ''}
            onChange={(e) => set({ data: e.target.value })}
            spellCheck={false}
          />
          {value.data?.trim() && !validJson(value.data) && <small className="error">Invalid JSON</small>}
        </>
      )}
      {value.action === 'navigate' && (
        <input placeholder="/lovelace/cameras" value={value.path ?? ''} onChange={(e) => set({ path: e.target.value })} />
      )}
      {(value.action === 'toggle' || value.action === 'call-service') && (
        <label className="confirm-setting">
          Ask first
          <select
            value={value.confirm === undefined ? 'auto' : value.confirm ? 'always' : 'never'}
            onChange={(e) => set({ confirm: e.target.value === 'auto' ? undefined : e.target.value === 'always' })}
          >
            <option value="auto">Automatic ({sensitiveByDefault(value, entityId, entity) ? 'asks' : "doesn't ask"} here)</option>
            <option value="always">Always</option>
            <option value="never">Never</option>
          </select>
        </label>
      )}
    </fieldset>
  );
}

function validJson(s: string) {
  try {
    JSON.parse(s);
    return true;
  } catch {
    return false;
  }
}
