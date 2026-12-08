import { describe, expect, it, vi } from 'vitest';
import {
  dispatchAnimationEvent,
  getAnimationName,
  getMotionDuration,
  isAnimatable,
  onAnimationSettle,
  shouldSuspendUnmount,
} from '.';

describe('getAnimationName', () => {
  it('returns "none" for undefined element', () => {
    expect(getAnimationName(undefined)).toBe('none');
  });

  it('returns the animation name from inline style', () => {
    const el = document.createElement('div');
    el.style.animationName = 'fadeIn';
    document.body.appendChild(el);

    expect(getAnimationName(el)).toBe('fadeIn');

    document.body.removeChild(el);
  });
});

describe('isAnimatable', () => {
  it('returns false for undefined element', () => {
    expect(isAnimatable(undefined)).toBe(false);
  });

  it('returns false for element with no animation or transition', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);

    expect(isAnimatable(el)).toBe(false);

    document.body.removeChild(el);
  });
});

describe('shouldSuspendUnmount', () => {
  it('returns false for undefined element', () => {
    expect(shouldSuspendUnmount(undefined, 'none')).toBe(false);
  });

  it('returns false for element with no animation/transition', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);

    expect(shouldSuspendUnmount(el, 'none')).toBe(false);

    document.body.removeChild(el);
  });
});

describe('transitions', () => {
  function styled(style: Partial<CSSStyleDeclaration>) {
    const el = document.createElement('div');
    Object.assign(el.style, style);
    document.body.appendChild(el);
    return el;
  }

  it('counts `all` with a duration as a transition', () => {
    const el = styled({ transitionProperty: 'all', transitionDuration: '0.2s' });

    expect(isAnimatable(el)).toBe(true);
    expect(shouldSuspendUnmount(el, 'none')).toBe(true);
    el.remove();
  });

  it('ignores a transition without a duration', () => {
    const el = styled({ transitionProperty: 'opacity', transitionDuration: '0s' });

    expect(shouldSuspendUnmount(el, 'none')).toBe(false);
    el.remove();
  });

  it('measures the longest transition or animation, delays included', () => {
    const el = styled({
      transitionProperty: 'opacity, height',
      transitionDuration: '100ms, 0.3s',
      transitionDelay: '0s, 50ms',
      animationName: 'fade',
      animationDuration: '200ms',
      animationIterationCount: '2',
    });

    expect(getMotionDuration(el)).toBe(400);
    el.style.animationIterationCount = 'infinite';
    expect(getMotionDuration(el)).toBe(350);
    expect(getMotionDuration(undefined)).toBe(0);
    el.remove();
  });

  it('settles on the end of the longest transition only', () => {
    const el = styled({ transitionProperty: 'opacity, height', transitionDuration: '100ms, 300ms' });
    const callback = vi.fn();
    const end = (elapsedTime: number) => Object.assign(new Event('transitionend'), { elapsedTime });

    onAnimationSettle(el, { onSettle: callback });
    el.dispatchEvent(end(0.1));
    expect(callback).not.toHaveBeenCalled();
    el.dispatchEvent(end(0.3));
    expect(callback).toHaveBeenCalledOnce();
    el.remove();
  });
});

describe('dispatchAnimationEvent', () => {
  it('dispatches a custom event on the element', () => {
    const el = document.createElement('div');
    const handler = vi.fn();

    el.addEventListener('enter', handler);
    dispatchAnimationEvent(el, 'enter');

    expect(handler).toHaveBeenCalledOnce();
  });

  it('does not throw for undefined element', () => {
    expect(() => dispatchAnimationEvent(undefined, 'leave')).not.toThrow();
  });

  it('dispatches non-bubbling event', () => {
    const el = document.createElement('div');
    const parent = document.createElement('div');
    const handler = vi.fn();

    parent.appendChild(el);
    parent.addEventListener('enter', handler);
    dispatchAnimationEvent(el, 'enter');

    expect(handler).not.toHaveBeenCalled();
  });
});

describe('onAnimationSettle', () => {
  it('returns a cleanup function', () => {
    const el = document.createElement('div');
    const cleanup = onAnimationSettle(el, { onSettle: vi.fn() });

    expect(typeof cleanup).toBe('function');
    cleanup();
  });

  it('calls onSettle callback on transitionend', () => {
    const el = document.createElement('div');
    const callback = vi.fn();

    onAnimationSettle(el, { onSettle: callback });
    el.dispatchEvent(new Event('transitionend'));

    expect(callback).toHaveBeenCalledOnce();
  });

  it('calls onSettle callback on transitioncancel', () => {
    const el = document.createElement('div');
    const callback = vi.fn();

    onAnimationSettle(el, { onSettle: callback });
    el.dispatchEvent(new Event('transitioncancel'));

    expect(callback).toHaveBeenCalledOnce();
  });

  it('calls onStart callback on animationstart', () => {
    const el = document.createElement('div');
    const startCallback = vi.fn();

    onAnimationSettle(el, {
      onSettle: vi.fn(),
      onStart: startCallback,
    });

    el.dispatchEvent(new Event('animationstart'));

    expect(startCallback).toHaveBeenCalledOnce();
  });

  it('removes all listeners on cleanup', () => {
    const el = document.createElement('div');
    const callback = vi.fn();

    const cleanup = onAnimationSettle(el, { onSettle: callback });
    cleanup();

    el.dispatchEvent(new Event('transitionend'));
    el.dispatchEvent(new Event('transitioncancel'));

    expect(callback).not.toHaveBeenCalled();
  });
});
