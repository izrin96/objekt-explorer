import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const toolbarTrigger = cn(
  buttonVariants({ variant: "outline", size: "sm" }),
  "data-active:border-foreground gap-1.5",
);
