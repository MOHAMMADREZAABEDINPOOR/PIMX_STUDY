import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CLARIFICATION_RULE, isAgentId } from '@/lib/agents';
import { generalMathSourceContext } from '@/lib/agent-profiles/general1/profile';
import { persianSourceContext } from '@/lib/agent-profiles/persian/profile';
import { cs1SourceContext } from '@/lib/agent-profiles/cs1/profile';
import { englishSourceContext } from '@/lib/agent-profiles/english/profile';

export const dynamic = 'force-dynamic';

const shared = ['course-exam-practice', 'lecture-source-audit', 'stem-visual-explanations', 'rtl-study-documents'];

export async function GET(request: Request, { params }: { params: Promise<{ agent: string }> }) {
  const { agent } = await params;
  if (!isAgentId(agent)) return new Response(null, { status: 404 });
  const profiles = join(process.cwd(), 'lib', 'agent-profiles');
  const courseNames =
    agent === 'general1'
      ? ['instructions', 'general-math-methods', 'course-summary']
      : agent === 'persian'
        ? ['instructions', 'chapters-01-12']
        : agent === 'cs1'
          ? ['instructions', 'python-slides']
          : agent === 'english'
            ? ['instructions', 'units-01-02']
            : agent === 'discrete'
              ? ['instructions', 'discrete-math-methods', 'session-01', 'session-02', 'session-03', 'session-04', 'khoshhal-booklet']
              : ['instructions', 'physics-1-methods', 'session-01', 'session-02'];

  const includeShared = agent === 'discrete' || agent === 'physics';
  const parts = await Promise.all([
    ...courseNames.map((name) => readFile(join(profiles, agent, `${name}.md`), 'utf8')),
    ...(includeShared ? shared.map((name) => readFile(join(profiles, 'physics', `${name}.md`), 'utf8')) : []),
  ]);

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
  const allParts = sourceContext ? [...parts, sourceContext, webRule] : [...parts, webRule];

  return Response.json(
    { instructions: allParts.join('\n\n---\n\n') },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
