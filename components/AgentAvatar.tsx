'use client';

import { useId, useState } from 'react';
import type { AgentId } from '@/lib/agents';
import {
  getColorPalette,
  getShapeSpec,
  useAgentAvatarSelection,
} from '@/lib/avatars';
import { getFlowAvatar, getFlowAvatarAsset } from '@/lib/flow-avatars';

interface AgentAvatarProps {
  agent: AgentId;
  size?: number;
  active?: boolean;
  working?: boolean;
  shapeId?: string;
  colorId?: string;
  flowId?: string | null;
}

export function AgentAvatar({
  agent,
  size = 42,
  active = false,
  working = false,
  shapeId,
  colorId,
  flowId,
}: AgentAvatarProps) {
  const id = useId().replace(/[^a-z0-9_-]/gi, '');
  const saved = useAgentAvatarSelection(agent);
  const [videoFailed, setVideoFailed] = useState(false);

  const resolvedFlowId = flowId !== undefined ? flowId : saved.flowId;
  const flow = getFlowAvatar(resolvedFlowId);

  const shape = getShapeSpec(shapeId ?? saved.shapeId);
  const palette = getColorPalette(colorId ?? saved.colorId);
  const eyesY = shape.eyesY ?? 27;
  const eyeH = shape.tallEyes ? 13 : 8;
  const tilt = shape.tiltEyes ?? 0;

  if (flow && !videoFailed) {
    return (
      <span
        className={`agent-avatar agent-avatar-flow relative inline-flex shrink-0 overflow-hidden rounded-full${
          working ? ' agent-avatar-active' : ''
        }`}
        style={{
          width: size,
          height: size,
          boxShadow: working ? `0 0 0 2px ${flow.hex}99, 0 0 16px ${flow.hex}55` : undefined,
        }}
      >
        <video
          src={getFlowAvatarAsset(flow.id, 'mp4')}
          poster={getFlowAvatarAsset(flow.id, 'webp')}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-hidden="true"
          onError={() => setVideoFailed(true)}
          className="h-full w-full object-cover"
        />
      </span>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="-6 -6 76 76"
      className={`agent-avatar${active ? ' agent-avatar-active' : ''}${working ? ' agent-avatar-working' : ''}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-body`} x1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor={palette.top} />
          <stop offset=".45" stopColor={palette.mid} />
          <stop offset="1" stopColor={palette.deep} />
        </linearGradient>
        <pattern id={`${id}-texture`} width="6" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.2" cy="2" r=".7" fill="#fff" opacity=".24" />
          <circle cx="4.6" cy="5.6" r=".6" fill="#09090b" opacity=".22" />
        </pattern>
      </defs>

      {working && (
        <circle
          cx="32"
          cy="32"
          r="33"
          fill="none"
          stroke={palette.top}
          strokeWidth="1.6"
          strokeDasharray="10 8"
          strokeLinecap="round"
          className="agent-avatar-orbit"
          opacity="0.72"
        />
      )}

      <g className="agent-avatar-body">
        <path
          d={shape.bodyPath}
          fill={`url(#${id}-body)`}
          stroke={palette.stroke}
          strokeWidth="1.25"
        />
        {shape.extraPath && (
          <path
            d={shape.extraPath}
            fill={palette.top}
            fillOpacity="0.6"
            stroke={palette.stroke}
            strokeWidth="1"
          />
        )}
        <path d={shape.bodyPath} fill={`url(#${id}-texture)`} />

        <g className="agent-avatar-eyes" fill={palette.eye}>
          {shape.cyclops ? (
            <>
              <circle cx="32" cy={eyesY + 3} r="8.5" fill={palette.eye} />
              <circle cx="33.5" cy={eyesY + 2} r="3.2" fill="#09090b" />
            </>
          ) : (
            <>
              <rect
                x="20"
                y={eyesY}
                width="7"
                height={eyeH}
                rx="3.5"
                transform={tilt ? `rotate(${tilt} 23.5 ${eyesY + eyeH / 2})` : undefined}
              />
              <rect
                x="37"
                y={eyesY}
                width="7"
                height={eyeH}
                rx="3.5"
                transform={tilt ? `rotate(${tilt} 40.5 ${eyesY + eyeH / 2})` : undefined}
              />
            </>
          )}
        </g>
      </g>
    </svg>
  );
}
