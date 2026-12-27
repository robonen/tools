import { MEDIUM, QrCodeDataType, encodeText } from '@robonen/encoding';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import { axeViolations, mountFixture, unmountAll } from '../../../../test/kit';
import { QrCodeCells, QrCodeLogo, QrCodeRoot } from '../index';

const SVG_NS = 'http://www.w3.org/2000/svg';

describe('QrCode (VDOM component API)', () => {
  afterEach(unmountAll);

  it('supports custom #cell slot per dark data module and `<image>` src logo knockout toggle', async () => {
    const qr = encodeText('slot', MEDIUM);
    let dataModules = 0;
    for (let y = 0; y < qr.size; y++) {
      for (let x = 0; x < qr.size; x++) {
        if (qr.getModule(x, y) && qr.getType(x, y) !== QrCodeDataType.Position)
          dataModules++;
      }
    }

    const Host = defineComponent({
      setup() {
        return () =>
          h('div', [
            h(
              QrCodeRoot,
              { value: 'slot', errorCorrection: 'M', label: 'Slotted QR', class: 'slot-qr' },
              {
                default: () =>
                  h(QrCodeCells, null, {
                    cell: (slotProps: { cx: number; cy: number }) =>
                      h('circle', { cx: slotProps.cx, cy: slotProps.cy, r: 0.4, class: 'slotted-cell' }),
                  }),
              },
            ),
            h(
              QrCodeRoot,
              { value: 'logo knockout test value', errorCorrection: 'H', label: 'Logo QR', class: 'logo-qr' },
              {
                default: () => [
                  h(QrCodeCells, { includeMarkers: true }),
                  h(QrCodeLogo, { src: 'data:image/png;base64,iVBORw0KGgo=', size: 0.3 }),
                ],
              },
            ),
          ]);
      },
    });

    const { el } = await mountFixture(Host);
    await nextTick();

    expect(el.querySelectorAll('.slot-qr circle.slotted-cell').length).toBe(dataModules);

    const img = el.querySelector<SVGImageElement>('.logo-qr [data-qr-logo] image')!;
    expect(img).not.toBeNull();
    expect(img.namespaceURI).toBe(SVG_NS);
    expect(img.getAttribute('href')).toContain('data:image/png');
    expect(await axeViolations(el)).toEqual([]);
  });
});
