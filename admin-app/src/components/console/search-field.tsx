import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Filter input with a leading search icon. `className` applies to the wrapper (sizing). */
export function SearchField({ className, ...props }: React.ComponentProps<typeof Input>) {
  return (
    <div className={cn("search-field", className)}>
      <Search className="search-field__icon" aria-hidden />
      <Input type="text" {...props} />
    </div>
  );
}
