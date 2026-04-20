import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Brain, ChevronLeft, ChevronRight } from 'lucide-react'
import { getNotes } from '@/api/notes'
import { NoteList } from '@/components/NoteList'
import { SearchBar } from '@/components/SearchBar'
import { CreateNoteForm } from '@/components/CreateNoteForm'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type SortBy = 'id' | 'content' | 'created_at' | 'updated_at'
type OrderBy = 'asc' | 'desc'
type PageLimit = 5 | 10 | 15 | 20

const PAGE_LIMIT_OPTIONS: PageLimit[] = [5, 10, 15, 20]

interface SearchParams {
  search?: string
  search_type?: 'semantic' | 'like'
  top_k?: number
}

export function NotesPage() {
  const [searchParams, setSearchParams] = useState<SearchParams>({})
  const [sortBy, setSortBy] = useState<SortBy>('id')
  const [orderBy, setOrderBy] = useState<OrderBy>('desc')
  const [limit, setLimit] = useState<PageLimit>(5)
  const [page, setPage] = useState(1)

  const isSemanticSearch =
    Boolean(searchParams.search) && searchParams.search_type === 'semantic'

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ['notes', searchParams, sortBy, orderBy, limit, page],
    queryFn: () =>
      getNotes({
        ...searchParams,
        sort_by: sortBy,
        order_by: orderBy,
        limit,
        page,
      }),
  })

  const notes = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = data?.pages ?? 1
  const currentPage = data?.page ?? page
  const isSearchActive = Boolean(searchParams.search)

  const handleSearch = (query: string, searchType: 'semantic' | 'like', topK: number) => {
    setPage(1)
    setSearchParams({
      search: query,
      search_type: searchType,
      ...(searchType === 'semantic' ? { top_k: topK } : {}),
    })
  }

  const handleClear = () => {
    setPage(1)
    setSearchParams({})
  }

  const handleSortByChange = (value: SortBy | null) => {
    if (!value) return
    setPage(1)
    setSortBy(value)
  }

  const handleOrderByChange = (value: OrderBy | null) => {
    if (!value) return
    setPage(1)
    setOrderBy(value)
  }

  const handleLimitChange = (value: string | null) => {
    if (!value) return
    setPage(1)
    setLimit(Number(value) as PageLimit)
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

        {/* Notes count + sort controls */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-sm text-slate-500">
            {isSearchActive
              ? `${total} result${total !== 1 ? 's' : ''} for "${searchParams.search}"`
              : `${total} note${total !== 1 ? 's' : ''}`}
          </p>

          <div className="flex items-center gap-2">
            {/* Sort controls — hidden for semantic search since results are ordered by score */}
            {!isSemanticSearch && (
              <>
                <Select value={sortBy} onValueChange={handleSortByChange}>
                  <SelectTrigger className="h-8 w-36 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="id">Sort: ID</SelectItem>
                    <SelectItem value="content">Sort: Content</SelectItem>
                    <SelectItem value="created_at">Sort: Created</SelectItem>
                    <SelectItem value="updated_at">Sort: Updated</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={orderBy} onValueChange={handleOrderByChange}>
                  <SelectTrigger className="h-8 w-24 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desc">Desc</SelectItem>
                    <SelectItem value="asc">Asc</SelectItem>
                  </SelectContent>
                </Select>
              </>
            )}

            {/* Page limit selector — always visible */}
            <Select value={String(limit)} onValueChange={handleLimitChange}>
              <SelectTrigger className="h-8 w-20 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_LIMIT_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={String(opt)}>
                    {opt} / page
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {isSearchActive && (
              <button
                className="text-xs text-slate-400 hover:text-slate-600 underline"
                onClick={handleClear}
              >
                Clear search
              </button>
            )}
          </div>
        </div>

        {/* Notes list */}
        <NoteList notes={notes} isLoading={isLoading} isError={isError} />

        {/* Pagination */}
        {!isLoading && !isError && totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1 || isFetching}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-slate-500 tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages || isFetching}
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
