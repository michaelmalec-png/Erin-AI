import { cn } from "@/lib/utils";
import type { TranscriptEntry } from "@/types/trial";

interface TranscriptLineProps {
  entry: TranscriptEntry;
  highlight?: {
    type: 'strength' | 'weakness';
    reason: string;
  };
}

export function TranscriptLine({ entry, highlight }: TranscriptLineProps) {
  const getSpeakerColor = (speaker: string) => {
    switch (speaker) {
      case 'prosecutor': return 'text-primary';
      case 'defense': return 'text-success';
      case 'witness': return 'text-muted-foreground';
      case 'judge': return 'text-accent';
      default: return 'text-foreground';
    }
  };

  const getBorderColor = (speaker: string) => {
    switch (speaker) {
      case 'prosecutor': return 'border-l-primary';
      case 'defense': return 'border-l-success';
      case 'witness': return 'border-l-muted-foreground';
      case 'judge': return 'border-l-accent';
      default: return 'border-l-border';
    }
  };

  return (
    <div 
      className={cn(
        "transcript-line",
        getBorderColor(entry.speaker)
      )}
      data-testid={`transcript-entry-${entry.id}`}
    >
      <div className={cn(
        "text-xs font-semibold uppercase mb-1",
        getSpeakerColor(entry.speaker)
      )}>
        {entry.speaker}
      </div>
      <div className="text-foreground">
        {highlight ? (
          <span className={cn(
            highlight.type === 'strength' ? 'highlight-strength' : 'highlight-weakness'
          )}>
            {entry.content}
          </span>
        ) : (
          entry.content
        )}
      </div>
      {highlight && (
        <div className={cn(
          "mt-2 text-xs p-2 rounded",
          highlight.type === 'strength' 
            ? "text-success bg-success/10" 
            : "text-destructive bg-destructive/10"
        )}>
          {highlight.type === 'strength' ? '✓' : '✗'} {highlight.reason}
        </div>
      )}
    </div>
  );
}
