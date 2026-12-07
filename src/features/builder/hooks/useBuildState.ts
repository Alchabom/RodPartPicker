import { useReducer } from 'react'
import type { Build, BuildNotes, PartKind, RecommendedPart } from '../types'
import { without } from '../utils/without'
import type { BuildContextValue } from './buildContext'

export interface BuildState {
  build: Build
  // Why each part was recommended; a note goes when its part changes
  notes: BuildNotes
}

export type BuildAction =
  | { type: 'select'; component: PartKind; partId: string }
  | { type: 'remove'; component: PartKind }
  | { type: 'clear' }
  | { type: 'recommend'; parts: RecommendedPart[] }
  | { type: 'load'; state: BuildState }

export const EMPTY_BUILD: BuildState = { build: {}, notes: {} }

export function buildReducer(state: BuildState, action: BuildAction): BuildState {
  switch (action.type) {
    case 'select':
      return { build: { ...state.build, [action.component]: action.partId }, notes: without(state.notes, action.component) }
    case 'remove':
      return { build: without(state.build, action.component), notes: without(state.notes, action.component) }
    case 'clear':
      return EMPTY_BUILD
    case 'recommend':
      return {
        build: Object.fromEntries(action.parts.map((part) => [part.component, part.partId])),
        notes: Object.fromEntries(action.parts.map((part) => [part.component, part.reason])),
      }
    case 'load':
      return action.state
  }
}

type BuildActions = Pick<BuildContextValue, 'selectPart' | 'removePart' | 'clearBuild' | 'loadRecommendation'>

/** The build and its notes, with the editing actions both build providers expose. */
export function useBuildState(init: () => BuildState) {
  const [state, dispatch] = useReducer(buildReducer, undefined, init)
  const actions: BuildActions = {
    selectPart: (component, partId) => dispatch({ type: 'select', component, partId }),
    removePart: (component) => dispatch({ type: 'remove', component }),
    clearBuild: () => dispatch({ type: 'clear' }),
    loadRecommendation: (parts) => dispatch({ type: 'recommend', parts }),
  }
  return { ...state, actions, dispatch }
}
