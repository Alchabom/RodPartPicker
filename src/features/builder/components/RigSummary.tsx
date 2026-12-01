import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@components/ui/button'
import { formatPrice } from '@utils/formatPrice'
import { COMPONENTS, COMPONENT_INFO } from '../utils/components'
import { useBuild } from '../hooks/useBuild'
import { useBuildCheck } from '../hooks/useBuildCheck'
import { useCatalog } from '../hooks/useCatalog'
import { partFullName, rigTotal } from '../utils/format'
import { nextStep } from '../utils/steps'
import { BuildHeader } from './BuildHeader'
import { BuildSteps } from './BuildSteps'
import { CopyPublishedIntent } from './CopyPublishedIntent'
import { PublishControls } from './PublishControls'
import { QuestionnaireDialog } from './QuestionnaireDialog'
import { SaveDraftButton } from './SaveDraftButton'
import { KnotBanner } from './KnotBanner'
import { RigItem } from './RigItem'

/**
 * The end of the guided builder: the rig's five parts down a fly line, with
 * Change on each. "Your rig is ready" once all five fit; "Almost there" when a
 * part no longer fits, with the reason beside it and a way to fix it.
 */
export function RigSummary() {
  const buildState = useBuild()
  const { build, notes, basePath, clearBuild } = buildState
  const { getBrand, getPart } = useCatalog()
  const { flags, failed } = useBuildCheck()
  const navigate = useNavigate()
  const [questionnaireOpen, setQuestionnaireOpen] = useState(false)

  const parts = COMPONENTS.map((component) => ({ component, part: getPart(build[component.type]) }))
  // Parts the catalog no longer has count as empty, for picking and for Continue
  const livePicks = Object.fromEntries(parts.flatMap(({ component, part }) => (part ? [[component.type, part.id]] : [])))
  const pickedCount = Object.keys(livePicks).length
  const hasFlags = Object.keys(flags.byPart).length > 0 || flags.buildWide.length > 0
  const complete = pickedCount === COMPONENTS.length && !hasFlags
  const next = nextStep(livePicks, 'tippet')
  const nextInfo = next === 'summary' ? undefined : COMPONENT_INFO[next]
  const total = rigTotal(build, getPart)
  const rod = parts[0].part

  const heading = complete ? 'Your rig is ready' : hasFlags ? 'Almost there' : `${pickedCount} of ${COMPONENTS.length} picked`
  const messages = [...COMPONENTS.flatMap((c) => flags.byPart[c.type] ?? []), ...flags.buildWide]

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      {buildState.kind === 'draft' && <CopyPublishedIntent />}
      <BuildHeader />
      <BuildSteps current="summary" />

      <h1 className="mt-8 text-[28px] font-medium text-olive">{heading}</h1>
      {complete && rod && (
        <p className="mt-1 text-ink-2">
          Five parts, matched to your {rod.specs['Line Wt']} {partFullName(rod, getBrand)}.
        </p>
      )}
      {failed && <p className="mt-1 text-sm text-ink-2">Couldn't check the rig</p>}

      {messages.length > 0 && <KnotBanner messages={messages} />}

      {/* The rig down its line: a guide ring per part */}
      <ol aria-label="Your rig" className="relative mt-8 mb-16">
        {parts.map(({ component, part }, i) => (
          <RigItem
            key={component.type}
            component={component}
            part={part}
            last={i === parts.length - 1}
            flagged={flags.byPart[component.type]}
            note={notes[component.type]}
            step={`${basePath}/${component.type}`}
          />
        ))}
      </ol>

      <div className="mt-8 flex justify-between border-t border-hairline pt-4 font-medium">
        <span>Total</span>
        <span className="tabular-nums">{formatPrice(total)}</span>
      </div>

      <div className="mt-8 flex flex-wrap items-start gap-4">
        {nextInfo && (
          <Button asChild size="lg">
            <Link to={`${basePath}/${nextInfo.type}`}>
              Continue: choose {nextInfo.article} {nextInfo.label.toLowerCase()}
            </Link>
          </Button>
        )}
        {buildState.kind === 'draft' ? (
          <SaveDraftButton variant={nextInfo ? 'secondary' : 'primary'} />
        ) : (
          <PublishControls id={buildState.id} name={buildState.name} build={build} />
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-4 text-sm">
        <Button
          variant="link"
          onClick={() => {
            clearBuild()
            navigate(`${basePath}/rod`)
          }}
        >
          Start over
        </Button>
        <Button
          variant="link"
          // The answers replace the rig once they're in, so it isn't cleared here
          onClick={() => setQuestionnaireOpen(true)}
        >
          Retake the questions
        </Button>
      </div>

      <QuestionnaireDialog open={questionnaireOpen} onOpenChange={setQuestionnaireOpen} />
    </main>
  )
}
