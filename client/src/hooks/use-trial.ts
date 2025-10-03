import { useState, useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import type { 
  TrialSession, 
  TranscriptEntry, 
  ObjectionGrounds, 
  FeedbackData,
  TrialState 
} from '@/types/trial';

export function useTrial(sessionId?: string) {
  const queryClient = useQueryClient();
  const [trialState, setTrialState] = useState<TrialState>({
    session: null,
    witness: null,
    transcript: [],
    feedback: null,
    isLoading: false,
    currentPhase: 'setup'
  });

  // Fetch trial session
  const { data: sessionData, isLoading: sessionLoading } = useQuery({
    queryKey: ['/api/trial', sessionId],
    enabled: !!sessionId,
  });

  // Create trial session
  const createSessionMutation = useMutation({
    mutationFn: async (sessionData: any) => {
      const response = await apiRequest('POST', '/api/trial/create', sessionData);
      return response.json();
    },
    onSuccess: (data) => {
      setTrialState(prev => ({
        ...prev,
        session: data.session,
        currentPhase: 'simulation'
      }));
      queryClient.invalidateQueries({ queryKey: ['/api/trial', data.session.id] });
    },
  });

  // Ask question
  const askQuestionMutation = useMutation({
    mutationFn: async ({ sessionId, question }: { sessionId: string; question: string }) => {
      const response = await apiRequest('POST', `/api/trial/${sessionId}/question`, { question });
      return response.json();
    },
    onSuccess: (data) => {
      setTrialState(prev => ({
        ...prev,
        transcript: [...prev.transcript, ...data.entries]
      }));
      queryClient.invalidateQueries({ queryKey: ['/api/trial', sessionId, 'transcript'] });
    },
  });

  // Raise objection
  const raiseObjectionMutation = useMutation({
    mutationFn: async ({ sessionId, grounds }: { sessionId: string; grounds: ObjectionGrounds }) => {
      const response = await apiRequest('POST', `/api/trial/${sessionId}/objection`, { grounds });
      return response.json();
    },
    onSuccess: (data) => {
      setTrialState(prev => ({
        ...prev,
        transcript: [...prev.transcript, ...data.entries]
      }));
      queryClient.invalidateQueries({ queryKey: ['/api/trial', sessionId, 'transcript'] });
    },
  });

  // Complete trial and get feedback
  const completeTrialMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await apiRequest('POST', `/api/trial/${sessionId}/complete`);
      return response.json();
    },
    onSuccess: (data) => {
      setTrialState(prev => ({
        ...prev,
        feedback: data.feedback,
        currentPhase: 'feedback'
      }));
    },
  });

  const updateTrialState = useCallback((updates: Partial<TrialState>) => {
    setTrialState(prev => ({ ...prev, ...updates }));
  }, []);

  const initializeFromSession = useCallback((data: any) => {
    setTrialState(prev => ({
      ...prev,
      session: data.session,
      witness: data.witness,
      transcript: data.transcript || [],
      currentPhase: data.session.status === 'completed' ? 'complete' : 'simulation'
    }));
  }, []);

  return {
    trialState,
    updateTrialState,
    initializeFromSession,
    sessionData,
    sessionLoading,
    createSession: (data: any, options?: any) => createSessionMutation.mutate(data, options),
    isCreatingSession: createSessionMutation.isPending,
    askQuestion: askQuestionMutation.mutate,
    isAskingQuestion: askQuestionMutation.isPending,
    raiseObjection: raiseObjectionMutation.mutate,
    isRaisingObjection: raiseObjectionMutation.isPending,
    completeTrial: completeTrialMutation.mutate,
    isCompletingTrial: completeTrialMutation.isPending,
  };
}
