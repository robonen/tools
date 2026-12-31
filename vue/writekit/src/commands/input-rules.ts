import { blockById, caret, inlineText, isCollapsed, nodeInline, nodeSelection } from '../model';
import type { InputRule, Registry } from '../registry';
import type { Command } from '../state';
import { createTransaction } from '../state';

interface CompiledRule {
  readonly blockType: string;
  readonly rule: InputRule;
}

const ruleCache = new WeakMap<Registry, readonly CompiledRule[]>();

function rulesFor(registry: Registry): readonly CompiledRule[] {
  let compiled = ruleCache.get(registry);
  if (!compiled) {
    const list: CompiledRule[] = [];
    for (const def of registry.listBlocks()) {
      for (const rule of def.inputRules ?? [])
        list.push({ blockType: def.type, rule });
    }
    compiled = list;
    ruleCache.set(registry, compiled);
  }
  return compiled;
}

/**
 * Apply the first matching block input-rule at the caret. Rules live on block
 * definitions (`inputRules`) and match the text from the block start to the
 * caret — e.g. `'# '` → heading, `'- '` → bulleted list, `'> '` → quote. Run
 * from the input flow after each text change.
 */
export const applyInputRule: Command = (state, dispatch) => {
  const sel = state.selection;

  if (sel.kind !== 'text' || !isCollapsed(sel) || sel.focus.offset === 0)
    return false;

  const block = blockById(state.doc, sel.focus.blockId);
  const spec = block && state.schema.nodeSpec(block.type);

  if (!block || spec?.content.kind !== 'text' || spec.code)
    return false;

  const rules = rulesFor(state.registry);
  if (rules.length === 0)
    return false;

  const before = inlineText(nodeInline(block)).slice(0, sel.focus.offset);

  for (let i = 0; i < rules.length; i++) {
    const { blockType, rule } = rules[i]!;
    const match = rule.match.exec(before);

    if (!match)
      continue;

    const targetType = rule.type ?? blockType;
    if (block.type === targetType)
      return false; // already that type — leave the typed text alone

    if (dispatch) {
      const targetSpec = state.schema.nodeSpec(targetType);
      const isAtom = targetSpec?.content.kind === 'atom';
      const tr = createTransaction(state)
        .deleteText(block.id, 0, match[0].length)
        .setBlockType(block.id, targetType, rule.attrs ?? state.schema.defaultAttrs(targetType))
        .setSelection(isAtom ? nodeSelection([block.id]) : caret(block.id, 0));
      dispatch(tr);
    }

    return true;
  }

  return false;
};
