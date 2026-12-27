import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useMenubar } from '../composables/useMenubar';
import { useMenubarContent } from '../composables/useMenubarContent';
import { useMenubarMenu } from '../composables/useMenubarMenu';
import { useMenubarTrigger } from '../composables/useMenubarTrigger';

describe('useMenubar (logic)', () => {
  it('coordinates exclusive open menus, single roving tab stop, and conditional aria-controls', () => {
    const changes: Array<string | undefined> = [];
    const reasons: string[] = [];

    const scope = runComposable(() => {
      const menubar = useMenubar({
        onChange: (val, details) => {
          changes.push(val);
          reasons.push(`${details.reason}:${details.source}`);
        },
      });
      const file = useMenubarMenu({ menubar, value: 'file', id: 'file' });
      const fileTrigger = useMenubarTrigger({ menu: file });
      const fileContent = useMenubarContent({ menu: file });

      const edit = useMenubarMenu({ menubar, value: 'edit', id: 'edit' });
      const editTrigger = useMenubarTrigger({ menu: edit });
      const editContent = useMenubarContent({ menu: edit });

      return { menubar, file, fileTrigger, fileContent, edit, editTrigger, editContent };
    });

    expect(scope.result.menubar.parts.root.value).toMatchObject({
      role: 'menubar',
      'aria-orientation': 'horizontal',
      'data-orientation': 'horizontal',
      dir: 'ltr',
    });

    expect(scope.result.fileTrigger.parts.trigger.value).toMatchObject({
      id: 'file-trigger',
      type: 'button',
      role: 'menuitem',
      'aria-haspopup': 'menu',
      'aria-expanded': false,
      tabindex: 0,
      'data-state': 'closed',
      'data-value': 'file',
    });
    expect(scope.result.editTrigger.parts.trigger.value.tabindex).toBe(-1);
    expect(scope.result.fileTrigger.parts.trigger.value['aria-controls']).toBeUndefined();

    scope.result.menubar.toggleMenu('file', { reason: 'trigger', source: 'user' });
    expect(scope.result.menubar.value.value).toBe('file');
    expect(scope.result.file.open.value).toBe(true);
    expect(scope.result.fileTrigger.parts.trigger.value).toMatchObject({
      'aria-expanded': true,
      'aria-controls': 'file-content',
      'data-state': 'open',
    });
    expect(scope.result.fileContent.parts.content.value).toMatchObject({
      id: 'file-content',
      'aria-labelledby': 'file-trigger',
      role: 'menu',
    });

    // Opening another menu closes the previous one and moves the preferred tab stop.
    scope.result.menubar.openMenu('edit', { reason: 'hover', source: 'user' });
    expect(scope.result.file.open.value).toBe(false);
    expect(scope.result.edit.open.value).toBe(true);
    expect(scope.result.editTrigger.parts.trigger.value.tabindex).toBe(0);
    expect(scope.result.fileTrigger.parts.trigger.value.tabindex).toBe(-1);

    // Stale close from 'file' is ignored while 'edit' is active.
    expect(scope.result.menubar.closeMenu('file')).toBe(false);
    expect(scope.result.menubar.value.value).toBe('edit');

    expect(scope.result.menubar.closeMenu('edit', { reason: 'escape', source: 'user' })).toBe(true);
    expect(scope.result.menubar.value.value).toBeUndefined();
    expect(changes).toEqual(['file', 'edit', undefined]);
    expect(reasons).toEqual(['trigger:user', 'hover:user', 'escape:user']);
    scope.stop();
  });

  it('steps across enabled menus with openAdjacent and respects loop=false', () => {
    const loop = ref(true);
    const editDisabled = ref(true);

    const scope = runComposable(() => {
      const menubar = useMenubar({ loop });
      const file = useMenubarMenu({ menubar, value: 'file' });
      useMenubarTrigger({ menu: file });
      const edit = useMenubarMenu({ menubar, value: 'edit' });
      useMenubarTrigger({ menu: edit, disabled: editDisabled });
      const view = useMenubarMenu({ menubar, value: 'view' });
      useMenubarTrigger({ menu: view });
      return { menubar };
    });

    scope.result.menubar.openMenu('file');
    // Skips disabled 'edit' and lands on 'view'.
    expect(scope.result.menubar.openAdjacent('file', 1, { reason: 'keyboard', source: 'user' })).toBe('view');
    expect(scope.result.menubar.value.value).toBe('view');

    // Wraps around when loop=true.
    expect(scope.result.menubar.openAdjacent('view', 1, { reason: 'keyboard', source: 'user' })).toBe('file');
    expect(scope.result.menubar.value.value).toBe('file');

    // Stops at ends when loop=false.
    loop.value = false;
    expect(scope.result.menubar.openAdjacent('file', -1)).toBeUndefined();
    expect(scope.result.menubar.value.value).toBe('file');
    scope.stop();
  });

  it('supports root disabled, non-native trigger elements, external ref reset to undefined, and onBeforeChange cancel', () => {
    const model = ref<string | undefined>('file');
    const disabled = ref(false);
    let blockNext = false;

    const scope = runComposable(() => {
      const menubar = useMenubar({
        modelValue: model,
        disabled,
        onBeforeChange: (_next, details) => {
          if (blockNext)
            details.cancel();
        },
      });
      const file = useMenubarMenu({ menubar, value: 'file' });
      const trigger = useMenubarTrigger({ menu: file, nativeButton: false });
      return { menubar, trigger };
    });

    expect(scope.result.menubar.value.value).toBe('file');

    // External reset to undefined closes the active menu.
    model.value = undefined;
    expect(scope.result.menubar.value.value).toBeUndefined();

    // Cancelled change is vetoed.
    blockNext = true;
    expect(scope.result.menubar.openMenu('file')).toBe(false);
    expect(scope.result.menubar.value.value).toBeUndefined();
    blockNext = false;

    // Root disabled blocks opening and marks non-native triggers aria-disabled.
    disabled.value = true;
    expect(scope.result.menubar.openMenu('file')).toBe(false);
    expect(scope.result.trigger.parts.trigger.value).toMatchObject({
      'aria-disabled': true,
      'data-disabled': '',
    });
    expect(scope.result.trigger.parts.trigger.value.type).toBeUndefined();
    expect(scope.result.trigger.parts.trigger.value.disabled).toBeUndefined();
    scope.stop();
  });
});
