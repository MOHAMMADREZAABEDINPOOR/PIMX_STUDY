import { CLARIFICATION_RULE, isAgentId } from '../../../lib/agents';
import { generalMathSourceContext } from '../../../lib/agent-profiles/general1/profile';
import { persianSourceContext } from '../../../lib/agent-profiles/persian/profile';
import { cs1SourceContext } from '../../../lib/agent-profiles/cs1/profile';
import { englishSourceContext } from '../../../lib/agent-profiles/english/profile';
import type { PagesFunction } from '../../_lib/cf';
import { AGENT_INSTRUCTIONS } from '../../_lib/agents-data';

export const onRequestGet: PagesFunction = async ({ params, request }) => {
  const agent = params.agent;
  if (!isAgentId(agent)) {
    return new Response(null, { status: 404 });
  }
  const query = new URL(request.url).searchParams.get('q') ?? '';
  const sourceContext =
    agent === 'general1'
      ? generalMathSourceContext(query)
      : agent === 'persian'
        ? persianSourceContext(query)
        : agent === 'cs1'
          ? cs1SourceContext(query)
          : agent === 'english'
            ? englishSourceContext(query)
            : null;
  const webRule = `# اجرای وب\n${CLARIFICATION_RULE}`;
  const tail = sourceContext ? `${sourceContext}\n\n---\n\n${webRule}` : webRule;
  return Response.json(
    { instructions: `${AGENT_INSTRUCTIONS[agent]}\n\n---\n\n${tail}` },
    { headers: { 'Cache-Control': 'no-store' } },
  );
};
