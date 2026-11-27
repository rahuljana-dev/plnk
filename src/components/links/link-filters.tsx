import { Search } from "lucide-react";
import Form from "next/form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { LinkFilters } from "@/server/queries";

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "disabled", label: "Disabled" },
  { value: "expired", label: "Expired" },
];

const sortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "clicks", label: "Most engagements" },
];

function FilterSelect({
  name,
  label,
  defaultValue,
  options,
}: {
  name: string;
  label: string;
  defaultValue: string;
  options: { value: string; label: string }[];
}) {
  return (
    <Select name={name} defaultValue={defaultValue}>
      <SelectTrigger
        aria-label={label}
        className="min-w-40 bg-card px-3"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className="py-2">
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function LinkFiltersForm({ filters }: { filters: LinkFilters }) {
  const key = `${filters.q}|${filters.status}|${filters.sort}`;

  return (
    <Form key={key} action="/dashboard/links" className="mb-5 flex flex-wrap gap-3">
      <div className="relative min-w-0 flex-1 basis-64">
        <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
        <Input
          name="q"
          type="search"
          aria-label="Search links"
          placeholder="Search links"
          defaultValue={filters.q}
          className="bg-card pl-9"
        />
      </div>
      <FilterSelect
        name="status"
        label="Status"
        defaultValue={filters.status}
        options={statusOptions}
      />
      <FilterSelect
        name="sort"
        label="Sort by"
        defaultValue={filters.sort}
        options={sortOptions}
      />
      <Button type="submit" variant="outline">
        Apply
      </Button>
    </Form>
  );
}
