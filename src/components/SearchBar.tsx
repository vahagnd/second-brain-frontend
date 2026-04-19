import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface SearchBarProps {
  onSearch: (query: string, searchType: 'semantic' | 'like') => void
  onClear: () => void
  isSearching: boolean
}

export function SearchBar({ onSearch, onClear, isSearching }: SearchBarProps) {
  const [query, setQuery] = useState('')
  const [searchType, setSearchType] = useState<'semantic' | 'like'>('semantic')

  const handleSearch = () => {
    if (query.trim()) {
      onSearch(query.trim(), searchType)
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

  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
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
