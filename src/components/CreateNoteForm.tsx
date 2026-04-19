import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { isAxiosError } from 'axios'
import { ChevronDown, ChevronUp, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { createNote } from '@/api/notes'
import type { NoteConflictDetail } from '@/types/note'

export function CreateNoteForm() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [content, setContent] = useState('')

  const mutation = useMutation({
    mutationFn: () => createNote(content.trim()),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['notes'] })
      if (data.created) {
        toast.success('Note saved!')
      } else {
        toast.info('Note already exists.')
      }
      setContent('')
      setOpen(false)
    },
    onError: (error) => {
      if (isAxiosError(error) && error.response?.status === 409) {
        const detail = error.response.data?.detail as NoteConflictDetail | undefined
        const similar = detail?.similar_notes?.[0]
        if (similar) {
          toast.error('Similar note already exists', {
            description: similar.content.slice(0, 120) + (similar.content.length > 120 ? '…' : ''),
          })
        } else {
          toast.error('Similar note already exists.')
        }
      } else {
        toast.error('Failed to save note. Please try again.')
      }
    },
  })

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <button
        className="w-full flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        onClick={() => setOpen((v) => !v)}
      >
        <Plus className="h-4 w-4 text-slate-500" />
        New Note
        {open ? (
          <ChevronUp className="h-4 w-4 text-slate-400 ml-auto" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-400 ml-auto" />
        )}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-slate-100">
          <Textarea
            className="mt-3 min-h-28 resize-none text-sm"
            placeholder="Write your note here…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            autoFocus
          />
          <div className="flex justify-end">
            <Button
              onClick={() => mutation.mutate()}
              disabled={!content.trim() || mutation.isPending}
              className="bg-slate-900 text-white hover:bg-slate-700"
            >
              {mutation.isPending ? 'Saving…' : 'Save Note'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
