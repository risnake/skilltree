import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type LogRequest } from '../api/client';

const ALL_QUERY_KEYS = ['stats', 'graph', 'skills', 'achievements', 'streaks', 'suggestions', 'chatHistory'];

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
      for (const key of ALL_QUERY_KEYS) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}

export function useChatHistory() {
  return useQuery({
    queryKey: ['chatHistory'],
    queryFn: () => api.getChatHistory(),
    staleTime: 10000,
  });
}

export function useSendChat() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (message: string) => api.sendChatMessage(message),
    onSuccess: () => {
      for (const key of ALL_QUERY_KEYS) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}

export function useClearChat() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.clearChatHistory(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatHistory'] });
    },
  });
}
