import { Crumbs } from "./ui";
import { SearchBox } from "./topbar";

export function PageTop({ crumbs }: { crumbs: { label: string; href?: string }[] }) {
  return (
    <div className="flex items-center justify-between gap-4 h-16 lg:h-24">
      <Crumbs items={crumbs} />
      <SearchBox />
    </div>
  );
}
