import { LayoutDashboard, ListTodo, CalendarDays, Columns3, Flame, Brain, ChartColumn, Settings } from "lucide-react";

export const navigation = [

    {
        name: "Dashboard",
        path: "/",
        icon: LayoutDashboard
    },

    {
        name: "All Tasks",
        path: "/tasks",
        icon: ListTodo
    },

    {
        name: "Daily Planner",
        path: "/planner",
        icon: CalendarDays
    },

    {
        name: "Kanban Board",
        path: "/kanban",
        icon: Columns3
    },

    {
        name: "Habit Tracker",
        path: "/habits",
        icon: Flame
    },

    {
        name: "Focus Room",
        path: "/focus",
        icon: Brain
    },

    {
        name: "Analytics",
        path: "/analytics",
        icon: ChartColumn
    },

    {
        name: "Profile & Settings",
        path: "/settings",
        icon: Settings
    }

];
