import type { App } from 'vue';

// ── What components register ────────────────────────────────────────────────

/** An item of a list-like component (select, radio group, tabs…). */
export interface AgentItem {
  value: unknown;
  label: string;
  disabled?: boolean;
}

/**
 * How a component describes itself to the agent bridge. Composables pass one
 * to `useAgentDescriptor`; every function is read lazily, only while a bridge
 * is looking.
 */
export interface AgentDescriptor {
  /** The component kind, like `'switch'` or `'select'`. */
  kind: string;
  /** The element that names and places the component on the page. */
  element: () => Element | null | undefined;
  /**
   * What a person can see and change, like `{ checked: true }` or
   * `{ value: 'admin', open: false, min: 0, max: 10 }`. Read inside reactive
   * effects, so reads of refs are tracked.
   */
  state: () => Record<string, unknown>;
  /**
   * The actions an agent may run, like `setChecked` or `setValue`. They should
   * go through the same model a click does, tagged `source: 'agent'`.
   */
  actions: Record<string, (...args: never[]) => unknown>;
  /** The items it takes, when it has any. */
  items?: () => readonly AgentItem[];
  /** Whether a person can't use it now. */
  disabled?: () => boolean;
  /** A value that is never shown to the agent, like a password or a PIN. */
  secret?: boolean;
  /**
   * Elements whose contents belong to this component (a popup it renders in a
   * portal, for example): their native fields and buttons are not listed on
   * their own, and their buttons become this component's `buttons`.
   */
  owns?: () => readonly Element[];
}

// ── What the agent sees (the wire format of the standard tools) ─────────────

/** One component as the agent sees it. */
export interface AgentComponent {
  /** Stable reference while the component stays on the page, like `"c4"`. */
  ref: string;
  /** The component kind, like `"select"`. */
  component: string;
  /** Its accessible name. */
  label?: string;
  /** Other text on its row, like the name beside a member's menu. */
  row?: string;
  /** The labelled regions it sits in, like `"Notifications > Email"`. */
  section?: string;
  /** Its items, when there are few; `query` with `within` lists the rest. */
  items?: Array<{ value: string; label: string }>;
  /** How many items `items` leaves out. */
  more?: number;
  /** Text it shows, like a dialog's title and description. */
  text?: string[];
  /** Buttons inside it, for `press`. */
  buttons?: string[];
  /** What `data-agent-confirm` says it does, when a person must approve the change. */
  confirm?: string;
  /** True for a component that left the page, with the state it had. */
  offPage?: boolean;
  /** True while a person can't use it. */
  disabled?: boolean;
  /** The actions it takes now; none while disabled. */
  actions: string[];
  /** Its state, like `checked` or `value`. `"[redacted]"` for a filled secret. */
  [state: string]: unknown;
}

/** One step of `act`. `ref` is a ref, a label, row text, `"Section > Label"` or a kind. */
export interface AgentStep {
  ref: string;
  action: string;
  args?: unknown[];
}

/** A step the agent asks to run, resolved to its component, for `allow` to decide. */
export interface AgentAction {
  ref: string;
  component: string;
  label?: string;
  action: string;
  args: unknown[];
  /** What `data-agent-confirm` says the step does, when a person must approve it. */
  confirm?: string;
}

/** A value a step changed. */
export interface AgentChange {
  component: string;
  label?: string;
  key: string;
  value: unknown;
}

export interface AgentActResult {
  ok: boolean;
  error?: { step: number; message: string };
  steps: Array<{ step: number; ref: string; result?: unknown; changes?: AgentChange[] }>;
  /** Components that showed up while the steps ran, like a field inside a newly opened tab. */
  appeared: AgentComponent[];
  /** Overlays and menus (`open: true`) that are open on the page after the steps. */
  open: AgentComponent[];
  /** Every field's value after the steps, by label (or ref when it has none). */
  values: Record<string, unknown>;
}

export interface AgentQuery {
  /** Whole words matched against labels, row text and item labels. */
  text?: string;
  /** A list whose items to return, by ref or label. */
  within?: string;
  /** Keep one kind, like `"select"`. */
  kind?: string;
  /** Include components that left the page. */
  closed?: boolean;
  /** Items to skip with `within`. */
  from?: number;
}

/** Who changed a component. */
export type ObservedChangeSource = 'mouse' | 'touch' | 'pen' | 'keyboard' | 'programmatic' | 'agent';

/** A change to a component, from a person, the app or the agent. */
export interface ObservedChange {
  ref: string;
  component: string;
  label?: string;
  row?: string;
  key: string;
  /** The new value; `"[redacted]"` for a secret. */
  value: unknown;
  previous: unknown;
  source: ObservedChangeSource;
}

/** Decides whether a step may run. Return `false`, or a promise of it, to refuse. */
export type AgentAllow = (step: AgentAction, context: { signal: AbortSignal }) => boolean | Promise<boolean>;

export interface AgentOptions {
  /**
   * Whether a step may run. Without it, steps on components marked
   * `data-agent-confirm` fail with "Needs a person".
   */
  allow?: AgentAllow;
  /** How long a step waits for `allow`, in milliseconds. @default 300000 */
  timeout?: number;
  /** Where to look for components and native fields. @default document */
  root?: () => ParentNode | null | undefined;
}

export interface AgentTool {
  name: 'act' | 'query' | 'snapshot';
  description: string;
  inputSchema: Record<string, unknown>;
}

/** Per-call options of `act` and `query`. */
export interface AgentCallOptions {
  /** Aborts a step that waits for `allow`. */
  signal?: AbortSignal;
  /** An extra check every step must also pass, like the one `registerTools` adds. */
  allow?: AgentAllow;
}

export interface Agent {
  /** Every component on the page, then the ones that left it. Takes the tool input `{}`, which it ignores. */
  snapshot: (input?: unknown) => AgentComponent[];
  /** Finds components and list items without listing the page. */
  query: (input: AgentQuery, options?: AgentCallOptions) => Promise<AgentComponent[] | { error: string }>;
  /** Runs steps in order as the agent, stopping at the first that fails. */
  act: (input: { steps: AgentStep[] }, options?: AgentCallOptions) => Promise<AgentActResult>;
  /** Reports every change to a component until the returned function runs. */
  subscribe: (listener: (change: ObservedChange) => void) => () => void;
  /** The tools' JSON Schemas, for model APIs and WebMCP. */
  tools: readonly AgentTool[];
  /** Stops listening and forgets every ref. */
  destroy: () => void;
  /** Lets `app.use(agent)` give the app's components to this agent. */
  install: (app: App) => void;
  /** Scopes this agent to the current component subtree (`setup()`). */
  provide: () => void;
}
