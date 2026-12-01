import { useEffect } from 'react'
import { Outlet } from 'react-router'
import { getComponentInfo } from '../utils/components'
import type { Build, BuildNotes } from '../types'
import { BuildContext } from './buildContext'
import { useBuildState, type BuildState } from './useBuildState'
import { DRAFT_CHANGE_EVENT, DRAFT_KEY as STORAGE_KEY, NOTES_KEY } from '../utils/draftStorage'

function readStorage(key: string): object {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(key) ?? '{}')
    return typeof raw === 'object' && raw !== null ? raw : {}
  } catch {
    return {}
  }
}

function writeStorage(key: string, value: object) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage unavailable (private mode, quota) — build still works in memory
  }
  // The header's Builder count reads the draft from storage
  if (key === STORAGE_KEY) window.dispatchEvent(new Event(DRAFT_CHANGE_EVENT))
}

// Keep only well-formed entries; ids missing from the catalog resolve to no part
function loadBuild(): Build {
  const build: Build = {}
  for (const [component, partId] of Object.entries(readStorage(STORAGE_KEY))) {
    const info = getComponentInfo(component)
    if (info && typeof partId === 'string' && partId.startsWith(`${info.type}-`)) {
      build[info.type] = partId
    }
  }
  return build
}

function loadNotes(): BuildNotes {
  const notes: BuildNotes = {}
  for (const [component, note] of Object.entries(readStorage(NOTES_KEY))) {
    const info = getComponentInfo(component)
    if (info && typeof note === 'string') notes[info.type] = note
  }
  return notes
}

function loadState(): BuildState {
  return { build: loadBuild(), notes: loadNotes() }
}

export function LocalBuildProvider() {
  const { build, notes, actions, dispatch } = useBuildState(loadState)

  useEffect(() => writeStorage(STORAGE_KEY, build), [build])
  useEffect(() => writeStorage(NOTES_KEY, notes), [notes])

  // Another tab changed the draft: follow it, so this tab shows the same parts
  // as the header's count and its next pick doesn't overwrite the other tab's
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === NOTES_KEY || event.key === null) {
        dispatch({ type: 'load', state: loadState() })
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [dispatch])

  // Written to storage right away, not only from the effects: saving a draft
  // clears it and then navigates away, which can unmount this provider before
  // the effects for the cleared state run
  const clearBuild = () => {
    writeStorage(STORAGE_KEY, {})
    writeStorage(NOTES_KEY, {})
    actions.clearBuild()
  }

  return (
    <BuildContext value={{ kind: 'draft', build, notes, basePath: '/builder', ...actions, clearBuild }}>
      <Outlet />
    </BuildContext>
  )
}
