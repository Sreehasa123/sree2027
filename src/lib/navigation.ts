import {
  Award,
  BookOpen,
  Briefcase,
  Cake,
  CalendarDays,
  Code2,
  Compass,
  FolderGit2,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Home,
  Images,
  LayoutList,
  Microscope,
  Settings,
  Sparkles,
  TrendingUp,
  Trophy,
  Unlock,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  group: 'Daily' | 'Placements & Growth' | 'Story & Records' | 'Reflections & Setup';
  phase: 'P1' | 'P2' | 'P3' | 'P4' | 'P5';
  implemented?: boolean;
  motif: 'flower' | 'star' | 'butterfly';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', path: '/', icon: Home, group: 'Daily', phase: 'P2', implemented: true, motif: 'flower' },
  { id: 'calendar', label: 'Calendar', path: '/calendar', icon: CalendarDays, group: 'Daily', phase: 'P2', implemented: true, motif: 'star' },
  { id: 'journal', label: 'Journal', path: '/journal', icon: BookOpen, group: 'Daily', phase: 'P2', implemented: true, motif: 'butterfly' },
  { id: 'glow-up', label: 'Glow-Up', path: '/glow-up', icon: HeartPulse, group: 'Daily', phase: 'P4', implemented: true, motif: 'flower' },
  { id: 'planner', label: 'Monthly/Weekly Planner', path: '/planner', icon: LayoutList, group: 'Daily', phase: 'P4', implemented: true, motif: 'star' },

  { id: 'dsa', label: 'DSA', path: '/dsa', icon: Code2, group: 'Placements & Growth', phase: 'P3', implemented: true, motif: 'star' },
  { id: 'academics-placement', label: 'Academics & Placement', path: '/academics-placement', icon: GraduationCap, group: 'Placements & Growth', phase: 'P3', implemented: true, motif: 'flower' },
  { id: 'career', label: 'Career', path: '/career', icon: Briefcase, group: 'Placements & Growth', phase: 'P3', implemented: true, motif: 'butterfly' },
  { id: 'projects', label: 'Projects', path: '/projects', icon: FolderGit2, group: 'Placements & Growth', phase: 'P5', implemented: true, motif: 'star' },
  { id: 'personal-dev', label: 'Personal Development', path: '/personal-development', icon: TrendingUp, group: 'Placements & Growth', phase: 'P4', implemented: true, motif: 'butterfly' },

  { id: 'hackathons', label: 'Hackathons', path: '/hackathons', icon: Trophy, group: 'Story & Records', phase: 'P5', implemented: true, motif: 'star' },
  { id: 'achievements', label: 'Achievements', path: '/achievements', icon: Award, group: 'Story & Records', phase: 'P5', implemented: true, motif: 'star' },
  { id: 'nss', label: 'NSS Diaries', path: '/nss', icon: HeartHandshake, group: 'Story & Records', phase: 'P5', implemented: true, motif: 'flower' },
  { id: 'leadership', label: 'Leadership', path: '/leadership', icon: Users, group: 'Story & Records', phase: 'P5', implemented: true, motif: 'butterfly' },
  { id: 'research', label: 'Research', path: '/research', icon: Microscope, group: 'Story & Records', phase: 'P5', implemented: true, motif: 'star' },
  { id: 'memories', label: 'Memories', path: '/memories', icon: Images, group: 'Story & Records', phase: 'P5', implemented: true, motif: 'flower' },

  { id: 'life-unlocked', label: 'Life Unlocked', path: '/life-unlocked', icon: Unlock, group: 'Reflections & Setup', phase: 'P4', implemented: true, motif: 'butterfly' },
  { id: 'ideologies', label: 'Ideologies', path: '/ideologies', icon: Compass, group: 'Reflections & Setup', phase: 'P5', implemented: true, motif: 'flower' },
  { id: 'birthday', label: 'Birthday & Bucket List', path: '/birthday', icon: Cake, group: 'Reflections & Setup', phase: 'P5', implemented: true, motif: 'star' },
  { id: 'yearbook', label: '2027 Yearbook', path: '/yearbook', icon: Sparkles, group: 'Reflections & Setup', phase: 'P5', implemented: true, motif: 'butterfly' },
  { id: 'settings', label: 'Settings', path: '/settings', icon: Settings, group: 'Reflections & Setup', phase: 'P1', implemented: true, motif: 'flower' },
];
