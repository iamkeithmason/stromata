import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { sameSections } from '@/scripts/lib/sections.mjs'
import { samePick } from '@/scripts/lib/begin-with.mjs'
import { draftState } from '@/scripts/lib/paragraphs.mjs'
import { bioLane } from '@/scripts/lib/author-bios.mjs'

/**
 * Editorial proposals waiting on Keith: sections, paragraph breaks, "Begin
 * with" picks and drafted author bios. Shared by the review queue and the Overview so the two cannot
 * disagree. Reads the proposals only (small documents, never a body). Null
 * means the query failed, which is not the same as none waiting.
 */
export async function countEditorialWaiting(
  supabase: SupabaseClient
): Promise<{ sections: number | null; paragraphs: number | null; beginWith: number | null; authorBios: number | null }> {
  const [sections, paragraphs, beginWith, authorBios] = await Promise.all([
    supabase.from('texts').select('sections_draft, sections').not('sections_draft', 'is', null),
    supabase.from('texts').select('paragraphs_draft').not('paragraphs_draft', 'is', null),
    supabase.from('authors').select('begin_with_draft, begin_with').not('begin_with_draft', 'is', null),
    supabase
      .from('author_bio_drafts')
      .select('draft, state, author:authors!inner(bio, bio_source)')
      .eq('state', 'pending')
      .not('draft', 'is', null),
  ])
  return {
    sections: sections.error
      ? null
      : (sections.data as { sections_draft: unknown; sections: unknown }[])
          .filter(r => !sameSections(r.sections_draft, r.sections)).length,
    paragraphs: paragraphs.error
      ? null
      : (paragraphs.data as { paragraphs_draft: unknown }[])
          .filter(r => draftState(r.paragraphs_draft) === 'pending').length,
    beginWith: beginWith.error
      ? null
      : (beginWith.data as { begin_with_draft: { skipped?: boolean } | null; begin_with: unknown }[])
          .filter(r => !r.begin_with_draft?.skipped && !samePick(r.begin_with_draft, r.begin_with)).length,
    authorBios: authorBios.error
      ? null
      : (authorBios.data as unknown as { draft: string; state: string; author: { bio: string | null; bio_source: string | null } }[])
          .filter(r => bioLane(r.author, r) === 'pending').length,
  }
}
