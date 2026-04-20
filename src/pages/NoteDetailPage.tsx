import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { getNoteById, deleteNote } from '@/api/notes'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { DeleteNoteDialog } from '@/components/DeleteNoteDialog'

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function NoteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)

  const noteId = Number(id)

  const { data: note, isLoading, isError } = useQuery({
    queryKey: ['note', noteId],
    queryFn: () => getNoteById(noteId),
    enabled: !isNaN(noteId),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteNote(noteId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] })
      toast.success('Note deleted.')
      navigate('/')
    },
    onError: () => {
      toast.error('Failed to delete note.')
    },
  })

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Back button */}
        <button
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors"
          onClick={() => navigate('/')}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to notes
        </button>

        {isLoading && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-48" />
            <Separator />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
          </div>
        )}

        {isError && (
          <div className="text-center py-12 text-slate-500">
            <p className="text-sm">Failed to load note. It may have been deleted.</p>
            <Button variant="link" className="mt-2" onClick={() => navigate('/')}>
              Go back to notes
            </Button>
          </div>
        )}

        {note && (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Note #{note.id}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                created_at: {formatDate(note.created_at)}
              </p>
              {note.updated_at && note.updated_at !== note.created_at && (
                <p className="text-sm text-slate-500 mt-0.5">
                  updated_at: {formatDate(note.updated_at)}
                </p>
              )}
            </div>

            <Separator />

            <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
              {note.content}
            </p>

            <div className="flex justify-end pt-2">
              <Button
                variant="destructive"
                onClick={() => setDialogOpen(true)}
                className="gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Delete Note
              </Button>
            </div>
          </div>
        )}
      </div>

      <DeleteNoteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onConfirm={() => deleteMutation.mutate()}
        isPending={deleteMutation.isPending}
      />
    </div>
  )
}
