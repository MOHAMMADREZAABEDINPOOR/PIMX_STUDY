import { CLARIFICATION_RULE } from '../../../lib/agents';
import { generalMathSourceContext } from '../../../lib/agent-profiles/general1/profile';
import type { PagesFunction } from '../../_lib/cf';
import { AGENT_INSTRUCTIONS } from '../../_lib/agents-data';

export const onRequestGet: PagesFunction = async ({ params, request }) => {
  const agent = params.agent;
  if (agent !== 'discrete' && agent !== 'physics' && agent !== 'general1') {
    return new Response(null, { status: 404 });
  }
  const query = new URL(request.url).searchParams.get('q') ?? '';
  const context = agent === 'general1'
    ? generalMathSourceContext(query)
    : `# اجرای وب\n${CLARIFICATION_RULE}`;
  return Response.json(
    { instructions: `${AGENT_INSTRUCTIONS[agent]}\n\n---\n\n${context}` },
    { headers: { 'Cache-Control': 'no-store' } },
  );
};
