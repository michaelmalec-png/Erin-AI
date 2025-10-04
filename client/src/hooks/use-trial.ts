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

  // Advance direct examination
  const advanceDirectMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await apiRequest('POST', `/api/trial/${sessionId}/advance-direct`);
      return response.json();
    },
    onSuccess: (data) => {
      if (data.isComplete) {
        // Direct exam complete, transition to cross
        setTrialState(prev => ({
          ...prev,
          currentPhase: 'cross'
        }));
      } else {
        // Add prosecutor question and witness answer to transcript
        // The effect will detect the prosecutor question even though witness answer is also present
        setTrialState(prev => ({
          ...prev,
          transcript: [
            ...prev.transcript, 
            data.prosecutorQuestion, 
            data.witnessAnswer
          ].filter(Boolean)
        }));
      }
      queryClient.invalidateQueries({ queryKey: ['/api/trial', sessionId] });
    },
  });

  // Raise objection during direct examination
  const directObjectionMutation = useMutation({
    mutationFn: async ({ sessionId, grounds, question }: { sessionId: string; grounds: string; question: string }) => {
      const response = await apiRequest('POST', `/api/trial/${sessionId}/direct-objection`, { grounds, question });
      return response.json();
    },
    onSuccess: (data) => {
      setTrialState(prev => ({
        ...prev,
        transcript: [...prev.transcript, data.objectionEntry, data.judgeRuling].filter(Boolean)
      }));
      queryClient.invalidateQueries({ queryKey: ['/api/trial', sessionId] });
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
    const phase = data.session.phase === 'direct' ? 'direct' : 
                  data.session.phase === 'cross' ? 'cross' : 
                  data.session.status === 'completed' ? 'complete' : 'simulation';
    
    setTrialState(prev => ({
      ...prev,
      session: data.session,
      witness: data.witness,
      transcript: data.transcript || [],
      currentPhase: phase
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
    advanceDirect: advanceDirectMutation.mutate,
    isAdvancingDirect: advanceDirectMutation.isPending,
    raiseDirectObjection: directObjectionMutation.mutate,
    isRaisingDirectObjection: directObjectionMutation.isPending,
    askQuestion: askQuestionMutation.mutate,
    isAskingQuestion: askQuestionMutation.isPending,
    raiseObjection: raiseObjectionMutation.mutate,
    isRaisingObjection: raiseObjectionMutation.isPending,
    completeTrial: completeTrialMutation.mutate,
    isCompletingTrial: completeTrialMutation.isPending,
  };
}
