'use client';

import { AGENT_IDS, AGENTS, type AgentId } from '@/lib/agents';
import { useAgentAvatarSelection } from '@/lib/avatars';
import type { Language } from '@/lib/types';
import { AgentAvatar } from './AgentAvatar';

function AgentItem({
  agent,
  selected,
  language,
  compact,
  disabled,
  onSelect,
}: {
  agent: AgentId;
  selected: boolean;
  language: Language;
  compact: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const custom = useAgentAvatarSelection(agent);
  const displayName = custom.customName?.trim() || AGENTS[agent].name[language];

  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
      className="agent-switch group"
    >
      <AgentAvatar agent={agent} size={compact ? 28 : 36} active={selected} working={disabled && selected} />
      <span className="truncate">{displayName}</span>
    </button>
  );
}

export function AgentSwitcher({
  value,
  language,
  onChange,
  compact = false,
  disabled = false,
}: {
  value: AgentId;
  language: Language;
  onChange: (agent: AgentId) => void;
  compact?: boolean;
  disabled?: boolean;
}) {
  const label = language === 'fa' ? 'ایجنت‌های درسی' : 'Course agents';
  return (
    <nav aria-label={label} className={compact ? 'agent-switcher agent-compact' : 'agent-switcher'}>
      {!compact && <p>{label}</p>}
      {AGENT_IDS.map((agent) => (
        <AgentItem
          key={agent}
          agent={agent}
          selected={agent === value}
          language={language}
          compact={compact}
          disabled={disabled}
          onSelect={() => onChange(agent)}
        />
      ))}
    </nav>
  );
}
