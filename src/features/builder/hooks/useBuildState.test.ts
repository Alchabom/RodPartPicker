import { describe, expect, it } from 'vitest'
import { EMPTY_BUILD, buildReducer, type BuildState } from './useBuildState'

const recommended: BuildState = {
  build: { rod: 'rod-1', reel: 'reel-2' },
  notes: { rod: 'Short and light', reel: 'Balances the rod' },
}

describe('buildReducer', () => {
  it('selecting a part replaces it and drops its note', () => {
    const next = buildReducer(recommended, { type: 'select', component: 'rod', partId: 'rod-9' })
    expect(next).toEqual({ build: { rod: 'rod-9', reel: 'reel-2' }, notes: { reel: 'Balances the rod' } })
  })

  it('removing a part drops it and its note', () => {
    const next = buildReducer(recommended, { type: 'remove', component: 'reel' })
    expect(next).toEqual({ build: { rod: 'rod-1' }, notes: { rod: 'Short and light' } })
  })

  it('clears everything', () => {
    expect(buildReducer(recommended, { type: 'clear' })).toEqual(EMPTY_BUILD)
  })

  it('a recommendation replaces the build and sets every note', () => {
    const next = buildReducer(recommended, {
      type: 'recommend',
      parts: [{ component: 'line', partId: 'line-3', reason: 'Floats' }],
    })
    expect(next).toEqual({ build: { line: 'line-3' }, notes: { line: 'Floats' } })
  })
})
