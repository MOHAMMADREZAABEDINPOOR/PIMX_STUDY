'use client';

import { AgentAvatar } from './AgentAvatar';
import type { AgentId } from '@/lib/agents';
import { getColorPalette, useAgentAvatarSelection } from '@/lib/avatars';
import { getFlowAvatar } from '@/lib/flow-avatars';

export function LiveStudyAvatar({
  agent,
  working,
  size = 88,
  animate = true,
}: {
  agent: AgentId;
  working: boolean;
  size?: number;
  animate?: boolean;
}) {
  const { colorId, flowId } = useAgentAvatarSelection(agent);
  const palette = getColorPalette(colorId);
  const flow = getFlowAvatar(flowId);
  const ring = flow?.hex ?? palette.stroke;

  return (
    <div
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="relative flex shrink-0 items-center justify-center rounded-full"
    >
      {/* Dynamic color-reactive ambient aura */}
      <span
        className={`pointer-events-none absolute -inset-1.5 rounded-full opacity-60 transition-colors duration-300 will-change-[opacity] ${
          working ? 'animate-pulse' : ''
        }`}
        style={{
          background: `radial-gradient(circle, ${ring}66 0%, ${ring}33 55%, transparent 75%)`,
        }}
      />
      {/* Rotating orbital halo */}
      {animate && (
        <span
          className="pointer-events-none absolute inset-0 rounded-full border border-dashed transition-colors duration-300"
          style={{
            borderColor: `${ring}88`,
            animation: `tutor-spin ${working ? '3.5s' : '12s'} linear infinite`,
            willChange: 'transform',
          }}
        />
      )}
      <div className="relative z-10 flex items-center justify-center overflow-hidden rounded-full">
        <AgentAvatar agent={agent} size={Math.round(size * 0.86)} active={animate} working={working} />
      </div>
    </div>
  );
}
