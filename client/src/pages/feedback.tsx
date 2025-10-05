import { useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Scale, BarChart3, CheckCircle, AlertCircle, Lightbulb, FileDown, FileText } from "lucide-react";
import { useTrial } from "@/hooks/use-trial";
import { TranscriptLine } from "@/components/transcript-line";

export default function FeedbackPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [, setLocation] = useLocation();
  
  const { 
    trialState, 
    sessionData, 
    sessionLoading, 
    initializeFromSession
  } = useTrial(sessionId);

  const generateTextExport = () => {
    if (!trialState.feedback || !trialState.witness || !trialState.session) return;
    
    const { metrics, strengths, weaknesses, tips, highlights = [] } = trialState.feedback;
    
    let exportText = `ERIN AI - TRIAL SIMULATION FEEDBACK REPORT\n`;
    exportText += `${'='.repeat(50)}\n\n`;
    
    exportText += `Session ID: ${sessionId}\n`;
    exportText += `Date: ${new Date(trialState.session.createdAt).toLocaleDateString()}\n`;
    exportText += `Case Type: ${trialState.session.caseType}\n`;
    exportText += `Witness: ${trialState.witness.name} - ${trialState.witness.role}\n\n`;
    
    exportText += `PERFORMANCE METRICS\n`;
    exportText += `${'-'.repeat(50)}\n`;
    exportText += `Overall Score: ${metrics.persuasiveness}/100\n`;
    exportText += `Objections Caught: ${metrics.objectionsCaught}/${metrics.objectionsCaught + metrics.objectionsMissed}\n`;
    exportText += `Objections Missed: ${metrics.objectionsMissed}\n`;
    exportText += `Sustained: ${metrics.sustained}\n`;
    exportText += `Overruled: ${metrics.overruled}\n`;
    exportText += `Success Rate: ${metrics.sustained + metrics.overruled > 0 ? Math.round((metrics.sustained / (metrics.sustained + metrics.overruled)) * 100) : 0}%\n\n`;
    
    if (strengths.length > 0) {
      exportText += `STRENGTHS\n`;
      exportText += `${'-'.repeat(50)}\n`;
      strengths.forEach((strength, i) => {
        exportText += `${i + 1}. ${strength}\n`;
      });
      exportText += `\n`;
    }
    
    if (weaknesses.length > 0) {
      exportText += `AREAS FOR IMPROVEMENT\n`;
      exportText += `${'-'.repeat(50)}\n`;
      weaknesses.forEach((weakness, i) => {
        exportText += `${i + 1}. ${weakness}\n`;
      });
      exportText += `\n`;
    }
    
    if (tips.length > 0) {
      exportText += `COACHING TIPS\n`;
      exportText += `${'-'.repeat(50)}\n`;
      tips.forEach((tip, i) => {
        exportText += `${i + 1}. ${tip}\n`;
      });
      exportText += `\n`;
    }
    
    exportText += `ANNOTATED TRANSCRIPT\n`;
    exportText += `${'='.repeat(50)}\n\n`;
    
    trialState.transcript.forEach((entry) => {
      const highlight = highlights.find(h => h.transcriptId === entry.id);
      const annotation = highlight ? ` [${highlight.type.toUpperCase()}: ${highlight.reason}]` : '';
      
      if (entry.speaker === 'defense' || entry.speaker === 'prosecutor') {
        exportText += `ATTORNEY Q: ${entry.content}${annotation}\n`;
      } else if (entry.speaker === 'witness') {
        exportText += `WITNESS A: ${entry.content}\n`;
      } else if (entry.speaker === 'judge') {
        exportText += `JUDGE: ${entry.content}\n`;
      }
      exportText += `\n`;
    });
    
    const blob = new Blob([exportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `erin-ai-feedback-${sessionId}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePDFExport = () => {
    window.print();
  };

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
          <p className="text-muted-foreground">Loading feedback...</p>
        </div>
      </div>
    );
  }

  if (!trialState.feedback) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive">Feedback not available</p>
          <Button onClick={() => setLocation(`/simulation/${sessionId}`)} className="mt-4">
            Return to Simulation
          </Button>
        </div>
      </div>
    );
  }

  const { metrics, strengths, weaknesses, tips, highlights, totals, pillars, legacy_highlights } = trialState.feedback;

  const displayScore = totals?.score_100 ?? metrics?.persuasiveness ?? 0;
  const displayGrade = totals?.grade ?? '';

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                <Scale className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-bold text-foreground">Erin AI</span>
                <span className="text-sm text-muted-foreground ml-2">• Performance Feedback</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Indicator */}
      <div className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-muted-foreground">Step 3 of 3</span>
            <span className="text-sm font-medium text-success">Feedback & Analysis</span>
          </div>
          <Progress value={100} className="w-full" />
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Performance Overview */}
        <div className="gradient-primary rounded-lg p-8 mb-8 text-white">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">Trial Performance Analysis</h1>
              <p className="text-white/90">Your examination has been evaluated. Review your performance below.</p>
            </div>
            <div className="text-right">
              <div className="text-5xl font-bold mb-1" data-testid="overall-score">{displayScore}</div>
              <div className="text-sm text-white/80">Overall Score</div>
              {displayGrade && (
                <div className="mt-2 px-3 py-1 bg-white/20 rounded-full inline-block">
                  <span className="text-sm font-semibold">{displayGrade}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sidebar: Metrics */}
          <div className="lg:col-span-1 space-y-6">
            {/* Performance Metrics */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                  <BarChart3 className="w-5 h-5 mr-2 text-primary" />
                  Performance Metrics
                </h3>

                <div className="space-y-4">
                  {/* Pillar Breakdown */}
                  {pillars && (
                    <>
                      <div className="p-4 bg-primary/10 rounded-md border border-primary/20">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-foreground">Objections</span>
                          <span className="text-2xl font-bold text-primary" data-testid="objections-score">
                            {pillars.objections_60.toFixed(1)}/60
                          </span>
                        </div>
                        <Progress 
                          value={(pillars.objections_60 / 60) * 100} 
                          className="h-2 bg-primary/20 [&>div]:bg-primary"
                        />
                      </div>

                      <div className="p-4 bg-accent/10 rounded-md border border-accent/20">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-foreground">Cross-Examination</span>
                          <span className="text-2xl font-bold text-accent" data-testid="cross-score">
                            {pillars.cross_30.toFixed(1)}/30
                          </span>
                        </div>
                        <Progress 
                          value={(pillars.cross_30 / 30) * 100} 
                          className="h-2 bg-accent/20 [&>div]:bg-accent"
                        />
                      </div>

                      <div className="p-4 bg-success/10 rounded-md border border-success/20">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-foreground">Flow</span>
                          <span className="text-2xl font-bold text-success" data-testid="flow-score">
                            {pillars.flow_10.toFixed(1)}/10
                          </span>
                        </div>
                        <Progress 
                          value={(pillars.flow_10 / 10) * 100} 
                          className="h-2 bg-success/20 [&>div]:bg-success"
                        />
                      </div>
                    </>
                  )}

                  {/* Performance Metrics */}
                  {metrics && (
                    <>
                      {metrics.precision !== undefined && metrics.precision !== null && (
                        <div className="p-4 bg-muted rounded-md border border-border">
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div>
                              <div className="text-xs text-muted-foreground mb-1">Precision</div>
                              <div className="text-lg font-bold" data-testid="precision-metric">
                                {(metrics.precision * 100).toFixed(0)}%
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-muted-foreground mb-1">Recall</div>
                              <div className="text-lg font-bold" data-testid="recall-metric">
                                {metrics.recall !== null ? (metrics.recall * 100).toFixed(0) : 0}%
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-muted-foreground mb-1">F1</div>
                              <div className="text-lg font-bold" data-testid="f1-metric">
                                {metrics.f1 !== null ? (metrics.f1 * 100).toFixed(0) : 0}%
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {metrics.tp !== undefined && (
                        <div className="p-4 bg-success/10 rounded-md border border-success/20">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-foreground">Correct Objections</span>
                            <span className="text-2xl font-bold text-success" data-testid="true-positives">
                              {metrics.tp}
                            </span>
                          </div>
                          {metrics.fp !== undefined && metrics.fp > 0 && (
                            <p className="text-xs text-destructive mt-2">
                              {metrics.fp} false positive{metrics.fp !== 1 ? 's' : ''} (unnecessary objections)
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Export Options */}
            <Card>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Export Results</h3>
                <div className="space-y-2">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start" 
                    onClick={handlePDFExport}
                    data-testid="export-pdf"
                  >
                    <FileDown className="w-4 h-4 mr-2" />
                    Download as PDF
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full justify-start" 
                    onClick={generateTextExport}
                    data-testid="export-text"
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Save as Text
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Column: Transcript with Highlights */}
          <div className="lg:col-span-2 space-y-6">
            {/* Annotated Transcript */}
            <Card>
              <CardContent className="p-6">
                <div className="border-b border-border pb-4 mb-4">
                  <h2 className="text-xl font-semibold text-foreground flex items-center">
                    <Scale className="w-6 h-6 mr-2 text-primary" />
                    Annotated Transcript
                  </h2>
                  <p className="text-sm text-muted-foreground mt-2">
                    <span className="inline-block w-3 h-3 bg-success rounded mr-2"></span> Strengths highlighted in green
                    <span className="inline-block w-3 h-3 bg-destructive rounded ml-4 mr-2"></span> Areas for improvement in red
                  </p>
                </div>

                <div className="max-h-[600px] overflow-y-auto space-y-2" data-testid="annotated-transcript">
                  {trialState.transcript.map((entry) => {
                    const highlight = highlights.find(h => h.transcriptId === entry.id);
                    return (
                      <TranscriptLine 
                        key={entry.id} 
                        entry={entry} 
                        highlight={highlight}
                      />
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Narrative Coaching */}
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center">
                  <Lightbulb className="w-6 h-6 mr-2 text-accent" />
                  Coaching & Development
                </h2>

                {/* Strengths */}
                {strengths.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-success mb-3 flex items-center">
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Strengths
                    </h3>
                    <ul className="space-y-3" data-testid="feedback-strengths">
                      {strengths.map((strength, index) => (
                        <li key={index} className="flex items-start p-3 bg-success/5 rounded-md">
                          <span className="text-success mr-3 mt-1">✓</span>
                          <div className="text-sm text-foreground">{strength}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Weaknesses */}
                {weaknesses.length > 0 && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-destructive mb-3 flex items-center">
                      <AlertCircle className="w-5 h-5 mr-2" />
                      Areas for Improvement
                    </h3>
                    <ul className="space-y-3" data-testid="feedback-weaknesses">
                      {weaknesses.map((weakness, index) => (
                        <li key={index} className="flex items-start p-3 bg-destructive/5 rounded-md">
                          <span className="text-destructive mr-3 mt-1">✗</span>
                          <div className="text-sm text-foreground">{weakness}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Highlights - Wins and Areas to Fix */}
                {highlights && (highlights.wins.length > 0 || highlights.fix_next.length > 0) && (
                  <div className="border-t border-border pt-6 mb-6">
                    <h3 className="text-lg font-semibold text-foreground mb-4">Performance Highlights</h3>
                    
                    {highlights.wins.length > 0 && (
                      <div className="mb-4">
                        <h4 className="text-sm font-semibold text-success mb-2 flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Wins
                        </h4>
                        <ul className="space-y-2" data-testid="highlights-wins">
                          {highlights.wins.map((win, index) => (
                            <li key={index} className="flex items-start p-2 bg-success/5 rounded-md">
                              <span className="text-success mr-2">✓</span>
                              <div className="text-sm text-foreground">{win}</div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {highlights.fix_next.length > 0 && (
                      <div className="mb-4">
                        <h4 className="text-sm font-semibold text-destructive mb-2 flex items-center">
                          <AlertCircle className="w-4 h-4 mr-2" />
                          Fix Next Time
                        </h4>
                        <ul className="space-y-2" data-testid="highlights-fixnext">
                          {highlights.fix_next.map((fix, index) => (
                            <li key={index} className="flex items-start p-2 bg-destructive/5 rounded-md">
                              <span className="text-destructive mr-2">→</span>
                              <div className="text-sm text-foreground">{fix}</div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {highlights.drill && (
                      <div className="p-4 bg-accent/10 rounded-md border-l-4 border-accent">
                        <h4 className="text-sm font-semibold text-accent mb-2">Recommended Drill</h4>
                        <div className="text-sm text-foreground" data-testid="highlights-drill">{highlights.drill}</div>
                      </div>
                    )}
                  </div>
                )}

                {/* Coaching Tips */}
                {tips && tips.length > 0 && (
                  <div className="border-t border-border pt-6">
                    <h3 className="text-lg font-semibold text-accent mb-3 flex items-center">
                      <Lightbulb className="w-5 h-5 mr-2" />
                      Key Coaching Tips
                    </h3>
                    <div className="space-y-3" data-testid="feedback-tips">
                      {tips.map((tip, index) => (
                        <div key={index} className="p-4 bg-accent/10 rounded-md border-l-4 border-accent">
                          <div className="text-sm text-foreground">
                            <strong className="block mb-2">{index + 1}. Coaching Tip</strong>
                            {tip}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Continue Button */}
                <div className="flex justify-end pt-6 border-t border-border">
                  <Button 
                    className="text-lg px-8 py-3"
                    onClick={() => setLocation(`/complete/${sessionId}`)}
                    data-testid="button-view-summary"
                  >
                    View Session Summary →
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
