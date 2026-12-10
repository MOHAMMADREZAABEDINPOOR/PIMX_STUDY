import { streamStudyCompletion, type StreamCompletionCallbacks } from './api-router';
import type { ResolvedRouteCandidate } from './model-operations';
import { missingInputCapability, resolveStudyRoute, supportedEffort } from './study-routing';
import type { ChatMessage, CourseTeam, ProviderConfig, ReasoningEffort, StudyMode, StudyRole } from './types';
import type { AgentId } from './agents';

export const TEAM_ROLES = ['solver', 'reviewer', 'synthesis'] as const;
export type TeamStage = StudyRole | 'collaborate';

const briefs: Record<AgentId, Record<StudyRole, string>> = {
  discrete: {
    solver: 'Develop a complete candidate proof or derivation. Define symbols and justify each inference.',
    reviewer: 'Independently look for counterexamples, boundary cases and invalid proof steps. Work the problem independently before comparing.',
    synthesis: 'Compare the independent reasoning, resolve conflicts using mathematical evidence, and present one coherent proof or solution.',
  },
  physics: {
    solver: 'Independently solve using a suitable model, free-body diagram or axes, equations and standard units.',
    reviewer: 'Independently verify assumptions, signs, units, limiting cases and numerical calculation; propose a cross-check.',
    synthesis: 'Compare the independent reasoning and reconcile assumptions, signs, units and numbers into a single verified solution.',
  },
  general1: {
    solver: 'Independently solve using the relevant calculus method, stating domain and required conditions.',
    reviewer: 'Independently verify algebra, signs, domains, branches, endpoints, constants and differentiation/substitution checks.',
    synthesis: 'Reconcile the derivations and present a concise solution matching the supplied General Mathematics I notes.',
  },
  persian: {
    solver: 'Independently analyze the Persian literature, grammar, rhetoric, or writing question strictly according to Shekarestan-e Adab.',
    reviewer: 'Independently verify literary device names, poem/author attributions, grammar classifications, spelling rules, and chapter/page citations.',
    synthesis: 'Reconcile the analyses and present a clear, accurate Persian response matching Shekarestan-e Adab.',
  },
  cs1: {
    solver: 'Independently solve the computer fundamentals or Python programming problem following Dr. Farhad Abedini’s textbook and clean Python syntax.',
    reviewer: 'Independently verify hardware definitions, register/bus details, Python logic, edge cases, and expected output.',
    synthesis: 'Reconcile the analyses into one accurate, well-structured explanation or verified Python solution.',
  },
  english: {
    solver: 'Independently answer the Real Reading 1 reading/vocabulary/grammar question or official blended-course syllabus/exam query.',
    reviewer: 'Independently verify Real Reading 1 Answer Key alignment, grammar accuracy, translations, and official course dates/unit scopes (including Unit 9 deletion in ترکیبی ۱).',
    synthesis: 'Reconcile the analyses into one clear, accurate bilingual or English response.',
  },
};

export function resolveTeamRole(team: CourseTeam, role: StudyRole, selected: ResolvedRouteCandidate[], providers: ProviderConfig[]) {
  const cfg = team.roles[role];
  if (!cfg?.providerId || !cfg.modelId) return selected;
  return resolveStudyRoute({ type: 'model', providerId: cfg.providerId, modelId: cfg.modelId }, [], providers);
}

async function runWorker(p: {
  agentId: AgentId;
  candidate: ResolvedRouteCandidate;
  messages: ChatMessage[];
  studyMode: StudyMode;
  agentInstructions: string;
  effort?: ReasoningEffort;
  signal: AbortSignal;
  onKeyStatusChange?: StreamCompletionCallbacks['onKeyStatusChange'];
  onUsage?: StreamCompletionCallbacks['onUsage'];
}) {
  let note = '';
  let complete = false;
  try {
    await streamStudyCompletion({
      candidates: [p.candidate],
      messages: p.messages,
      studyMode: p.studyMode,
      agentInstructions: p.agentInstructions,
      agentId: p.agentId,
      stream: false,
      maxHistoryMessages: 6,
      outputLimit: 4096,
      reasoningEffort: supportedEffort(p.candidate.model, p.effort),
      signal: p.signal,
      callbacks: {
        onDelta: (chunk) => { note = (note + chunk).slice(0, 6500); },
        onComplete: (meta) => { complete = !meta.cancelled; },
        onError: () => { note = ''; },
        onKeyStatusChange: p.onKeyStatusChange,
        onUsage: p.onUsage,
      },
    });
  } catch {
    return '';
  }
  return complete && note.trim() ? note.trim() : '';
}

export async function gatherTeamNotes(p: {
  agent: AgentId;
  team: CourseTeam;
  candidates: ResolvedRouteCandidate[];
  providers: ProviderConfig[];
  messages: ChatMessage[];
  studyMode: StudyMode;
  instructions: string;
  signal: AbortSignal;
  onStage?: (stage: TeamStage) => void;
  onComplete?: (role: StudyRole, meta: Parameters<StreamCompletionCallbacks['onComplete']>[0]) => void;
  onKeyStatusChange?: StreamCompletionCallbacks['onKeyStatusChange'];
  onUsage?: StreamCompletionCallbacks['onUsage'];
  effortForModel?: (providerId: string, modelId: string) => ReasoningEffort | undefined;
}) {
  const round1 = await Promise.all(
    TEAM_ROLES.slice(0, 2).map(async (role) => {
      const candidate = resolveTeamRole(p.team, role, p.candidates, p.providers).find(
        ({ model }) => !missingInputCapability(model, p.messages)
      );
      if (!candidate || p.signal.aborted) return { role, candidate: undefined, text: '' };
      p.onStage?.(role);
      const signal = AbortSignal.any([p.signal, AbortSignal.timeout(65_000)]);
      const text = await runWorker({
        agentId: p.agent,
        candidate,
        messages: p.messages,
        studyMode: p.studyMode,
        agentInstructions: `${p.instructions}\n\nINTERNAL TEAM ROLE (${role}): ${briefs[p.agent][role]} Write a short independently checked analysis for the final study assistant. Do not request clarification, generate memory tags or address the student directly. Flag only material uncertainty.`,
        effort: p.team.roles[role]?.effort ?? p.effortForModel?.(candidate.provider.id, candidate.model.id),
        signal,
        onKeyStatusChange: p.onKeyStatusChange,
        onUsage: p.onUsage,
      });
      return { role, candidate, text };
    })
  );

  const solverNote = round1.find((r) => r.role === 'solver')?.text ?? '';
  const reviewerEntry = round1.find((r) => r.role === 'reviewer');
  const reviewerNote = reviewerEntry?.text ?? '';

  let crossCritique = '';
  if (p.team.collaborate === true && solverNote && reviewerNote && reviewerEntry?.candidate && !p.signal.aborted) {
    p.onStage?.('collaborate');
    const signal = AbortSignal.any([p.signal, AbortSignal.timeout(45_000)]);
    crossCritique = await runWorker({
      agentId: p.agent,
      candidate: reviewerEntry.candidate,
      messages: p.messages,
      studyMode: p.studyMode,
      agentInstructions: `${p.instructions}\n\nINTERNAL CROSS-AGENT VERIFICATION: Compare the two independent analyses below. Identify any discrepancy in formulas, signs, units, course-archive citations, or final numbers, and state the reconciled consensus concisely.\n\n[Solver]\n${solverNote}\n\n[Reviewer]\n${reviewerNote}`,
      effort: p.team.roles.reviewer?.effort ?? p.effortForModel?.(reviewerEntry.candidate.provider.id, reviewerEntry.candidate.model.id),
      signal,
      onKeyStatusChange: p.onKeyStatusChange,
      onUsage: p.onUsage,
    });
  }

  p.onStage?.('synthesis');
  const sections = [
    solverNote && `solver:\n${solverNote}`,
    reviewerNote && `reviewer:\n${reviewerNote}`,
    crossCritique && `cross_verification:\n${crossCritique}`,
  ].filter(Boolean);

  return { notes: sections.join('\n\n'), brief: briefs[p.agent].synthesis };
}
