import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva("button", {
  variants: { variant: {
    primary: "button-primary", outline: "button-outline", ghost: "button-ghost", ai: "button-ai", quiet: "button-quiet",
  }, size: { default: "", sm: "button-sm", icon: "button-icon" } },
  defaultVariants: { variant: "primary", size: "default" },
});

export function Button({ asChild, variant, size, className, ...props }: ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : "button";
  return <Component className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
