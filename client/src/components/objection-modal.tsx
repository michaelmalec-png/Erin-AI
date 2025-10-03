import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ObjectionGrounds } from "@/types/trial";

interface ObjectionModalProps {
  open: boolean;
  onClose: () => void;
  onObjection: (grounds: ObjectionGrounds) => void;
  isLoading?: boolean;
}

const objectionOptions = [
  {
    grounds: 'hearsay' as ObjectionGrounds,
    title: 'Hearsay',
    description: 'Statement offered for truth not made in court'
  },
  {
    grounds: 'leading' as ObjectionGrounds,
    title: 'Leading',
    description: 'Question suggests the answer'
  },
  {
    grounds: 'relevance' as ObjectionGrounds,
    title: 'Relevance',
    description: 'Not pertinent to the case'
  },
  {
    grounds: 'argumentative' as ObjectionGrounds,
    title: 'Argumentative',
    description: 'Arguing with witness'
  },
  {
    grounds: 'compound' as ObjectionGrounds,
    title: 'Compound',
    description: 'Multiple questions in one'
  },
];

export function ObjectionModal({ open, onClose, onObjection, isLoading }: ObjectionModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="objection-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <svg className="w-5 h-5 mr-2 text-destructive" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
            </svg>
            Raise Objection
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground mb-4">
            Select the grounds for your objection:
          </p>
          
          {objectionOptions.map((option) => (
            <Button
              key={option.grounds}
              variant="outline"
              className="w-full justify-start h-auto p-4"
              onClick={() => onObjection(option.grounds)}
              disabled={isLoading}
              data-testid={`objection-${option.grounds}`}
            >
              <div className="text-left">
                <div className="font-semibold">{option.title}</div>
                <div className="text-sm text-muted-foreground">{option.description}</div>
              </div>
            </Button>
          ))}
        </div>
        
        <div className="flex justify-end pt-4 border-t">
          <Button variant="ghost" onClick={onClose} disabled={isLoading} data-testid="objection-cancel">
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
