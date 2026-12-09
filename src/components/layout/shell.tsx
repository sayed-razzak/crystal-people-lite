"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Dialog, DropdownMenu } from "radix-ui";
import { ArrowLeftRight, ChartNoAxesCombined, ChevronDown, ClipboardCheck, Clock3, FlaskConical, House, LayoutDashboard, LogIn, LogOut, Menu, Sparkles, UsersRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand, CrystalLogo, Notice } from "@/components/ui/common";
import { ProfileAvatar } from "@/components/ui/profile-avatar";
import type { Profile } from "@/lib/domain";

const managerNav = [
  { path: "dashboard", label: "Overview", icon: LayoutDashboard },
  { path: "employees", label: "Employees", icon: UsersRound },
  { path: "reviews", label: "Monthly Reviews", icon: ClipboardCheck },
  { path: "analytics", label: "Analytics & Reports", icon: ChartNoAxesCombined },
  { path: "copilot", label: "AI Copilot", icon: Sparkles },
];

export function Shell({ profile, employeeCode, sample = false, children }: {
  profile: Profile; employeeCode?: string; sample?: boolean; children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const manager = profile.role === "manager";
  const base = sample ? "/sample" : manager ? "/manager" : "/employee";
  const home = `${base}/${!manager && sample ? "employee" : "dashboard"}`;
  const nav = manager ? managerNav : [
    { path: !sample ? "dashboard" : "employee", label: "Overview", icon: House },
    { path: !sample ? "dashboard#history" : "employee#history", label: "Performance History", icon: Clock3 },
  ];
  const section = manager ? managerNav.find(({ path }) => pathname.includes(`/${path}`))?.label ?? "Overview" : "My performance";

  async function signOut() {
    setSigningOut(true);
    try {
      const response = await fetch("/api/auth", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "sign-out" }),
      });
      if (!response.ok) throw new Error();
      router.replace("/login");
      router.refresh();
    } catch {
      setSignOutError(true);
      setSigningOut(false);
    }
  }

  function sidebar(mobile: boolean) {
    return <>
      <div className="sidebar-brand"><Link href={home} onClick={() => setMobileOpen(false)}><Brand /></Link>
        {mobile && <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Close navigation"><X size={20} /></Button></Dialog.Close>}
      </div>
      <nav className="side-nav" aria-label="Workspace navigation">
        <div className="nav-caption">WORKSPACE</div>
        {nav.map(({ path, label, icon: Icon }) => {
          const href = `${base}/${path}`;
          const active = pathname === href || pathname.startsWith(href + "/");
          return <Link key={path} href={href} onClick={() => setMobileOpen(false)} className={active ? "side-link active" : "side-link"} aria-current={active ? "page" : undefined}>
            <Icon size={18} strokeWidth={1.8} />{label}
          </Link>;
        })}
      </nav>
      <div className="sidebar-bottom">
        <div className="prototype-label"><FlaskConical size={16} /><div><strong>Assessment prototype</strong><span>{sample ? "Read-only fictional data" : "Fictional demonstration data"}</span></div></div>
        <div className="side-account"><ProfileAvatar employeeCode={employeeCode} avatarKey={profile.avatar_key} size={40} />
          <div><strong>{profile.full_name}</strong><span>{profile.designation ?? (manager ? "Manager workspace" : "Employee workspace")}</span></div></div>
      </div>
    </>;
  }

  return <div className="shell">
    <a className="skip-link" href="#main">Skip to content</a>
    <aside className="desktop-sidebar">{sidebar(false)}</aside>
    <header className="topbar">
      <div className="topbar-left">
        <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
          <Dialog.Trigger asChild><Button variant="ghost" size="icon" className="mobile-menu" aria-label="Open navigation"><Menu size={21} /></Button></Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="drawer-overlay" />
            <Dialog.Content className="drawer" aria-describedby={undefined}>
              <Dialog.Title className="sr-only">Workspace navigation</Dialog.Title>{sidebar(true)}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <CrystalLogo size={36} className="mobile-mark" />
        <div className="breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>{section}</strong></div>
      </div>
      <div className="topbar-actions">
        {sample && <span className="workspace-badge"><i /> <span>Sample workspace</span></span>}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild><button className="account-trigger" aria-label={`Account menu for ${profile.full_name}`}>
            <ProfileAvatar employeeCode={employeeCode} avatarKey={profile.avatar_key} size={40} /><ChevronDown size={14} aria-hidden="true" />
          </button></DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="account-menu" align="end" sideOffset={8}>
              <DropdownMenu.Label className="account-menu-label">{profile.full_name}<small>{profile.designation ?? (manager ? "Manager" : "Employee")}</small>
                {profile.department && <small>{profile.department}</small>}</DropdownMenu.Label>
              <DropdownMenu.Separator className="menu-divider" />
              {sample ? <>
                <DropdownMenu.Item asChild><Link className="account-menu-item" href={manager ? "/sample/employee" : "/sample/dashboard"}><ArrowLeftRight size={16} /> {manager ? "Employee preview" : "Manager preview"}</Link></DropdownMenu.Item>
                <DropdownMenu.Item asChild><Link className="account-menu-item" href="/login"><LogIn size={16} /> Sign in</Link></DropdownMenu.Item>
              </> : <DropdownMenu.Item className="account-menu-item" onSelect={() => void signOut()} disabled={signingOut}><LogOut size={16} /> {signingOut ? "Signing out…" : "Sign out"}</DropdownMenu.Item>}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
    <main className="main" id="main" tabIndex={-1}>{signOutError && <Notice tone="error">Could not sign out. Try again.</Notice>}{children}</main>
  </div>;
}
