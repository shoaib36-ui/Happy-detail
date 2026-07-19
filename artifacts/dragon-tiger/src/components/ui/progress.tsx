import React from "react";
import { Progress as RadixProgress } from "@radix-ui/react-progress";

export const Progress = React.forwardRef<
  React.ElementRef<typeof RadixProgress>,
  React.ComponentPropsWithoutRef<typeof RadixProgress> & { indicatorClassName?: string }
>(({ className, value, indicatorClassName, ...props }, ref) => (
  <RadixProgress
    ref={ref}
    className={`relative h-4 w-full overflow-hidden rounded-full bg-secondary ${className || ""}`}
    {...props}
  >
    <div
      className={`h-full w-full flex-1 transition-all duration-500 ease-in-out ${indicatorClassName || "bg-primary"}`}
      style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
    />
  </RadixProgress>
));
Progress.displayName = "Progress";
