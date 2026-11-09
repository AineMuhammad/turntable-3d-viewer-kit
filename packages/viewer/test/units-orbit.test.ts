import { describe, expect, it } from 'vitest';
import { lerpAngle, mergeOrbit, parseOrbit, shortestAngleDelta, DEFAULT_ORBIT } from '../src/core/orbit';
import { degrees, parseAngle, parseLength, parseVec3 } from '../src/core/units';
import { isViewName, resolveView } from '../src/core/views';

describe('units', () => {
  it('parses angles in degrees, radians and bare numbers', () => {
    expect(parseAngle('90deg')).toBeCloseTo(Math.PI / 2);
    expect(parseAngle('1.5rad')).toBe(1.5);
    expect(parseAngle('-45')).toBeCloseTo(-Math.PI / 4);
    expect(parseAngle('ninety')).toBeNull();
  });

  it('parses lengths into meters', () => {
    expect(parseLength('2.5m')).toBe(2.5);
    expect(parseLength('250cm')).toBeCloseTo(2.5);
    expect(parseLength('300mm')).toBeCloseTo(0.3);
    expect(parseLength('3')).toBe(3);
    expect(parseLength('-1m')).toBeNull();
  });

  it('parses vectors from strings and arrays', () => {
    expect(parseVec3('0 1.2 -3')).toEqual([0, 1.2, -3]);
    expect(parseVec3('1, 2, 3')).toEqual([1, 2, 3]);
    expect(parseVec3([1, 2, 3])).toEqual([1, 2, 3]);
    expect(parseVec3('1 2')).toBeNull();
    expect(parseVec3([1, Number.NaN, 3])).toBeNull();
  });
});

describe('camera orbit', () => {
  it('parses all three components', () => {
    const orbit = parseOrbit('180deg 60deg 1.5m');
    expect(orbit?.theta).toBeCloseTo(Math.PI);
    expect(orbit?.phi).toBeCloseTo(Math.PI / 3);
    expect(orbit?.radius).toBe(1.5);
  });

  it('treats "auto" and missing tokens as keep-default', () => {
    expect(parseOrbit('auto 45deg auto')).toEqual({ phi: degrees(45), radius: null });
    expect(parseOrbit('90deg')).toEqual({ theta: degrees(90) });
  });

  it('rejects malformed strings', () => {
    expect(parseOrbit('')).toBeNull();
    expect(parseOrbit('1 2 3 4')).toBeNull();
    expect(parseOrbit('left 45deg')).toBeNull();
    expect(parseOrbit('0deg 45deg 0m')).toBeNull();
    expect(parseOrbit(null)).toBeNull();
  });

  it('merges a partial orbit over the defaults', () => {
    expect(mergeOrbit(DEFAULT_ORBIT, { theta: 1 })).toEqual({ ...DEFAULT_ORBIT, theta: 1 });
    expect(mergeOrbit(DEFAULT_ORBIT, null)).toEqual(DEFAULT_ORBIT);
  });

  it('interpolates angles along the shortest arc', () => {
    expect(shortestAngleDelta(degrees(170), degrees(-170))).toBeCloseTo(degrees(20));
    expect(lerpAngle(degrees(350), degrees(10), 0.5)).toBeCloseTo(degrees(360));
  });

});

describe('named views', () => {
  it('maps "back" to the opposite side of the front', () => {
    expect(resolveView('back').theta).toBeCloseTo(Math.PI);
    expect(resolveView('front').theta).toBe(0);
    expect(isViewName('back')).toBe(true);
    expect(isViewName('behind')).toBe(false);
  });
});
