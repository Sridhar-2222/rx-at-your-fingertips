import { MedicineSearch } from '@/components/medicine-search';
import { LocalVideoPlayer } from '@/components/local-video-player';
import { Link } from "@tanstack/react-router";
import { ChevronRight, ChevronDown } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { groupChemistTasks } from "@/lib/chemist-home-sections";
import { homeUi, type Task } from "@/lib/role-home";

export function ChemistTaskSections({
  tasks,
  heading = true,
}: {
  tasks: Task[];
  heading?: boolean;
}) {
  const { t } = useLang();
  const groups = groupChemistTasks(tasks);
  return (
    <div className="space-y-4">
      {heading && <h3 className="text-lg font-bold">{t(homeUi.whatToDo)}</h3>}
      <MedicineSearch />
      <LocalVideoPlayer />
      {groups.map((group) =>
        group.key === "other" ? (
          <details key={group.key} className="group rounded-xl border p-3">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-bold [&::-webkit-details-marker]:hidden">
              {t(group.title)}
              <ChevronDown
                aria-hidden
                className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180"
              />
            </summary>
            <TaskList tasks={group.tasks} />
          </details>
        ) : (
          <section
            key={group.key}
            aria-labelledby={`chemist-section-${group.key}`}
            className="space-y-2"
          >
            <h4 id={`chemist-section-${group.key}`} className="text-lg font-bold text-primary">
              {t(group.title)}
            </h4>
            <TaskList tasks={group.tasks} />
          </section>
        ),
      )}
    </div>
  );
}

function TaskList({ tasks }: { tasks: Task[] }) {
  const { t } = useLang();
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {tasks.map((task) => (
        <li key={task.to + task.title.en}>
          <Link
            to={task.to}
            className="flex min-h-16 items-center gap-3 rounded-xl border-2 border-primary/30 bg-background p-3 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-bold leading-snug text-primary">
                {t(task.title)}
              </span>
              <span className="block text-sm leading-snug text-muted-foreground">
                {t(task.hint)}
              </span>
            </span>
            <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-primary" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

