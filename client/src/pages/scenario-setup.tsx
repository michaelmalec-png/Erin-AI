import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Scale, User } from "lucide-react";
import { useTrial } from "@/hooks/use-trial";
import { useToast } from "@/hooks/use-toast";

export default function ScenarioSetupPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { createSession, isCreatingSession } = useTrial();
  
  const [formData, setFormData] = useState({
    jurisdiction: "Federal, USA",
    caseType: "Assault",
    role: "Defense",
    trialType: "Jury Trial",
    phase: "Witness Examination",
    difficulty: "Moderate",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createSession(formData, {
      onSuccess: (data: any) => {
        setLocation(`/simulation/${data.session.id}`);
      },
      onError: () => {
        toast({
          title: "Error",
          description: "Failed to create trial session",
          variant: "destructive",
        });
      },
    });
  };

  const handleDifficultySelect = (difficulty: string) => {
    setFormData(prev => ({ ...prev, difficulty }));
  };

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
              <span className="text-xl font-bold text-foreground">Erin AI</span>
            </div>
            <Button variant="ghost" size="sm">
              <User className="w-6 h-6" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-muted-foreground">Step 1 of 3</span>
            <span className="text-sm font-medium text-primary">Scenario Setup</span>
          </div>
          <Progress value={33.33} className="w-full" data-testid="setup-progress" />
        </div>

        {/* Setup Card */}
        <Card className="shadow-lg" data-testid="scenario-setup-card">
          <CardContent className="p-8">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-foreground mb-2">Configure Your Trial Simulation</h1>
              <p className="text-muted-foreground">Set up the parameters for your practice session. Defaults are pre-selected for a standard witness examination.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Jurisdiction */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Jurisdiction</Label>
                <Select value={formData.jurisdiction} onValueChange={(value) => setFormData(prev => ({ ...prev, jurisdiction: value }))}>
                  <SelectTrigger data-testid="select-jurisdiction">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Federal, USA">Federal, USA</SelectItem>
                    <SelectItem value="State, California" disabled>State, California (Coming Soon)</SelectItem>
                    <SelectItem value="State, New York" disabled>State, New York (Coming Soon)</SelectItem>
                    <SelectItem value="State, Texas" disabled>State, Texas (Coming Soon)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Case Type */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Case Type</Label>
                <Select value={formData.caseType} onValueChange={(value) => setFormData(prev => ({ ...prev, caseType: value }))}>
                  <SelectTrigger data-testid="select-case-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Assault">Assault</SelectItem>
                    <SelectItem value="Theft" disabled>Theft (Coming Soon)</SelectItem>
                    <SelectItem value="Fraud" disabled>Fraud (Coming Soon)</SelectItem>
                    <SelectItem value="Drug Possession" disabled>Drug Possession (Coming Soon)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Role and Trial Type Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Role Selection */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">Your Role</Label>
                  <div className="flex space-x-2 p-1 bg-secondary rounded-md">
                    <Button 
                      type="button" 
                      variant={formData.role === 'Prosecutor' ? 'default' : 'ghost'}
                      className="flex-1" 
                      disabled
                      data-testid="role-prosecutor"
                    >
                      Prosecutor
                    </Button>
                    <Button 
                      type="button" 
                      variant={formData.role === 'Defense' ? 'default' : 'ghost'}
                      className="flex-1"
                      data-testid="role-defense"
                    >
                      Defense
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Locked to Defense for prototype</p>
                </div>

                {/* Trial Type */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">Trial Type</Label>
                  <Select value={formData.trialType} onValueChange={(value) => setFormData(prev => ({ ...prev, trialType: value }))}>
                    <SelectTrigger data-testid="select-trial-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Bench Trial">Bench Trial</SelectItem>
                      <SelectItem value="Jury Trial">Jury Trial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Trial Phase */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Trial Phase</Label>
                <Select value={formData.phase} onValueChange={(value) => setFormData(prev => ({ ...prev, phase: value }))}>
                  <SelectTrigger data-testid="select-trial-phase">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Opening Statement" disabled>Opening Statement (Coming Soon)</SelectItem>
                    <SelectItem value="Closing Argument" disabled>Closing Argument (Coming Soon)</SelectItem>
                    <SelectItem value="Witness Examination">Witness Examination</SelectItem>
                    <SelectItem value="Evidentiary Hearing" disabled>Evidentiary Hearing (Coming Soon)</SelectItem>
                    <SelectItem value="Full Trial" disabled>Full Trial (Coming Soon)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">Locked to Witness Examination for prototype</p>
              </div>

              {/* Difficulty Level */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Difficulty Level</Label>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { value: 'Easy', emoji: '🟢', color: formData.difficulty === 'Easy' ? 'border-primary bg-primary/5' : 'border-border bg-card' },
                    { value: 'Moderate', emoji: '🟡', color: formData.difficulty === 'Moderate' ? 'border-primary bg-primary/5' : 'border-border bg-card' },
                    { value: 'Hard', emoji: '🔴', color: formData.difficulty === 'Hard' ? 'border-primary bg-primary/5' : 'border-border bg-card' },
                  ].map((difficulty) => (
                    <Button
                      key={difficulty.value}
                      type="button"
                      variant="outline"
                      className={`py-3 px-4 h-auto ${difficulty.color} hover:border-primary hover:bg-primary/5`}
                      onClick={() => handleDifficultySelect(difficulty.value)}
                      data-testid={`difficulty-${difficulty.value.toLowerCase()}`}
                    >
                      <div className="text-center">
                        <div className="text-lg mb-1">{difficulty.emoji}</div>
                        <div>{difficulty.value}</div>
                      </div>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-6 border-t border-border">
                <Button 
                  type="submit" 
                  className="w-full text-lg py-4"
                  disabled={isCreatingSession}
                  data-testid="button-start-trial"
                >
                  {isCreatingSession ? 'Starting Trial...' : 'Start Trial Simulation →'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
