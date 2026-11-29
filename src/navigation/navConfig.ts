/**
 * navConfig — Single source of truth for all navigation tabs
 * Primary tabs: visible in BottomNav (mobile) / NavRail (tablet) / ApexHeaderDock (desktop)
 * Secondary tabs: overflow sheet (mobile) / full list (desktop/tablet)
 */
import { LayoutGrid, CheckSquare, Clock, User } from 'lucide-vue-next'
import type { ActiveTab } from '@/types/mindset'
import type { Component } from 'vue'

export interface NavTab {
  key: ActiveTab
  icon: Component
  label: string
  shortLabel: string
  primary: boolean
}

export const NAV_TABS: NavTab[] = [
  { key: 'dashboard', icon: LayoutGrid,  label: 'Home',    shortLabel: 'Home',    primary: true },
  { key: 'tasks',     icon: CheckSquare, label: 'Tasks',   shortLabel: 'Tasks',   primary: true },
  { key: 'timetable', icon: Clock,       label: 'Routine', shortLabel: 'Routine', primary: true },
  { key: 'database',  icon: User,        label: 'Profile', shortLabel: 'Profile', primary: true },
]

export const PRIMARY_TABS = NAV_TABS.filter(t => t.primary)
export const SECONDARY_TABS = NAV_TABS.filter(t => !t.primary)
