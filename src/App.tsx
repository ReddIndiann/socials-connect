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
      const saved = sessionStorage.getItem('eazzzy_view') as View | null;
      if (saved && ['landing', 'onboarding', 'builder', 'auth', 'admin'].includes(saved)) {
        return saved;
      }
    }
    return 'landing';
  });
  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const raw = localStorage.getItem('taplink_profile');
      const saved = raw ? (JSON.parse(raw) as UserProfile) : null;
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

  // Fetch public profile & increment tap count when ?u=<handle> is in the URL
  useEffect(() => {
    if (typeof window !== 'undefined' && view !== 'tap') {
      sessionStorage.setItem('eazzzy_view', view);
    }
  }, [view]);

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
  const [user, setUser] = useState<AppUser | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authReady, setAuthReady] = useState(false);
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
    if (typeof window !== 'undefined' && view !== 'tap') {
      sessionStorage.setItem('eazzzy_view', view);
    }
  }, [view]);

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
    if (typeof window !== 'undefined' && view !== 'tap') {
      sessionStorage.setItem('eazzzy_view', view);
    }
  }, [view]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser({
          id: firebaseUser.uid,
          email: firebaseUser.email ?? '',
          displayName: firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'User',
        });
        if (!initialHandle) {
          try {
            const q = query(collection(db, 'profiles'), where('ownerId', '==', firebaseUser.uid));
            const snap = await getDocs(q);
            if (!snap.empty) {
              setProfile(snap.docs[0].data() as UserProfile);
            }
          } catch {
            // ignore if Firestore rules not yet configured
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
    try {
      const q = query(collection(db, 'profiles'), where('ownerId', '==', u.id));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const saved = snap.docs[0].data() as UserProfile;
        setProfile(saved);
        setView('builder');
        return;
      }
    } catch {
      // Fall through to onboarding if lookup fails
    }
    setProfile((p) => ({
      ...p,
      displayName: u.displayName || '',
      handle: (u.displayName || '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 24),
      headline: '',
      location: '',
      bio: '',
      spotlightLabel: 'Visit my website',
      spotlightUrl: '',
      avatarUrl: '',
      coverUrl: '',
      links: [],
    }));
    setView('onboarding');
  };

  const handleLogout = async () => {
    await signOut(auth);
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
      {/* Top Navbar */}
      {!isStandaloneTap && !isAdminShell && (
      <header className="sticky top-0 z-40 border-b border-white/50 bg-[#eef3f8]/55 backdrop-blur-xl backdrop-saturate-150 shadow-[0_4px_24px_rgba(22,29,43,0.06)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => setView('landing')}
            className="text-[15px] font-semibold tracking-tight text-[#1a2332] cursor-pointer"
          >
            eazzzyconnect
          </button>

          <nav className="flex items-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => goSection('features')}
              className="hidden text-sm font-medium text-[#5c6778] hover:text-[#1a2332] sm:inline cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={openBuilder}
              className="rounded-full bg-[#0f172a] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1e293b] cursor-pointer"
            >
              {user ? 'Your page' : 'Get your free page'}
            </button>
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="text-sm text-[#5c6778] hover:text-[#1a2332] cursor-pointer"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={openLogin}
                className="text-sm text-[#5c6778] hover:text-[#1a2332] cursor-pointer"
              >
                Log In
              </button>
            )}
          </nav>
        </div>
      </header>
      )}

      {/* Main Content */}
      <main id="main" className="flex-1">
        {view === 'landing' && (
          <LandingPage
            profile={profile}
            onOpenBuilder={openBuilder}
            onSimulateTap={() => setView('tap')}
          />
        )}
        {view === 'eleken' && <ElekenLanding />}
        {view === 'onboarding' && (
          <OnboardingWizard
            profile={profile}
            onChange={setProfile}
            onComplete={() => {
              handleSaveProfile(profile);
              setView('builder');
            }}
            onOrderCard={() => {
              handleSaveProfile(profile);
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
              onAuth={(u) => {
                setUser(u);
                setView('onboarding');
              }}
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
