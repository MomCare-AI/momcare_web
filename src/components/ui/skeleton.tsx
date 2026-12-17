import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "animate-pulse rounded-md bg-zinc-200/70 motion-reduce:animate-none",
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
