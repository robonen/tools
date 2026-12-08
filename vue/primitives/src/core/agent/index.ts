// The agent bridge: opt-in. Nothing here runs, and components register
// nothing, until an agent is installed with `app.use(createAgent())` or
// `app.use(AgentPlugin)`.
export { useAgentDescriptor } from './descriptor';
export {
  CONFIRM_MARK,
  HIDDEN_MARK,
  SECRET_MARK,
  SECTION_MARK,
} from './dom';
export { createAgent } from './engine';
export { AgentPlugin, type AgentPluginOptions, useAgent } from './plugin';
export { agentTools } from './tools';
export type {
  Agent,
  AgentAction,
  AgentActResult,
  AgentAllow,
  AgentCallOptions,
  AgentChange,
  AgentComponent,
  AgentDescriptor,
  AgentItem,
  AgentOptions,
  AgentQuery,
  AgentStep,
  AgentTool,
  ObservedChange,
  ObservedChangeSource,
} from './types';
export { registerTools } from './webmcp';
