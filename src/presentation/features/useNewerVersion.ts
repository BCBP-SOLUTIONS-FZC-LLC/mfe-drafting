import { useEffect, useRef, useState } from 'react'
import { useDependencies } from '../dependencies'

/** A-1 is read again on focus only when this long has passed since the last read. */
export const POLL_AFTER_MS = 60_000

/**
 * "A newer AI version exists" for the artefact version the Section shows. Two sources, either is enough:
 * a gateway event for the artefact (ArtefactRegenerated, or SectionCompleted with origin regeneration) that
 * touches this Section, and A-1 read again on window focus once 60 s have passed, whose `current_version.id`
 * differs from the shown one. Polling alone works when no event source is wired.
 */
export function useNewerVersion(artefactId: string | undefined, shownVersionId: string | undefined, sectionRef: string) {
  const { sectionEvents, stored } = useDependencies()
  const [newer, setNewer] = useState<string | null>(null)
  const checkedAt = useRef(0)
  const token = `${artefactId}|${shownVersionId}`

  useEffect(() => {
    if (!artefactId) return
    checkedAt.current = Date.now()
    return sectionEvents.subscribe((event) => {
      const touches = event.artefactId === artefactId && (!event.sectionRef || event.sectionRef === sectionRef)
      if (touches && (event.kind === 'artefact_regenerated' || event.origin === 'regeneration')) setNewer(token)
    })
  }, [sectionEvents, artefactId, sectionRef, token])

  useEffect(() => {
    if (!artefactId || !shownVersionId) return
    const onFocus = () => {
      if (Date.now() - checkedAt.current < POLL_AFTER_MS) return
      checkedAt.current = Date.now()
      stored.get(artefactId, { signal: new AbortController().signal }).then(
        (info) => {
          if (info.currentVersion && info.currentVersion.id !== shownVersionId) setNewer(token)
        },
        // A failed poll says nothing about versions; the next focus tries again.
        () => undefined,
      )
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [stored, artefactId, shownVersionId, token])

  return { newer: newer === token, dismiss: () => setNewer(null) }
}
