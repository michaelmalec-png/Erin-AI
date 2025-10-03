import { useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Scale, CheckCircle, Share, Download, Star } from "lucide-react";
import { useTrial } from "@/hooks/use-trial";

export default function EndScreenPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [, setLocation] = useLocation();
  
  const { 
    trialState, 
    sessionData, 
    sessionLoading, 
    initializeFromSession
  } = useTrial(sessionId);

  useEffect(() => {
    if (sessionData) {
      initializeFromSession(sessionData);
    }
  }, [sessionData, initializeFromSession]);

  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading session summary...</p>
        </div>
      </div>
    );
  }

  if (!trialState.session || !trialState.feedback) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive">Session data not available</p>
          <Button onClick={() => setLocation('/setup')} className="mt-4">
            Start New Trial
          </Button>
        </div>
      </div>
    );
  }

  const getSkillRating = (score: number): { level: string; stars: number } => {
    if (score >= 90) return { level: "Expert", stars: 5 };
    if (score >= 70) return { level: "Skilled", stars: 3 };
    return { level: "Novice", stars: 1 };
  };

  const skillData = getSkillRating(trialState.feedback.metrics.persuasiveness);

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        {/* Header Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary mb-4">
            <Scale className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-2">Erin AI</h1>
        </div>

        {/* Success Card */}
        <Card className="shadow-xl border-border overflow-hidden">
          {/* Header Section */}
          <div className="gradient-primary p-8 text-center text-white">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/20 mb-4">
              <CheckCircle className="w-10 h-10" />
            </div>
            <h2 className="text-3xl font-bold mb-2">Trial Session Complete!</h2>
            <p className="text-white/90 text-lg">Excellent work on your cross-examination</p>
          </div>

          {/* Session Summary */}
          <CardContent className="p-8">
            <h3 className="text-xl font-semibold text-foreground mb-6 text-center">Session Summary</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8" data-testid="session-summary">
              <div className="p-4 bg-secondary rounded-lg border border-border">
                <div className="text-sm text-muted-foreground mb-1">Jurisdiction</div>
                <div className="text-lg font-semibold text-foreground">{trialState.session.jurisdiction}</div>
              </div>
              <div className="p-4 bg-secondary rounded-lg border border-border">
                <div className="text-sm text-muted-foreground mb-1">Case Type</div>
                <div className="text-lg font-semibold text-foreground">{trialState.session.caseType}</div>
              </div>
              <div className="p-4 bg-secondary rounded-lg border border-border">
                <div className="text-sm text-muted-foreground mb-1">Your Role</div>
                <div className="text-lg font-semibold text-foreground">{trialState.session.role} Attorney</div>
              </div>
              <div className="p-4 bg-secondary rounded-lg border border-border">
                <div className="text-sm text-muted-foreground mb-1">Trial Type</div>
                <div className="text-lg font-semibold text-foreground">{trialState.session.trialType}</div>
              </div>
              <div className="p-4 bg-secondary rounded-lg border border-border">
                <div className="text-sm text-muted-foreground mb-1">Phase</div>
                <div className="text-lg font-semibold text-foreground">{trialState.session.phase}</div>
              </div>
              <div className="p-4 bg-secondary rounded-lg border border-border">
                <div className="text-sm text-muted-foreground mb-1">Difficulty</div>
                <div className="text-lg font-semibold text-foreground">{trialState.session.difficulty}</div>
              </div>
            </div>

            {/* Overall Rating */}
            <div className="border-t border-border pt-8">
              <h3 className="text-xl font-semibold text-foreground mb-4 text-center">Your Overall Performance</h3>
              
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center space-x-1 mb-4" data-testid="skill-rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star 
                      key={star}
                      className={`w-12 h-12 ${star <= skillData.stars ? 'text-accent fill-current' : 'text-muted-foreground'}`}
                    />
                  ))}
                </div>
                <div className="text-4xl font-bold text-primary mb-2" data-testid="skill-level">
                  {skillData.level}
                </div>
                <p className="text-muted-foreground">
                  {skillData.level === "Expert" 
                    ? "Outstanding performance - you demonstrated expert-level cross-examination skills"
                    : skillData.level === "Skilled"
                    ? "You demonstrated solid cross-examination techniques with room to grow"
                    : "Good foundation - continue practicing to improve your techniques"
                  }
                </p>
              </div>

              {/* Skill Level Explanation */}
              <div className="bg-primary/5 rounded-lg p-4 mb-8 text-center">
                <div className="flex items-center justify-center space-x-8 text-sm">
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 text-xs font-bold ${
                      skillData.level === 'Novice' ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                    }`}>
                      1-2
                    </div>
                    <span className={skillData.level === 'Novice' ? 'font-medium text-foreground' : 'text-muted-foreground'}>
                      Novice
                    </span>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 text-xs font-bold ${
                      skillData.level === 'Skilled' ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                    }`}>
                      3-4
                    </div>
                    <span className={skillData.level === 'Skilled' ? 'font-medium text-foreground' : 'text-muted-foreground'}>
                      Skilled
                    </span>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 text-xs font-bold ${
                      skillData.level === 'Expert' ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                    }`}>
                      5
                    </div>
                    <span className={skillData.level === 'Expert' ? 'font-medium text-foreground' : 'text-muted-foreground'}>
                      Expert
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <Button 
                  className="w-full text-lg py-4"
                  onClick={() => setLocation('/setup')}
                  data-testid="button-new-trial"
                >
                  Start New Trial Simulation
                </Button>
                <Button 
                  variant="outline"
                  className="w-full py-4"
                  onClick={() => setLocation(`/feedback/${sessionId}`)}
                  data-testid="button-review-performance"
                >
                  Review My Performance
                </Button>
              </div>

              {/* Share/Export */}
              <div className="mt-6 pt-6 border-t border-border">
                <p className="text-center text-sm text-muted-foreground mb-3">Share your achievement</p>
                <div className="flex justify-center space-x-3">
                  <Button variant="outline" size="sm" data-testid="button-share-results">
                    <Share className="w-4 h-4 mr-2" />
                    Share Results
                  </Button>
                  <Button variant="outline" size="sm" data-testid="button-download-certificate">
                    <Download className="w-4 h-4 mr-2" />
                    Download Certificate
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <p className="text-center text-sm text-muted-foreground mt-8">
          © 2024 Erin AI. Empowering Legal Excellence Through AI • 
          <a href="#" className="hover:underline ml-1">Privacy Policy</a> • 
          <a href="#" className="hover:underline ml-1">Terms of Service</a>
        </p>
      </div>
    </div>
  );
}
