import { Folder, CheckSquare, Bug, Clock } from "lucide-react";
import { ModuleHub } from "@/components/ModuleHub";

export default function ProjectsOverviewPage() {
  return (
    <ModuleHub
      title="Projects"
      description="Projects, tasks, bugs, and timesheets."
      icon={<Folder className="h-6 w-6 text-primary" />}
      links={[
        { title: "Projects", description: "Browse and manage projects.", href: "/projects/projects", icon: Folder },
        { title: "Tasks", description: "Track project tasks.", href: "/projects/tasks", icon: CheckSquare },
        { title: "Bugs", description: "Log and resolve bugs.", href: "/projects/bugs", icon: Bug },
        { title: "Timesheets", description: "Review recorded time.", href: "/projects/timesheets", icon: Clock },
      ]}
    />
  );
}
