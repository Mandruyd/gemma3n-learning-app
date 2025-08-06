'use client';

import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, Filter, X } from 'lucide-react';
import { MasteryLevel, MASTERY_LABELS } from '@/types/vocabulary';
import type { VocabularyFilters } from '@/types/vocabulary';

interface VocabularyFiltersProps {
  filters: VocabularyFilters;
  onFiltersChange: (filters: VocabularyFilters) => void;
  languages?: { code: string; name: string }[];
}

export function VocabularyFilters({
  filters,
  onFiltersChange,
  languages = []
}: VocabularyFiltersProps) {
  const [searchValue, setSearchValue] = useState(filters.searchTerm || '');

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchValue !== filters.searchTerm) {
        onFiltersChange({ ...filters, searchTerm: searchValue || undefined });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchValue, filters, onFiltersChange]);

  const activeFilterCount = [
    filters.languageCode,
    filters.masteryLevel?.length,
    filters.needsReview,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearchValue('');
    onFiltersChange({
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search words..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Sort */}
        <Select
          value={`${filters.sortBy || 'createdAt'}-${filters.sortOrder || 'desc'}`}
          onValueChange={(value) => {
            const [sortBy, sortOrder] = value.split('-') as [VocabularyFilters['sortBy'], VocabularyFilters['sortOrder']];
            onFiltersChange({ ...filters, sortBy, sortOrder });
          }}
        >
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="Sort by..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="word-asc">Word (A-Z)</SelectItem>
            <SelectItem value="word-desc">Word (Z-A)</SelectItem>
            <SelectItem value="mastery-asc">Mastery (Low-High)</SelectItem>
            <SelectItem value="mastery-desc">Mastery (High-Low)</SelectItem>
            <SelectItem value="nextReview-asc">Review (Soonest)</SelectItem>
            <SelectItem value="nextReview-desc">Review (Latest)</SelectItem>
            <SelectItem value="createdAt-desc">Newest First</SelectItem>
            <SelectItem value="createdAt-asc">Oldest First</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-4">
        {/* Language Filter */}
        {languages.length > 0 && (
          <div className="flex items-center gap-2">
            <Label className="text-sm">Language:</Label>
            <Select
              value={filters.languageCode || 'all'}
              onValueChange={(value) => {
                onFiltersChange({
                  ...filters,
                  languageCode: value === 'all' ? undefined : value
                });
              }}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All languages</SelectItem>
                {languages.map(lang => (
                  <SelectItem key={lang.code} value={lang.code}>
                    {lang.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Mastery Level Filter */}
        <div className="flex items-center gap-2">
          <Label className="text-sm">Mastery:</Label>
          <Select
            value={filters.masteryLevel?.[0]?.toString() || 'all'}
            onValueChange={(value) => {
              onFiltersChange({
                ...filters,
                masteryLevel: value === 'all' ? undefined : [Number(value) as MasteryLevel]
              });
            }}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All levels" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All levels</SelectItem>
              {Object.entries(MASTERY_LABELS).map(([level, label]) => (
                <SelectItem key={level} value={level}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Review Filter */}
        <div className="flex items-center gap-2">
          <Label className="text-sm">Status:</Label>
          <Select
            value={filters.needsReview ? 'review' : 'all'}
            onValueChange={(value) => {
              onFiltersChange({
                ...filters,
                needsReview: value === 'review' ? true : undefined
              });
            }}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All words</SelectItem>
              <SelectItem value="review">Needs review</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {activeFilterCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="h-9 px-3"
          >
            <X className="h-4 w-4 mr-1" />
            Clear filters
          </Button>
        )}
      </div>
    </div>
  );
}
