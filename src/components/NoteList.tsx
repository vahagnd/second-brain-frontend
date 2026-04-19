import { NoteCard } from './NoteCard'
import { Skeleton } from '@/components/ui/skeleton'
import type { Note, NoteWithScore } from '@/types/note'

interface NoteListProps {
  notes: (Note | NoteWithScore)[]
  isLoading: boolean
  isError: boolean
}

function NoteCardSkeleton() {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-3 w-16 mt-2" />
    </div>
  )
}

export function NoteList({ notes, isLoading, isError }: NoteListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <NoteCardSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="text-center py-12 text-slate-500">
        <p className="text-sm">Failed to load notes. Try refreshing the page.</p>
      </div>
    )
  }

  if (notes.length === 0) {
    return (
      <div className="text-center py-12 text-slate-400">
        <p className="text-sm">No notes yet. Create your first note above!</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {notes.map((note) => (
        <NoteCard key={note.id} note={note} />
      ))}
    </div>
  )
}
