import { useState, useEffect } from 'react';
import { LandingPage } from './components/LandingPage';
import { ProfileBuilder } from './components/ProfileBuilder';
import { OnboardingWizard } from './components/OnboardingWizard';
import { PublicProfileView } from './components/PublicProfileView';
import { AdminOrders } from './components/AdminOrders';
import { AuthPage } from './components/AuthPage';
import { ElekenLanding } from './components/eleken-ui/ElekenLanding';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, increment, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { DEFAULT_PROFILE } from './data/mockProfiles';
import { CardOrder, OrderStatus, UserProfile } from './types';

type View = 'landing' | 'onboarding' | 'builder' | 'tap' | 'auth' | 'admin' | 'eleken';

type AppUser = {
  id: string;
  email: string;
  displayName: string;
};

function isDemoProfile(p: UserProfile | null | undefined): boolean {
  if (!p) return false;
  return (
    p.displayName === DEFAULT_PROFILE.displayName &&
    (p.bio === DEFAULT_PROFILE.bio || p.avatarUrl === DEFAULT_PROFILE.avatarUrl)
  );
}

function createFreshProfile(displayName: string): UserProfile {
  return {
    ...DEFAULT_PROFILE,
    displayName,
    handle: '',
    headline: '',
    location: '',
    bio: '',
    spotlightLabel: 'Visit my website',
    spotlightUrl: '',
    avatarUrl: '',
    coverUrl: '',
    links: [],
  };
}

export function App() {
  const initialHandle =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('u')
      : null;

  const isAdminPath =
    typeof window !== 'undefined' && window.location.pathname === '/admin';

  const [view, setView] = useState<View>(() => {
    if (initialHandle) return 'tap';
    if (isAdminPath) return 'admin';
    if (typeof window !== 'undefined') {
      if (new URLSearchParams(window.location.search).get('view') === 'eleken') {
        return 'eleken';
      }
      const saved = (localStorage.getItem('eazzzy_view') ||
        sessionStorage.getItem('eazzzy_view')) as View | null;
      if (saved && ['landing', 'onboarding', 'builder', 'auth', 'admin'].includes(saved)) {
        return saved;
      }
    }
    return 'landing';
  });
  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const raw = localStorage.getItem('taplink_profile');
      const parsed = raw ? (JSON.parse(raw) as UserProfile) : null;
      const isLegacyOrDemo =
        parsed &&
        (parsed.handle === 'alexrivera' ||
          parsed.displayName === 'Alex Rivera' ||
          isDemoProfile(parsed));
      const saved = isLegacyOrDemo ? null : parsed;
      if (parsed && !saved) {
        localStorage.removeItem('taplink_profile');
      }
      if (initialHandle) {
        if (saved && saved.handle === initialHandle) return saved;
        return { ...DEFAULT_PROFILE, handle: initialHandle };
      }
      return saved ?? DEFAULT_PROFILE;
    } catch {
      return initialHandle ? { ...DEFAULT_PROFILE, handle: initialHandle } : DEFAULT_PROFILE;
    }
  });

  const [loadingPublicProfile, setLoadingPublicProfile] = useState(Boolean(initialHandle));
  const [user, setUser] = useState<AppUser | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authReady, setAuthReady] = useState(false);

  // Persist current view across refreshes
  useEffect(() => {
    if (typeof window !== 'undefined' && view !== 'tap') {
      try {
        localStorage.setItem('eazzzy_view', view);
        sessionStorage.setItem('eazzzy_view', view);
      } catch {
        // ignore storage quota errors
      }
    }
  }, [view]);

  // Persist in-progress profile edits across refreshes (never persist demo data or ?u= public views)
  useEffect(() => {
    if (typeof window === 'undefined' || initialHandle || !user?.id || isDemoProfile(profile)) {
      return;
    }
    try {
      localStorage.setItem('taplink_profile', JSON.stringify(profile));
      localStorage.setItem('taplink_profile_owner', user.id);
    } catch {
      // ignore storage quota errors
    }
  }, [profile, initialHandle, user?.id]);

  useEffect(() => {
    if (!initialHandle) return;
    let cancelled = false;
    const ref = doc(db, 'profiles', initialHandle);
    getDoc(ref)
      .then((snap) => {
        if (!cancelled && snap.exists()) {
          setProfile(snap.data() as UserProfile);
          updateDoc(ref, { nfcTaps: increment(1) }).catch(() => {});
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingPublicProfile(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialHandle]);

  const handleSaveProfile = async (updated: UserProfile) => {
    const handle = updated.handle.trim().toLowerCase();
    if (!handle) throw new Error('Handle cannot be empty.');
    const ref = doc(db, 'profiles', handle);
    const existing = await getDoc(ref);
    if (existing.exists() && existing.data()?.ownerId && existing.data()?.ownerId !== user?.id) {
      throw new Error(`Handle "@${handle}" is already taken. Please choose another.`);
    }
    const toSave = { ...updated, handle, ownerId: user?.id ?? '' };
    await setDoc(ref, toSave);
    setProfile(toSave);
    localStorage.setItem('taplink_profile', JSON.stringify(toSave));
  };
  const [orders, setOrders] = useState<CardOrder[]>(() => {
    try {
      const raw = localStorage.getItem('taplink_orders');
      return raw ? (JSON.parse(raw) as CardOrder[]) : [];
    } catch {
      return [];
    }
  });

  // Load orders from Firestore for Admin
  useEffect(() => {
    if (!user || user.email.toLowerCase() !== 'a@gmail.com') return;
    getDocs(collection(db, 'orders'))
      .then((snap) => {
        const loaded = snap.docs.map((d) => d.data() as CardOrder);
        loaded.sort((a, b) => Number(b.id) - Number(a.id));
        setOrders(loaded);
      })
      .catch(() => {});
  }, [user]);

  const handleRequestCard = async (order: Omit<CardOrder, 'id' | 'status' | 'createdAt'>) => {
    const newOrder: CardOrder = {
      ...order,
      id: Date.now().toString(),
      status: 'pending',
      createdAt: new Date().toLocaleDateString(),
    };
    const next = [newOrder, ...orders];
    setOrders(next);
    localStorage.setItem('taplink_orders', JSON.stringify(next));
    try {
      await setDoc(doc(db, 'orders', newOrder.id), newOrder);
    } catch {
      // ignore if Firestore rules block
    }
  };

  const handleUpdateOrderStatus = async (id: string, status: OrderStatus) => {
    const next = orders.map((o) => (o.id === id ? { ...o, status } : o));
    setOrders(next);
    localStorage.setItem('taplink_orders', JSON.stringify(next));
    try {
      await updateDoc(doc(db, 'orders', id), { status });
    } catch {
      // ignore if Firestore rules block
    }
  };

  // Listen to Firebase auth state on mount
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const displayName =
          firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'User';
        setUser({
          id: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName,
        });

        let hasRealDraftForUser = false;
        try {
          const savedOwner = localStorage.getItem('taplink_profile_owner');
          const rawDraft = localStorage.getItem('taplink_profile');
          const parsedDraft = rawDraft ? (JSON.parse(rawDraft) as UserProfile) : null;
          hasRealDraftForUser =
            savedOwner === firebaseUser.uid &&
            Boolean(parsedDraft) &&
            !isDemoProfile(parsedDraft);
        } catch {
          hasRealDraftForUser = false;
        }

        if (!initialHandle && !hasRealDraftForUser) {
          try {
            const q = query(collection(db, 'profiles'), where('ownerId', '==', firebaseUser.uid));
            const snap = await getDocs(q);
            if (!snap.empty) {
              const loaded = snap.docs[0].data() as UserProfile;
              setProfile(loaded);
              try {
                localStorage.setItem('taplink_profile', JSON.stringify(loaded));
                localStorage.setItem('taplink_profile_owner', firebaseUser.uid);
              } catch {
                // ignore storage quota errors
              }
            } else {
              const fresh = createFreshProfile(firebaseUser.displayName ?? '');
              setProfile(fresh);
              try {
                localStorage.setItem('taplink_profile', JSON.stringify(fresh));
                localStorage.setItem('taplink_profile_owner', firebaseUser.uid);
              } catch {
                // ignore storage quota errors
              }
            }
          } catch {
            // If Firestore lookup fails, still never leave demo Kwame Mensah in onboarding/builder
            setProfile((prev) =>
              isDemoProfile(prev) ? createFreshProfile(firebaseUser.displayName ?? '') : prev
            );
          }
        }
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [initialHandle]);

  const handleAuth = async (u: AppUser) => {
    setUser(u);
    localStorage.setItem('taplink_profile_owner', u.id);
    try {
      const q = query(collection(db, 'profiles'), where('ownerId', '==', u.id));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const saved = snap.docs[0].data() as UserProfile;
        setProfile(saved);
        try {
          localStorage.setItem('taplink_profile', JSON.stringify(saved));
        } catch {
          // ignore storage quota errors
        }
        localStorage.removeItem('eazzzy_onboarding_step');
        setView('builder');
        return;
      }
    } catch {
      // Fall through to onboarding if lookup fails
    }
    const freshProfile = createFreshProfile(u.displayName || '');
    setProfile(freshProfile);
    try {
      localStorage.setItem('taplink_profile', JSON.stringify(freshProfile));
      localStorage.setItem('eazzzy_onboarding_step', '0');
    } catch {
      // ignore storage quota errors
    }
    setView('onboarding');
  };

  const handleLogout = async () => {
    await signOut(auth);
    localStorage.removeItem('taplink_profile');
    localStorage.removeItem('taplink_profile_owner');
    localStorage.removeItem('eazzzy_view');
    localStorage.removeItem('eazzzy_onboarding_step');
    sessionStorage.removeItem('eazzzy_view');
    sessionStorage.removeItem('eazzzy_builder_section');
    setProfile(DEFAULT_PROFILE);
    setUser(null);
    setView('landing');
  };

  const openBuilder = () => {
    if (!user) {
      setAuthMode('signup');
      setView('auth');
      return;
    }
    setView('builder');
  };

  const openLogin = () => {
    setAuthMode('login');
    setView('auth');
  };

  const goSection = (id: string) => {
    setView('landing');
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const isStandaloneTap = Boolean(initialHandle) && view === 'tap';
  const isAdminShell = view === 'admin' && user?.email?.toLowerCase() === 'a@gmail.com';

  // While Firebase auth state or public profile is still loading
  if (!authReady || loadingPublicProfile) {
    if (loadingPublicProfile) {
      return (
        <div className="min-h-screen bg-[#F4F7FB] px-4 py-10 flex flex-col items-center">
          <div className="w-full max-w-md mx-auto flex flex-col items-center animate-pulse">
            <div className="h-24 w-24 rounded-full bg-[#D6E0EE]" />
            <div className="mt-4 h-6 w-40 rounded-lg bg-[#D6E0EE]" />
            <div className="mt-2 h-3.5 w-28 rounded bg-[#D6E0EE]" />
            <div className="mt-3 h-10 w-64 rounded-lg bg-[#D6E0EE]" />
            <div className="mt-6 h-12 w-full rounded-xl bg-[#D6E0EE]" />
            <div className="mt-5 w-full space-y-3">
              <div className="h-12 w-full rounded-xl bg-[#D6E0EE]" />
              <div className="h-12 w-full rounded-xl bg-[#D6E0EE]" />
              <div className="h-12 w-full rounded-xl bg-[#D6E0EE]" />
              <div className="h-12 w-full rounded-xl bg-[#D6E0EE]" />
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-[#F4F7FB] text-[#021849] flex flex-col items-center justify-center">
        <span className="text-xs text-[#4A5D7A]">Loading…</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#eef3f8] text-[#1a2332] flex flex-col">
      {/* Main Content */}
      <main id="main" className="flex-1">
        {view === 'landing' && (
          <LandingPage
            profile={user && profile.displayName ? profile : DEFAULT_PROFILE}
            onOpenBuilder={openBuilder}
            onSimulateTap={() => setView('tap')}
          />
        )}
        {view === 'eleken' && <ElekenLanding />}
        {view === 'onboarding' && (
          <OnboardingWizard
            profile={profile}
            onChange={setProfile}
            onComplete={async () => {
              await handleSaveProfile(profile);
              localStorage.removeItem('eazzzy_onboarding_step');
              sessionStorage.removeItem('eazzzy_builder_section');
              setView('builder');
            }}
            onOrderCard={async () => {
              await handleSaveProfile(profile);
              localStorage.removeItem('eazzzy_onboarding_step');
              sessionStorage.setItem('eazzzy_builder_section', 'order');
              setView('builder');
            }}
          />
        )}

        {view === 'builder' &&
          (user ? (
            <ProfileBuilder
              profile={profile}
              onChange={setProfile}
              onSave={() => handleSaveProfile(profile)}
              onSimulateTap={() => setView('tap')}
              onRequestCard={handleRequestCard}
              onRequireAuth={() => setView('auth')}
              user={user}
            />
          ) : (
            <AuthPage
              onBack={() => setView('landing')}
              onAuth={handleAuth}
              initialMode={authMode}
            />
          ))}
        {view === 'admin' &&
          (user?.email?.toLowerCase() === 'a@gmail.com' ? (
            <AdminOrders
              orders={orders}
              onUpdateStatus={handleUpdateOrderStatus}
              onBackToSite={() => setView('landing')}
              onLogout={handleLogout}
            />
          ) : (
            <AuthPage
              onBack={() => setView('landing')}
              onAuth={(u) => {
                setUser(u);
                if (u.email.toLowerCase() === 'a@gmail.com') {
                  setView('admin');
                } else {
                  setView('builder');
                }
              }}
              initialMode="login"
            />
          ))}
        {view === 'tap' && (
          <PublicProfileView
            profile={profile}
            standalone={isStandaloneTap}
            onBackToBuilder={() => setView('builder')}
          />
        )}
        {view === 'auth' && (
          <AuthPage
            onBack={() => setView('landing')}
            onAuth={handleAuth}
            initialMode={authMode}
          />
        )}
      </main>

      {/* Footer */}
      {!isStandaloneTap && !isAdminShell && view !== 'auth' && (
      <footer className="border-t border-[#e6ebf2] bg-gray-100 py-10 text-sm text-[#5c6778]">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:flex-row sm:justify-between sm:px-6">
          <div>
            <p className="font-semibold text-[#1a2332]">eazzzyconnect</p>
            <p className="mt-1 text-xs">© {new Date().getFullYear()} eazzzyconnect</p>
          </div>
          <div className="flex gap-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1a2332]">Product</p>
              <div className="mt-3 flex flex-col items-start gap-2">
                <button type="button" onClick={() => goSection('features')} className="hover:text-[#1a2332] cursor-pointer">Features</button>
                <button type="button" onClick={openBuilder} className="hover:text-[#1a2332] cursor-pointer">Your page</button>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1a2332]">Account</p>
              <div className="mt-3 flex flex-col items-start gap-2">
                {user ? (
                  <button type="button" onClick={handleLogout} className="hover:text-[#1a2332] cursor-pointer">Sign Out</button>
                ) : (
                  <button type="button" onClick={openLogin} className="hover:text-[#1a2332] cursor-pointer">Log In</button>
                )}
                <button type="button" onClick={() => setView('admin')} className="hover:text-[#1a2332] cursor-pointer">
                  Orders{orders.length > 0 ? ` (${orders.length})` : ''}
                </button>
              </div>
            </div>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
}

export default App;
