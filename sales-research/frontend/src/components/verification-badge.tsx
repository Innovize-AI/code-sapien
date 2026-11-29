import React from 'react';
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle, HelpCircle, Mail } from "lucide-react";

interface VerificationBadgeProps {
  status: string | null | undefined;
  size?: 'sm' | 'md';
}

export const VerificationBadge: React.FC<VerificationBadgeProps> = ({ status, size = 'md' }) => {
  if (!status) return null;

  const normalizedStatus = status.toLowerCase();
  const isSm = size === 'sm';
  const badgeClasses = `gap-1.5 ${isSm ? 'py-0.5 px-2 text-[10px]' : 'py-1 px-3'}`;
  const iconSize = isSm ? 'w-3 h-3' : 'w-3.5 h-3.5';

  if (normalizedStatus === 'verified' || normalizedStatus === 'deliverable') {
    return (
      <Badge variant="secondary" className={`bg-success/10 text-success border-success/20 font-semibold ${badgeClasses}`}>
        <CheckCircle2 className={iconSize} />
        Verified
      </Badge>
    );
  }

  if (normalizedStatus === 'undeliverable' || normalizedStatus === 'invalid') {
    return (
      <Badge variant="secondary" className={`bg-error/10 text-error border-error/20 font-semibold ${badgeClasses}`}>
        <AlertCircle className={iconSize} />
        Undeliverable
      </Badge>
    );
  }

  if (normalizedStatus === 'risky' || normalizedStatus === 'catch-all') {
    return (
      <Badge variant="secondary" className={`bg-warning/10 text-warning border-warning/20 font-semibold ${badgeClasses}`}>
        <Mail className={iconSize} />
        Risky
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className={`bg-muted-foreground/10 text-muted-foreground border-border/20 font-semibold ${badgeClasses}`}>
      <HelpCircle className={iconSize} />
      {status}
    </Badge>
  );
};
