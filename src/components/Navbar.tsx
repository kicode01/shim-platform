"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { getHostSurface, getSurfaceOrigin, getWorkspaceHref } from "@/lib/domain";
import { performFullLogoutRedirect } from "@/lib/client-auth";
import { ProfileAvatarGlyph } from "@/components/ProfileAvatarGlyph";
import ProfileEditModal, {
  type EditableProfileData,
} from "@/components/ProfileEditModal";
import { PROFILE_SYNC_EVENT, PROFILE_SYNC_STORAGE_KEY } from "@/lib/profile";
import { ArrowRight } from "lucide-react";
import { AnimatedLogOutIcon, AnimatedSettingsIcon } from "@/components/ui/AnimatedIcons";

export default function Navbar({ initialHost = "" }: { initialHost?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();

  const [host, setHost] = useState(initialHost);
  useEffect(() => {
    if (typeof window !== "undefined") {
      setHost(window.location.host);
    }
  }, []);

  const surface = getHostSurface(host);
  const isStudioHost = surface === "studio";
  const isWalletHost = surface === "wallet";

  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isValidateMode = pathname.startsWith("/validate");
  const isDashboardMode = pathname.startsWith("/dashboard") || (isStudioHost && !isAuthPage && !isValidateMode);
  const isPortalMode = pathname.startsWith("/portal") || (isWalletHost && !isAuthPage && !isValidateMode);
  const isLandingMode = !isDashboardMode && !isPortalMode && (pathname === "/" || isAuthPage);

  const [confirmLogout, setConfirmLogout] = useState(false);
  const logoutTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [navigatingWorkspace, setNavigatingWorkspace] = useState(false);
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [liveProfile, setLiveProfile] = useState<{
    name?: string | null;
    email?: string | null;
    avatarIcon?: string | null;
    canEditProfile?: boolean;
  } | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  const sessionUserId = (session?.user as { id?: string } | undefined)?.id;

  const syncProfileState = useCallback(async () => {
    if (!sessionUserId) return;
    try {
      const res = await fetch("/api/profile", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (!data?.user) return;
      setLiveProfile({
        name: data.user.name ?? null,
        email: data.user.email ?? null,
        avatarIcon: data.user.avatarIcon ?? null,
        canEditProfile: Boolean(data.canEditProfile),
      });
      if (!data.canEditProfile) {
        setProfileEditOpen(false);
      }
    } catch {
      // Ignore transient background sync errors
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (!sessionUserId) {
      setLiveProfile(null);
      setProfileEditOpen(false);
      return;
    }
    void syncProfileState();
  }, [sessionUserId, pathname, syncProfileState]);

  useEffect(() => {
    if (!sessionUserId) return;

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void syncProfileState();
      }
    };
    const handleFocusOrEvent = () => {
      void syncProfileState();
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === PROFILE_SYNC_STORAGE_KEY) {
        void syncProfileState();
      }
    };

    window.addEventListener("focus", handleFocusOrEvent);
    window.addEventListener(PROFILE_SYNC_EVENT, handleFocusOrEvent);
    window.addEventListener("storage", handleStorage);
    document.addEventListener("visibilitychange", handleVisibility);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncProfileState();
      }
    }, 8000);

    return () => {
      window.removeEventListener("focus", handleFocusOrEvent);
      window.removeEventListener(PROFILE_SYNC_EVENT, handleFocusOrEvent);
      window.removeEventListener("storage", handleStorage);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.clearInterval(intervalId);
    };
  }, [sessionUserId, syncProfileState]);

  useEffect(() => {
    if (accountMenuOpen && sessionUserId) {
      void syncProfileState();
    }
  }, [accountMenuOpen, sessionUserId, syncProfileState]);

  useEffect(() => {
    setAccountMenuOpen(false);
    setNavigatingWorkspace(false);
  }, [pathname]);

  useEffect(() => {
    if (!accountMenuOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen]);

  const userRole = (session?.user as any)?.role as string | undefined;
  const dashboardSuffix =
    userRole === "admin"
      ? ".admin"
      : userRole === "organizer"
        ? ".studio"
        : surface === "hq"
          ? ".admin"
          : surface === "studio"
            ? ".studio"
            : null;
  const isDarkHeader =
    isLandingMode || isValidateMode || (!isDashboardMode && !isPortalMode);
  const workspaceHref = getWorkspaceHref(userRole, host);
  const workspaceLabel =
    userRole === "member"
      ? "Wallet"
      : userRole === "admin"
        ? "Admin"
        : "Studio";

  const performSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    if (logoutTimeoutRef.current) clearTimeout(logoutTimeoutRef.current);
    setConfirmLogout(false);
    setAccountMenuOpen(false);

    await performFullLogoutRedirect();
  };

  const handleLogoutClick = async () => {
    if (!confirmLogout) {
      setConfirmLogout(true);
      if (logoutTimeoutRef.current) clearTimeout(logoutTimeoutRef.current);
      logoutTimeoutRef.current = setTimeout(() => setConfirmLogout(false), 3000);
      return;
    }

    await performSignOut();
  };

  const roleLabel =
    userRole === "admin"
      ? "Admin"
      : userRole === "member"
        ? "Attendee"
        : "Organizer";
  const effectiveName = liveProfile?.name ?? session?.user?.name;
  const displayName = effectiveName || roleLabel;
  const displayEmail = liveProfile?.email ?? session?.user?.email ?? "";
  const canEditProfile =
    liveProfile !== null
      ? Boolean(liveProfile.canEditProfile)
      : Boolean(session?.user?.canEditProfile);
  const effectiveAvatarIcon = canEditProfile
    ? (liveProfile ? liveProfile.avatarIcon : session?.user?.avatarIcon) ?? null
    : null;

  const renderAccountMenu = () => (
    <div className="relative shrink-0" ref={accountMenuRef}>
      <button
        type="button"
        onClick={() => {
          setConfirmLogout(false);
          setAccountMenuOpen((prev) => !prev);
        }}
        aria-haspopup="menu"
        aria-expanded={accountMenuOpen}
        aria-label="Account menu"
        title={displayEmail || displayName}
        className={`mob-avatar w-8 h-8 flex items-center justify-center font-bold text-xs shrink-0 rounded-xl transition-[transform,background-color,box-shadow] duration-150 active:scale-[0.95] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/40 ${
          accountMenuOpen
            ? "bg-espresso-900 text-parchment-50 ring-2 ring-copper-600/35"
            : "bg-espresso-900 text-parchment-50 hover:bg-espresso-800"
        }`}
      >
        <ProfileAvatarGlyph
          avatarIcon={effectiveAvatarIcon}
          name={effectiveName}
          size={15}
        />
      </button>

      <AnimatePresence>
        {accountMenuOpen && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-espresso-900/12 bg-white p-2 shim-overlay-panel z-50 text-left origin-top-right"
          >
            <div className="px-2.5 py-2 border-b border-espresso-900/10 mb-1.5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-espresso-900 text-parchment-50 flex items-center justify-center font-bold text-xs shrink-0">
                <ProfileAvatarGlyph
                  avatarIcon={effectiveAvatarIcon}
                  name={effectiveName}
                  size={15}
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink-900 truncate">
                    {displayName}
                  </span>
                  <span className="shrink-0 rounded-md border border-espresso-900/10 bg-parchment-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-700">
                    {roleLabel}
                  </span>
                </div>
                {displayEmail && (
                  <p className="mt-0.5 text-[11px] text-ink-500 truncate">
                    {displayEmail}
                  </p>
                )}
              </div>
            </div>

            {canEditProfile && (
              <button
                type="button"
                role="menuitem"
                disabled={signingOut}
                onClick={() => {
                  setAccountMenuOpen(false);
                  setProfileEditOpen(true);
                }}
                className="w-full flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-ink-700 hover:bg-parchment-100 hover:text-ink-900 transition-colors cursor-pointer disabled:opacity-60"
              >
                <span className="flex items-center gap-2.5">
                  <AnimatedSettingsIcon size={16} className="shrink-0 text-copper-700" />
                  <span>Edit profile</span>
                </span>
                <span className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-copper-50 text-copper-700 border border-copper-200">
                  Beta
                </span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              disabled={signingOut}
              onClick={() => performSignOut()}
              className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-60"
            >
              <AnimatedLogOutIcon size={16} knockoutColor="#FFFFFF" className="shrink-0" />
              <span>
                {signingOut ? "Signing out..." : "Sign out"}
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const handleWorkspaceClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (navigatingWorkspace) return;
    setNavigatingWorkspace(true);

    if (workspaceHref.startsWith("/api/")) {
      try {
        const res = await fetch("/api/auth/handoff");
        if (res.ok) {
          const data = await res.json();
          if (data?.url) {
            // Replace the current /validate or / entry so Browser Back from
            // Dashboard/Portal does not return out to public pages.
            window.location.replace(data.url);
            return;
          }
        }
      } catch {
        // Fall back to direct handoff replace below.
      }
      window.location.replace(workspaceHref);
      return;
    }

    router.replace(workspaceHref);
    setNavigatingWorkspace(false);
  };

  const renderWorkspaceLink = (className: string, showArrow = false) => (
    <a
      href={workspaceHref}
      onClick={handleWorkspaceClick}
      aria-busy={navigatingWorkspace}
      className={className}
    >
      <span>{workspaceLabel}</span>
      {showArrow && <ArrowRight size={14} className="shrink-0" />}
    </a>
  );

  const renderLandingLogoutButton = () => (
    <button
      type="button"
      onClick={handleLogoutClick}
      className={`mob-icon-btn shrink-0 flex items-center justify-center transition-all overflow-hidden ${
        confirmLogout
          ? "px-2.5 sm:px-0 sm:w-[80px] h-8 rounded-xl bg-red-600 text-white font-semibold"
          : "w-8 h-8 rounded-xl text-parchment-300/70 hover:text-red-400 hover:bg-red-500/10"
      }`}
      title="Sign Out"
    >
      {confirmLogout ? (
        <span className="text-[11px] sm:text-xs font-semibold tracking-wide whitespace-nowrap">
          Confirm
        </span>
      ) : (
        <AnimatedLogOutIcon size={18} knockoutColor="#120E0C" />
      )}
    </button>
  );

  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
    // Prefetch pages for fast transitions.
    //
    // Deferred a frame and wrapped in try/catch on purpose. `router.prefetch`
    // reaches into the App Router's action queue, which throws
    // "Internal Next.js error: Router action dispatched before initialization"
    // (E668) if it is called before the router has finished mounting. During
    // Fast Refresh the router module is briefly re-initialized while this
    // effect re-runs, which is exactly that window — it showed up as an
    // uncaught error in the console during HMR. A prefetch is only a
    // best-effort optimisation, so it must never surface an error.
    const raf = requestAnimationFrame(() => {
      try {
        router.prefetch('/validate');
        if (typeof window !== "undefined") {
          const host = window.location.hostname;
          if (!host.includes("shim-wallet")) {
            router.prefetch('/dashboard');
          }
          if (!host.includes("shim-studio") && !host.includes("shim-hq")) {
            router.prefetch('/portal');
          }
        }
      } catch {
        /* Router not ready yet; the next mount will prefetch instead. */
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [router]);

  if (
    pathname.startsWith("/kiosk") ||
    pathname.startsWith("/scanner") ||
    pathname.startsWith("/attend")
  ) {
    return null;
  }

  const validateHomeHref =
    isStudioHost || isWalletHost ? `${getSurfaceOrigin("hq", host)}/` : "/";

  return (
    <>
      <header className={`sticky top-0 z-50 no-print transition-colors duration-300 flex items-center h-16 ${
        isDarkHeader
          ? `${isLandingMode ? "mob-nav-landing " : ""}bg-espresso-950 border-b border-white/10`
          : "bg-white/95 backdrop-blur-md border-b border-espresso-900/10"
      }`}>
        <div className="mob-nav-inner w-full px-4 sm:px-6 h-full flex justify-between items-center gap-2">
          
          {/* Left area — Brand Logo */}
          <div className="shrink-0 h-full flex items-center">
            <Link 
              href={
                isLandingMode
                  ? "/"
                  : isPortalMode
                    ? "/portal"
                    : isValidateMode
                      ? (session?.user ? workspaceHref : validateHomeHref)
                      : "/dashboard"
              }
              onClick={(e) => {
                if (pathname === "/") {
                  e.preventDefault();
                  window.location.reload();
                }
              }}
              className={`flex items-center h-full z-50 ${
                (pathname === "/dashboard" || pathname === "/portal") ? 'cursor-default pointer-events-none' : ''
              }`}
            >
              <div className="flex flex-col items-start">
                <div className="mob-lockup-row flex items-start gap-2.5">
                <motion.img
                  src={isDarkHeader ? "/logo-dark.svg" : "/logo-light.svg"}
                  alt="shim logo"
                  width={isLandingMode ? 48 : 24}
                  height={isLandingMode ? 48 : 24}
                  initial={false}
                  animate={{
                    height: isLandingMode ? 48 : 24,
                    width: isLandingMode ? 48 : 24
                  }}
                  transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
                  className="mob-logo shrink-0 object-contain"
                />
                <div className={`mob-lockup relative flex flex-col ${isLandingMode ? "items-start" : "items-center"}`}>
                <div className="flex items-baseline">
                  <motion.span 
                    initial={false}
                    animate={{ 
                      fontSize: isLandingMode ? "38px" : "24px",
                      color: isDarkHeader ? "#FAF7F4" : "#1A1512"
                    }}
                    transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
                    className="mob-wordmark font-black tracking-[-0.07em] lowercase leading-none"
                    style={{
                      fontFamily: 'var(--font-inter), system-ui, sans-serif',
                      fontSize: isLandingMode ? "38px" : "24px",
                      color: isDarkHeader ? "#FAF7F4" : "#1A1512",
                      transformOrigin: 'left center',
                    }}
                  >
                    shim
                  </motion.span>
                
                <AnimatePresence initial={false} mode="wait">
                  {isDashboardMode && dashboardSuffix && (
                    <motion.span 
                      key={`dashboard-${dashboardSuffix}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="mob-suffix text-copper-600 text-2xl font-black tracking-[-0.07em] lowercase leading-none"
                      style={{ fontFamily: 'var(--font-inter), system-ui, sans-serif' }}
                    >
                      {dashboardSuffix}
                    </motion.span>
                  )}
                  {isPortalMode && (
                    <motion.span 
                      key="portal"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="mob-suffix text-copper-600 text-2xl font-black tracking-[-0.07em] lowercase leading-none"
                      style={{ fontFamily: 'var(--font-inter), system-ui, sans-serif' }}
                    >
                      .wallet
                    </motion.span>
                  )}
                  {isValidateMode && (
                    <motion.span 
                      key="validate"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="mob-suffix text-copper-500 text-2xl font-black tracking-[-0.07em] lowercase leading-none"
                      style={{ fontFamily: 'var(--font-inter), system-ui, sans-serif' }}
                    >
                      .validate
                    </motion.span>
                  )}
                </AnimatePresence>
                </div>
                <AnimatePresence mode="wait">
                  {isLandingMode && (
                    <motion.span 
                      key="subtitle"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.28 }}
                      className="mob-tagline absolute left-0 top-full -mt-[2px] block text-[7.5px] font-bold text-parchment-300/70 uppercase tracking-[0.22em] whitespace-nowrap text-left"
                    >
                      Digital Credential Platform
                    </motion.span>
                  )}
                </AnimatePresence>
                </div>
                </div>
                </div>
            </Link>
          </div>

          {/* Middle Spacer */}
          <div className="mob-nav-spacer flex-1 flex justify-center h-full" />

          {/* Right Section */}
          <div className="flex items-center justify-end h-full shrink-0 w-auto">
            {(isMounted || Boolean(initialHost) || Boolean(session)) && (
              <AnimatePresence initial={false} mode="wait">
                {isLandingMode && (
                  <motion.div 
                    key="landing-right"
                    initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
                  className="mob-nav-right flex items-center gap-2 sm:gap-5"
                >
                  {!isAuthPage && (
                    <>
                      <Link href="/validate" className="mob-cta text-sm font-medium text-parchment-50 hover:text-white transition-colors flex items-center gap-1.5 bg-copper-600/15 border border-copper-500/60 hover:bg-copper-600/25 rounded-xl px-3.5 py-1.5 whitespace-nowrap shadow-sm">
                        Verify
                      </Link>
                      <div className="mob-divider h-5 w-px bg-white/15 shrink-0 hidden sm:block"></div>
                      {session?.user ? (
                        <>
                          {renderLandingLogoutButton()}
                          {renderWorkspaceLink(
                            "mob-cta bg-copper-600 hover:bg-copper-500 text-white transition-colors text-sm font-semibold rounded-xl px-4 py-2 flex items-center gap-2 whitespace-nowrap shadow-sm",
                            true
                          )}
                        </>
                      ) : (
                        <>
                          <Link href="/login" className="mob-cta text-sm font-medium text-parchment-200 hover:text-white transition-colors whitespace-nowrap px-2 py-1.5 rounded-lg">
                            Sign In
                          </Link>
                          <Link href="/register" className="mob-cta bg-copper-600 hover:bg-copper-500 text-white transition-colors text-sm font-semibold rounded-xl px-4 py-2 flex items-center gap-2 whitespace-nowrap shadow-sm">
                            Get Started
                            <ArrowRight size={14} className="shrink-0" aria-hidden="true" />
                          </Link>
                        </>
                      )}
                    </>
                  )}
                </motion.div>
              )}

              {isDashboardMode && (
                <motion.div 
                  key="dashboard-right"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
                  className="mob-nav-right flex items-center gap-3 sm:gap-4 h-full"
                >
                  <Link
                    href="/validate"
                    className="mob-cta flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-copper-600 text-white hover:bg-copper-700 transition-colors active:scale-[0.98] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/40"
                  >
                    <span className="text-xs font-bold tracking-wide uppercase">
                      Verify
                    </span>
                  </Link>

                  <div className="mob-divider w-px h-5 bg-espresso-900/15 mx-1"></div>

                  {renderAccountMenu()}
                </motion.div>
              )}

              {isPortalMode && (
                <motion.div
                  key="portal-right"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
                  className="mob-nav-right flex items-center gap-3 sm:gap-4 h-full"
                >
                  {renderAccountMenu()}
                </motion.div>
              )}

              {isValidateMode && (
                <motion.div 
                  key="validate-right"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
                  className="mob-nav-right flex items-center gap-3 sm:gap-5"
                >
                  {session?.user ? (
                    renderWorkspaceLink(
                      "mob-cta flex items-center justify-center bg-copper-600 hover:bg-copper-500 text-white transition-colors rounded-xl px-4 py-2 shadow-sm text-sm font-semibold whitespace-nowrap"
                    )
                  ) : (
                    (() => {
                      const isSubdomain = isStudioHost || isWalletHost;
                      const homeHref = validateHomeHref;
                      const loginHref = isSubdomain ? `${getSurfaceOrigin("hq", host)}/login` : "/login";
                      const HomeTag = isSubdomain ? "a" : Link;
                      const LoginTag = isSubdomain ? "a" : Link;
                      return (
                        <div className="flex items-center gap-2 sm:gap-5">
                          <HomeTag href={homeHref} className="mob-cta text-sm font-medium text-parchment-200 hover:text-white transition-colors whitespace-nowrap px-2 py-1.5 rounded-lg">
                            Home
                          </HomeTag>
                          <LoginTag href={loginHref} className="mob-cta flex items-center justify-center bg-copper-600 hover:bg-copper-500 text-white transition-colors rounded-xl px-4 py-2 shadow-sm text-sm font-semibold whitespace-nowrap">
                            Sign In
                          </LoginTag>
                        </div>
                      );
                    })()
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            )}
          </div>
        </div>
      </header>
      {sessionUserId && (
        <ProfileEditModal
          open={profileEditOpen}
          onClose={() => setProfileEditOpen(false)}
          onSaved={(updated: EditableProfileData) =>
            setLiveProfile((prev) => ({
              ...prev,
              name: updated.name,
              email: updated.email,
              avatarIcon: updated.avatarIcon,
              canEditProfile: true,
            }))
          }
          onFeatureDisabled={() =>
            setLiveProfile((prev) => ({
              ...prev,
              avatarIcon: null,
              canEditProfile: false,
            }))
          }
        />
      )}
    </>
  );
}

