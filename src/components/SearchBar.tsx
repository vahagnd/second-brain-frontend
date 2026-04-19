import { useState } from 'react'
import { Search, X, Minus, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const TOP_K_MIN = 1
const TOP_K_MAX = 20
const TOP_K_DEFAULT = 5

interface SearchBarProps {
  onSearch: (query: string, searchType: 'semantic' | 'like', topK: number) => void
  onClear: () => void
  isSearching: boolean
}

export function SearchBar({ onSearch, onClear, isSearching }: SearchBarProps) {
  const [query, setQuery] = useState('')
  const [searchType, setSearchType] = useState<'semantic' | 'like'>('semantic')
  const [topK, setTopK] = useState(TOP_K_DEFAULT)

  const handleSearch = () => {
    if (query.trim()) {
      onSearch(query.trim(), searchType, topK)
    }
  }

  const handleClear = () => {
    setQuery('')
    onClear()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const decrement = () => setTopK((v) => Math.max(TOP_K_MIN, v - 1))
  const increment = () => setTopK((v) => Math.min(TOP_K_MAX, v + 1))

  return (
    <div className="flex flex-wrap gap-2">
      <div className="relative flex-1 min-w-40">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
        <Input
          className="pl-9 pr-4"
          placeholder="Search your notes…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>

      <Select
        value={searchType}
        onValueChange={(v) => setSearchType(v as 'semantic' | 'like')}
      >
        <SelectTrigger className="w-36">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="semantic">semantic</SelectItem>
          <SelectItem value="like">like</SelectItem>
        </SelectContent>
      </Select>

      {/* Top-K stepper — only shown for semantic search */}
      {searchType === 'semantic' && (
        <div className="flex items-center gap-1 border border-slate-200 rounded-md bg-white px-2 h-9">
          <span className="text-xs text-slate-500 mr-1 select-none">Top K</span>
          <button
            type="button"
            className="h-5 w-5 flex items-center justify-center rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
            onClick={decrement}
            disabled={topK <= TOP_K_MIN}
            aria-label="Decrease top K"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="w-6 text-center text-sm font-medium text-slate-800 tabular-nums select-none">
            {topK}
          </span>
          <button
            type="button"
            className="h-5 w-5 flex items-center justify-center rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
            onClick={increment}
            disabled={topK >= TOP_K_MAX}
            aria-label="Increase top K"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      )}

      <Button onClick={handleSearch} disabled={!query.trim() || isSearching}>
        {isSearching ? 'Searching…' : 'Search'}
      </Button>

      {query && (
        <Button variant="outline" onClick={handleClear} aria-label="Clear search">
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  )
}
