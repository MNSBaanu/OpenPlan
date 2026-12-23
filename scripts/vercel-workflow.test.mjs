import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const workflow = readFileSync(new URL('../.github/workflows/vercel.yml', import.meta.url), 'utf8');

describe('Vercel deployment workflow', () => {
  it('passes the Vercel token through the environment instead of CLI arguments', () => {
    // The token is given only to the three Vercel steps, not to the whole job (npm install, tests, build check).
    expect(workflow.split('VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}')).toHaveLength(4);
    expect(workflow).not.toMatch(/jobs:[\s\S]*?CAN_DEPLOY:[^\n]*\n\s+VERCEL_TOKEN/);
    expect(workflow).not.toContain('--token=${{ secrets.VERCEL_TOKEN }}');

    for (const command of ['vercel pull', 'vercel build', 'vercel deploy']) {
      const lines = workflow.split('\n').filter(line => line.includes(command));
      expect(lines).toHaveLength(1);
      expect(lines[0]).not.toContain('--token');
    }
  });

  it('keeps main deployments, pull request previews, and fork pull request skips in place', () => {
    expect(workflow).toContain('branches: [main]');
    expect(workflow).toMatch(/^ {2}pull_request:\s*$/m);
    expect(workflow).toContain("VERCEL_ENV: ${{ github.event_name == 'push' && 'production' || 'preview' }}");
    expect(workflow).toContain("VERCEL_PROD_FLAG: ${{ github.event_name == 'push' && '--prod' || '' }}");
    expect(workflow).toContain("CAN_DEPLOY: ${{ github.event_name == 'push' || (!github.event.pull_request.head.repo.fork && github.actor != 'dependabot[bot]') }}");
    expect(workflow).toContain("if: env.CAN_DEPLOY == 'true'");
    expect(workflow).toContain("if: env.CAN_DEPLOY != 'true'");
  });

  it('is the only thing that deploys: Vercel does not deploy by itself, which would skip the tests', () => {
    const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
    expect(config.git).toEqual({ deploymentEnabled: false });
  });
});
