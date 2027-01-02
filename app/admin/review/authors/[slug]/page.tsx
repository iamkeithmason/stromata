import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import { loadBioQueue, nextToReview } from '@/lib/review/bio-queue'
import { bioToEdit } from '@/scripts/lib/author-bios.mjs'
import BioEditor from './BioEditor'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Author bio · Review queue' }

type Props = { params: Promise<{ slug: string }> }

export default async function AuthorBioPage({ params }: Props) {
  const { slug } = await params
  const queue = await loadBioQueue(createServerClient())
  const author = queue?.find(a => a.slug === slug)
  if (queue && !author) notFound()

  return (
    <main>
      <div className="mb-2">
        <Link href="/admin/review/authors" className="inline-block py-3.5 text-xs text-stone-500 hover:text-stone-800">← Author bios</Link>
      </div>
      {!queue || !author ? (
        <p className="text-sm text-amber-800">This bio could not be loaded just now. Reload to try again.</p>
      ) : (
        <BioEditor
          key={author.id}
          id={author.id}
          name={author.name}
          slug={author.slug}
          years={
            author.birth_year == null && author.death_year == null
              ? null
              : `${author.birth_year ?? '?'}–${author.death_year ?? '?'}`
          }
          tradition={author.tradition}
          texts={author.texts}
          liveBio={author.bio}
          liveSource={author.bio_source}
          initial={bioToEdit(author, author.review) as string}
          initialLane={author.lane}
          next={nextToReview(queue, author.slug)}
        />
      )}
    </main>
  )
}
