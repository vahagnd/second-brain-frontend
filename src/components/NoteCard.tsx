import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DeleteNoteDialog } from './DeleteNoteDialog'
import { deleteNote } from '@/api/notes'
import type { Note, NoteWithScore } from '@/types/note'

interface NoteCardProps {
  note: Note | NoteWithScore
}

function hasScore(note: Note | NoteWithScore): note is NoteWithScore {
  return 'score' in note
}

export function NoteCard({ note }: NoteCardProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)

  const deleteMutation = useMutation({
    mutationFn: () => deleteNote(note.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] })
      toast.success('Note deleted.')
      setDialogOpen(false)
    },
    onError: () => {
      toast.error('Failed to delete note.')
    },
  })

  const isLong = note.content.length > 200
  const displayContent =
    isLong && !expanded ? note.content.slice(0, 200) + '…' : note.content

  return (
    <>
      <div
        className="bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition-shadow p-4 cursor-pointer group"
        onClick={() => navigate(`/notes/${note.id}`)}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap break-words">
              {displayContent}
            </p>
            {isLong && (
              <button
                className="text-xs text-slate-400 hover:text-slate-600 mt-1 underline"
                onClick={(e) => {
                  e.stopPropagation()
                  setExpanded((v) => !v)
                }}
              >
                {expanded ? 'Show less' : 'Show more'}
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {hasScore(note) && (
              <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 text-xs font-medium">
                {Math.round(note.score * 100)}% match
              </Badge>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-slate-400 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => {
                e.stopPropagation()
                setDialogOpen(true)
              }}
              aria-label="Delete note"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <p className="text-xs text-slate-400 mt-2">Note #{note.id}</p>
      </div>

      <DeleteNoteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onConfirm={() => deleteMutation.mutate()}
        isPending={deleteMutation.isPending}
      />
    </>
  )
}
