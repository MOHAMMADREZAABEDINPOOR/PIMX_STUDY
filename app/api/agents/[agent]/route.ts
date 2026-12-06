import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CLARIFICATION_RULE, isAgentId } from '@/lib/agents';
import { generalMathSourceContext } from '@/lib/agent-profiles/general1/profile';

export const dynamic = 'force-dynamic';

const shared = ['course-exam-practice', 'lecture-source-audit', 'stem-visual-explanations', 'rtl-study-documents'];

export async function GET(request: Request, { params }: { params: Promise<{ agent: string }> }) {
  const { agent } = await params;
  if (!isAgentId(agent)) return new Response(null, { status: 404 });
  const profiles = join(process.cwd(), 'lib', 'agent-profiles');
  const courseNames = agent === 'general1'
    ? ['instructions', 'general-math-methods']
    : agent === 'discrete'
      ? ['instructions', 'discrete-math-methods', 'session-01', 'session-02']
      : ['instructions', 'physics-1-methods', 'session-01'];
  const parts = await Promise.all([
    ...courseNames.map((name) => readFile(join(profiles, agent, `${name}.md`), 'utf8')),
    ...(agent === 'general1' ? [] : shared.map((name) => readFile(join(profiles, 'physics', `${name}.md`), 'utf8'))),
  ]);
  const query = new URL(request.url).searchParams.get('q') ?? '';
  const context = agent === 'general1'
    ? generalMathSourceContext(query)
    : `# اجرای وب\n${CLARIFICATION_RULE}`;
  return Response.json(
    { instructions: [...parts, context].join('\n\n---\n\n') },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
