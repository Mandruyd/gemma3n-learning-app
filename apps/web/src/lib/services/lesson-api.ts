import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lesson } from '@/lib/types';

// API functions
export const fetchLesson = async (id: string, lang: string): Promise<Lesson> => {
  const response = await fetch(`/api/lessons/${lang}/${id}`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch lesson: ${response.statusText}`);
  }
  
  return response.json();
};

export const fetchSections = async (lang: string) => {
  const response = await fetch(`/api/sections/${lang}`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch sections: ${response.statusText}`);
  }
  
  return response.json();
};

// Query keys
export const lessonKeys = {
  all: ['lessons'] as const,
  lists: () => [...lessonKeys.all, 'list'] as const,
  list: (lang: string) => [...lessonKeys.lists(), lang] as const,
  details: () => [...lessonKeys.all, 'detail'] as const,
  detail: (id: string, lang: string) => [...lessonKeys.details(), id, lang] as const,
};

export const sectionKeys = {
  all: ['sections'] as const,
  lists: () => [...sectionKeys.all, 'list'] as const,
  list: (lang: string) => [...sectionKeys.lists(), lang] as const,
};

// Custom hooks
export const useLesson = (id: string, lang: string) => {
  return useQuery({
    queryKey: lessonKeys.detail(id, lang),
    queryFn: () => fetchLesson(id, lang),
    enabled: !!id && !!lang,
    staleTime: 10 * 60 * 1000, // 10 minutes - lessons don't change often
    gcTime: 30 * 60 * 1000, // 30 minutes in cache
  });
};

export const useSections = (lang: string) => {
  return useQuery({
    queryKey: sectionKeys.list(lang),
    queryFn: () => fetchSections(lang),
    enabled: !!lang,
    staleTime: 15 * 60 * 1000, // 15 minutes - sections change even less
    gcTime: 60 * 60 * 1000, // 1 hour in cache
  });
};

// Prefetch functions for better UX
export const usePrefetchLesson = () => {
  const queryClient = useQueryClient();
  
  return (id: string, lang: string) => {
    queryClient.prefetchQuery({
      queryKey: lessonKeys.detail(id, lang),
      queryFn: () => fetchLesson(id, lang),
      staleTime: 10 * 60 * 1000,
    });
  };
};

// Utility to invalidate lesson cache when needed
export const useInvalidateLesson = () => {
  const queryClient = useQueryClient();
  
  return (id?: string, lang?: string) => {
    if (id && lang) {
      queryClient.invalidateQueries({
        queryKey: lessonKeys.detail(id, lang),
      });
    } else {
      queryClient.invalidateQueries({
        queryKey: lessonKeys.all,
      });
    }
  };
};
