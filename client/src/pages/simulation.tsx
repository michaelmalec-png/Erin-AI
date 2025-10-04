import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Scale, User, AlertTriangle } from "lucide-react";
import { useTrial } from "@/hooks/use-trial";
import { TranscriptLine } from "@/components/transcript-line";
import { ObjectionModal } from "@/components/objection-modal";
import type { ObjectionGrounds } from "@/types/trial";

export default function SimulationPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [, setLocation] = useLocation();
  const [question, setQuestion] = useState("");
  const [showObjectionModal, setShowObjectionModal] = useState(false);
  
  const { 
    trialState, 
    sessionData, 
    sessionLoading, 
    initializeFromSession,
    askQuestion, 
    isAskingQuestion,
    raiseObjection,
    isRaisingObjection,
    completeTrial,
    isCompletingTrial
  } = useTrial(sessionId);

  useEffect(() => {
    if (sessionData) {
      initializeFromSession(sessionData);
    }
  }, [sessionData, initializeFromSession]);

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !sessionId) return;
    
    askQuestion({ sessionId, question });
    setQuestion("");
  };

  const handleObjection = (grounds: ObjectionGrounds) => {
    if (!sessionId) return;
    
    raiseObjection({ sessionId, grounds });
    setShowObjectionModal(false);
  };

  const handleCompleteExamination = () => {
    if (!sessionId) return;
    
    completeTrial(sessionId);
  };

  useEffect(() => {
    if (trialState.currentPhase === 'feedback') {
      setLocation(`/feedback/${sessionId}`);
    }
  }, [trialState.currentPhase, sessionId, setLocation]);

  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading trial session...</p>
        </div>
      </div>
    );
  }

  if (!trialState.session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive">Trial session not found</p>
          <Button onClick={() => setLocation('/setup')} className="mt-4">
            Return to Setup
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                <Scale className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-bold text-foreground">Erin AI</span>
                <span className="text-sm text-muted-foreground ml-2">• Witness Examination</span>
              </div>
            </div>
            <Button variant="outline" onClick={() => setLocation('/setup')}>
              Exit Trial
            </Button>
          </div>
        </div>
      </header>

      {/* Progress Indicator */}
      <div className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Step 2 of 3: Trial Simulation</span>
            <div className="flex items-center space-x-4">
              <span className="text-primary font-medium">Direct Examination Complete</span>
              <span className="text-foreground font-medium">→ Cross-Examination In Progress</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Case Info & Witness Profile */}
          <div className="lg:col-span-1 space-y-6">
            {/* Case Information */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                  <Scale className="w-5 h-5 mr-2 text-primary" />
                  Case Information
                </h3>
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Jurisdiction:</span>
                    <p className="text-foreground font-medium" data-testid="case-jurisdiction">
                      {trialState.session.jurisdiction}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Case Type:</span>
                    <p className="text-foreground font-medium" data-testid="case-type">
                      {trialState.session.caseType}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Your Role:</span>
                    <p className="text-foreground font-medium" data-testid="case-role">
                      {trialState.session.role} Attorney
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Case Background */}
            {trialState.witness && (
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                    <Scale className="w-5 h-5 mr-2 text-primary" />
                    Case Background
                  </h3>
                  <div className="space-y-3 text-sm text-foreground leading-relaxed" data-testid="case-background">
                    {(trialState.witness as any).caseBackground?.split('\n\n').map((paragraph: string, index: number) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Witness Profile */}
            {trialState.witness && (
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                    <User className="w-5 h-5 mr-2 text-accent" />
                    Witness Profile
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <span className="text-sm text-muted-foreground">Name:</span>
                      <p className="text-foreground font-medium" data-testid="witness-name">
                        {trialState.witness.name}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">Role:</span>
                      <p className="text-foreground" data-testid="witness-role">
                        {trialState.witness.role}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">Personality:</span>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {Array.isArray(trialState.witness.personality) 
                          ? trialState.witness.personality.map((trait, index) => (
                              <span key={index} className="px-3 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full">
                                {trait}
                              </span>
                            ))
                          : (
                              <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full">
                                {trialState.witness.personality}
                              </span>
                            )
                        }
                      </div>
                    </div>
                    <div className="pt-3 border-t border-border">
                      <span className="text-sm text-muted-foreground block mb-2">Witness Statement:</span>
                      <p className="text-sm text-foreground italic leading-relaxed" data-testid="witness-statement">
                        "{(trialState.witness as any).witnessStatement}"
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Objection Reference */}
            <Card className="bg-accent/10 border-accent/20">
              <CardContent className="p-6">
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Quick Reference: Objections
                </h3>
                <ul className="space-y-2 text-xs">
                  <li className="flex items-start">
                    <span className="text-accent mr-2">•</span>
                    <span className="text-foreground"><strong>Hearsay:</strong> Statement offered for truth not made in court</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-accent mr-2">•</span>
                    <span className="text-foreground"><strong>Leading:</strong> Question suggests the answer</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-accent mr-2">•</span>
                    <span className="text-foreground"><strong>Relevance:</strong> Not pertinent to the case</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-accent mr-2">•</span>
                    <span className="text-foreground"><strong>Argumentative:</strong> Arguing with witness</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-accent mr-2">•</span>
                    <span className="text-foreground"><strong>Compound:</strong> Multiple questions in one</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Transcript & Interaction */}
          <div className="lg:col-span-2 space-y-6">
            {/* Transcript */}
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold text-foreground flex items-center mb-4">
                  <Scale className="w-6 h-6 mr-2 text-primary" />
                  Trial Transcript
                </h2>
                
                <div className="max-h-[600px] overflow-y-auto space-y-2" data-testid="transcript-container">
                  {trialState.transcript.map((entry) => (
                    <TranscriptLine key={entry.id} entry={entry} />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Question Input Area */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Your Cross-Examination Question</h3>
                
                <form onSubmit={handleSubmitQuestion} className="space-y-4">
                  <div>
                    <Textarea
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      rows={3}
                      className="resize-none"
                      placeholder="Type your cross-examination question here..."
                      data-testid="textarea-question"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Button 
                      type="button"
                      variant="outline"
                      className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                      onClick={() => setShowObjectionModal(true)}
                      disabled={isRaisingObjection}
                      data-testid="button-objection"
                    >
                      <AlertTriangle className="w-4 h-4 mr-2" />
                      {isRaisingObjection ? 'Raising Objection...' : 'Raise Objection'}
                    </Button>

                    <Button 
                      type="submit"
                      disabled={isAskingQuestion || !question.trim()}
                      data-testid="button-ask-question"
                    >
                      {isAskingQuestion ? 'Asking...' : 'Ask Question →'}
                    </Button>
                  </div>
                </form>

                <div className="mt-4 p-3 bg-muted/50 rounded-md text-sm text-muted-foreground">
                  <strong>Tip:</strong> Listen carefully to the witness's responses. Look for inconsistencies or opportunities to challenge their testimony. Remember to stay professional and avoid argumentative questioning.
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex justify-between items-center">
              <Button 
                variant="outline" 
                onClick={() => setLocation('/setup')}
                data-testid="button-back-setup"
              >
                ← Back to Setup
              </Button>
              <Button 
                className="bg-success hover:bg-success/90 text-success-foreground"
                onClick={handleCompleteExamination}
                disabled={isCompletingTrial}
                data-testid="button-complete-examination"
              >
                {isCompletingTrial ? 'Completing...' : 'Complete Examination & View Feedback →'}
              </Button>
            </div>
          </div>
        </div>
      </main>

      <ObjectionModal
        open={showObjectionModal}
        onClose={() => setShowObjectionModal(false)}
        onObjection={handleObjection}
        isLoading={isRaisingObjection}
      />
    </div>
  );
}
