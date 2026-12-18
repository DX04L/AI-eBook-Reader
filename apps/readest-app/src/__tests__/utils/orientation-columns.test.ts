import { describe, expect, it } from 'vitest';
import { limitColumnsToOrientation, type RendererLayout } from '@/utils/duo';

const layout: RendererLayout = {
  maxColumnCount: 2,
  maxInlineSize: 720,
  spreadMode: 'auto',
  columnGapPx: 0,
};

describe('limitColumnsToOrientation', () => {
  it('shows one page in a portrait window', () => {
    expect(limitColumnsToOrientation(layout, 1080, 1920).maxColumnCount).toBe(1);
  });
  it('keeps the two-page setting in a landscape window', () => {
    expect(limitColumnsToOrientation(layout, 1920, 1080)).toBe(layout);
  });
});
