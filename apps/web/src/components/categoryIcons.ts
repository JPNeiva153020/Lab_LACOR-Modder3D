import { Bot, Fan, FilePlus2, FolderOpen, GraduationCap, Route, Swords, Thermometer, type LucideIcon } from 'lucide-react';
import type { ProjectCategory } from '@lacor/schema';

export const CATEGORY_ICONS: Record<ProjectCategory, LucideIcon> = {
  blank: FilePlus2,
  training: GraduationCap,
  iot: Thermometer,
  line_follower: Route,
  sumo: Swords,
  drone: Fan,
  robot: Bot,
  other: FolderOpen,
};
