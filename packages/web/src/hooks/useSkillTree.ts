import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type LogRequest } from '../api/client';

export function useStats() {
  return useQuery({
    queryKey: ['stats'],
    queryFn: api.getStats,
    staleTime: 30000,
  });
}

export function useGraph() {
  return useQuery({
    queryKey: ['graph'],
    queryFn: api.getGraph,
    staleTime: 30000,
  });
}

export function useSkills() {
  return useQuery({
    queryKey: ['skills'],
    queryFn: api.getSkills,
    staleTime: 30000,
  });
}

export function useAchievements() {
  return useQuery({
    queryKey: ['achievements'],
    queryFn: api.getAchievements,
    staleTime: 30000,
  });
}

export function useStreaks() {
  return useQuery({
    queryKey: ['streaks'],
    queryFn: api.getStreaks,
    staleTime: 30000,
  });
}

export function useSuggestions() {
  return useQuery({
    queryKey: ['suggestions'],
    queryFn: api.getSuggestions,
    staleTime: 60000,
  });
}

export function useLogSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LogRequest) => api.logSession(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['graph'] });
      queryClient.invalidateQueries({ queryKey: ['skills'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['streaks'] });
      queryClient.invalidateQueries({ queryKey: ['suggestions'] });
    },
  });
}
