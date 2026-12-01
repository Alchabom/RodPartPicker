import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CAST_ROUTE } from '../utils/castGeometry'
import { RidgeScene } from './RidgeScene'

const drawPath = (container: HTMLElement) => container.querySelector('mask path') as SVGPathElement

describe('RidgeScene', () => {
  it('hides the cast below lg, where the crop would cut it', () => {
    render(<RidgeScene />)
    const cast = screen.getByTestId('cast')
    expect(cast).toHaveClass('hidden')
    expect(cast).toHaveClass('lg:block')
  })

  it('draws the cast in only when asked, and only with motion allowed', () => {
    const { container, rerender } = render(<RidgeScene drawCast />)
    expect(drawPath(container).getAttribute('class')).toBe('motion-safe:animate-cast')
    rerender(<RidgeScene />)
    expect(drawPath(container).getAttribute('class') ?? '').not.toContain('animate-cast')
  })

  it('hides the rod, its guides and the angler in the boat below lg too', () => {
    render(<RidgeScene />)
    for (const id of ['rod', 'guides', 'reel', 'angler']) {
      expect(screen.getByTestId(id)).toHaveClass('hidden')
      expect(screen.getByTestId(id)).toHaveClass('lg:block')
    }
  })

  it('draws five guides on the rod, each a ring on two legs', () => {
    render(<RidgeScene />)
    const guides = screen.getByTestId('guides')
    expect(guides.querySelectorAll('circle')).toHaveLength(5)
    expect(guides.querySelectorAll('path')).toHaveLength(10)
  })

  it('draws the rod and guides at once, and only the line in', () => {
    const { container } = render(<RidgeScene drawCast />)
    expect(screen.getByTestId('cast')).toHaveAttribute('mask')
    expect(screen.getByTestId('rod')).not.toHaveAttribute('mask')
    expect(screen.getByTestId('guides')).not.toHaveAttribute('mask')
    expect(drawPath(container).getAttribute('d')).toBe(CAST_ROUTE)
  })

  it('draws the drop again in front of the near ridge, only from lg, cast in with the line', () => {
    render(<RidgeScene drawCast />)
    const drop = screen.getByTestId('drop')
    expect(drop).toHaveClass('hidden')
    expect(drop).toHaveClass('lg:block')
    expect(drop).toHaveClass('fill-belly')
    expect(drop.previousElementSibling).toHaveClass('fill-haze-5')
    expect(drop.getAttribute('mask')).toBe(screen.getByTestId('cast').getAttribute('mask'))
  })

  it('hangs a reel on the rod in the rod\'s own color: a foot, a spool and a handle', () => {
    render(<RidgeScene />)
    const reel = screen.getByTestId('reel')
    expect(reel.querySelector('path')).toHaveClass('stroke-dorsal-band')
    const circles = reel.querySelectorAll('circle')
    expect(circles).toHaveLength(2)
    for (const c of circles) expect(c).toHaveClass('fill-dorsal-band')
  })

  it('has no fly dot: the line ends in the steps below', () => {
    render(<RidgeScene />)
    expect(screen.getByTestId('cast').querySelector('circle')).toBeNull()
  })
})
