"use client";

import Link from "next/link";
import {
  Activity,
  Award,
  Languages,
  LogIn,
  LogOut,
  Map as MapIcon,
  Table2,
} from "lucide-react";
import PushControls from "@/components/PushControls";
import ThemeToggle from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";

export type ActiveTab = "map" | "explorer" | "model";

interface AppSidebarProps {
  lang: "bn" | "en";
  onToggleLang: () => void;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  latestObservedWeek: string;
  isLiveApi: boolean;
  dataAsOf: string;
  dataAgeDays: number;
  isStaleData: boolean;
}

export default function AppSidebar({
  lang,
  onToggleLang,
  activeTab,
  onTabChange,
  latestObservedWeek,
  isLiveApi,
  dataAsOf,
  dataAgeDays,
  isStaleData,
}: AppSidebarProps) {
  const { data: session } = authClient.useSession();
  const navItems: {
    id: ActiveTab;
    label: string;
    icon: typeof MapIcon;
  }[] = [
    {
      id: "map",
      label: lang === "bn" ? "ম্যাপ ও পূর্বাভাস" : "Map & Forecast",
      icon: MapIcon,
    },
    {
      id: "explorer",
      label: lang === "bn" ? "৬৪ জেলার তুলনা" : "64 Districts",
      icon: Table2,
    },
    {
      id: "model",
      label: lang === "bn" ? "মডেল ও সততা" : "Model & Caveats",
      icon: Award,
    },
  ];

  return (
    <Sidebar collapsible="icon" className="no-print">
      <SidebarHeader className="border-b border-sidebar-border py-3">
        <div className="flex items-center gap-2.5 px-1">
          <div className="flex size-8 shrink-0 items-center justify-center border border-sky-500/30 bg-sky-500/10 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
            <Activity className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-xs font-bold tracking-tight text-sidebar-foreground">
              {lang === "bn" ? "ডেঙ্গু পূর্বাভাস" : "Dengue Forecast"}
            </p>
            <p className="truncate text-[10px] text-muted-foreground">
              {lang === "bn"
                ? `৬৪ জেলা • ${latestObservedWeek}`
                : `64 Districts • ${latestObservedWeek}`}
            </p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>
            {lang === "bn" ? "নেভিগেশন" : "Navigation"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={activeTab === item.id}
                      tooltip={item.label}
                      onClick={() => onTabChange(item.id)}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>
            {lang === "bn" ? "সিস্টেম স্ট্যাটাস" : "System Status"}
          </SidebarGroupLabel>
          <SidebarGroupContent className="space-y-2 px-2">
            <Badge
              variant="outline"
              className={`w-full justify-start ${
                isLiveApi
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  isLiveApi ? "bg-emerald-500" : "bg-sky-500"
                }`}
                aria-hidden="true"
              />
              {isLiveApi
                ? "Demo API"
                : lang === "bn"
                  ? "অফলাইন স্ন্যাপশট"
                  : "Offline Snapshot"}
            </Badge>

            <Badge
              variant={isStaleData ? "destructive" : "secondary"}
              className="w-full justify-start truncate"
              title={`Data as of: ${dataAsOf}`}
            >
              {isStaleData
                ? `Data: ${dataAsOf} (${dataAgeDays}d old)`
                : `Data: ${dataAsOf}`}
            </Badge>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="space-y-2 border-t border-sidebar-border">
        <PushControls
          lang={lang}
          isSignedIn={Boolean(session?.user)}
          userDistrict={session?.user?.district}
        />

        {session?.user ? (
          <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center">
            <div className="min-w-0 group-data-[collapsible=icon]:hidden">
              <p className="truncate text-xs font-medium text-sidebar-foreground">
                {session.user.name}
              </p>
              <p className="truncate text-[10px] text-muted-foreground">
                {session.user.district
                  ? `${session.user.district} • ${session.user.email}`
                  : session.user.email}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => authClient.signOut()}
              title={lang === "bn" ? "সাইন আউট" : "Sign out"}
              aria-label={lang === "bn" ? "সাইন আউট" : "Sign out"}
            >
              <LogOut className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            className="w-full justify-center gap-1.5 group-data-[collapsible=icon]:size-7 group-data-[collapsible=icon]:px-0"
            render={<Link href="/login" />}
          >
            <LogIn className="size-3.5" aria-hidden="true" />
            <span className="group-data-[collapsible=icon]:hidden">
              {lang === "bn" ? "সাইন ইন" : "Sign In"}
            </span>
          </Button>
        )}

        <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:flex-col">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleLang}
            className="flex-1 justify-center gap-1.5 group-data-[collapsible=icon]:size-7 group-data-[collapsible=icon]:px-0"
            title={lang === "bn" ? "Switch to English" : "বাংলায় দেখুন"}
          >
            <Languages className="size-3.5" aria-hidden="true" />
            <span className="group-data-[collapsible=icon]:hidden">
              {lang === "bn" ? "EN" : "বাংলা"}
            </span>
          </Button>
          <ThemeToggle lang={lang} />
        </div>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
