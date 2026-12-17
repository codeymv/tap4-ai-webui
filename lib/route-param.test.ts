import { expect, it } from 'vitest';

import decodeRouteParam from './route-param';
import toolPath from './tool-path';

it.each([
  ['50%25', '50%'],
  ['a%20b', 'a b'],
  ['c%23', 'c#'],
  ['%2520', '%20'],
  ['%2523', '%23'],
  ['50%', '50%'],
  ['%E0%A4', '%E0%A4'],
])('decodes %s once without failing on malformed input', (value, expected) => {
  expect(decodeRouteParam(value)).toBe(expected);
});

it('round trips raw tool names with encoded delimiters', () => {
  const name = 'a.b 50%/#?';
  expect(decodeRouteParam(toolPath(name).slice('/ai/'.length))).toBe(name);
});
