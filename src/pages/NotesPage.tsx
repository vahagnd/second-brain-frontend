import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Brain } from 'lucide-react'
import { getNotes } from '@/api/notes'
import { NoteList } from '@/components/NoteList'
import { SearchBar } from '@/components/SearchBar'
import { CreateNoteForm } from '@/components/CreateNoteForm'
import { Separator } from '@/components/ui/separator'

interface SearchParams {
  search?: string
  search_type?: 'semantic' | 'like'
  top_k?: number
}

export function NotesPage() {
  const [searchParams, setSearchParams] = useState<SearchParams>({})

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ['notes', searchParams],
    queryFn: () => getNotes(searchParams),
  })

  const notes = data?.items ?? []
  const total = data?.total ?? 0
  const isSearchActive = Boolean(searchParams.search)

  const handleSearch = (query: string, searchType: 'semantic' | 'like', topK: number) => {
    setSearchParams({
      search: query,
      search_type: searchType,
      ...(searchType === 'semantic' ? { top_k: topK } : {}),
    })
  }

  const handleClear = () => {
    setSearchParams({})
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-slate-900">
            <Brain className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Second Brain
            </h1>
            <p className="text-sm text-slate-500">Your personal knowledge base</p>
          </div>
        </div>

        <Separator />

        {/* Create Note */}
        <CreateNoteForm />

        {/* Search */}
        <SearchBar
          onSearch={handleSearch}
          onClear={handleClear}
          isSearching={isFetching && isSearchActive}
        />

        {/* Notes count */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            {isSearchActive
              ? `${total} result${total !== 1 ? 's' : ''} for "${searchParams.search}"`
              : `${total} note${total !== 1 ? 's' : ''}`}
          </p>
          {isSearchActive && (
            <button
              className="text-xs text-slate-400 hover:text-slate-600 underline"
              onClick={handleClear}
            >
              Clear search
            </button>
          )}
        </div>

        {/* Notes list */}
        <NoteList notes={notes} isLoading={isLoading} isError={isError} />
      </div>
    </div>
  )
}
