import { useState, useEffect } from 'react';
import { LandingPage } from './components/LandingPage';
import { ProfileBuilder } from './components/ProfileBuilder';
import { PublicProfileView } from './components/PublicProfileView';
import { AdminOrders } from './components/AdminOrders';
import { AuthPage } from './components/AuthPage';
import { ElekenLanding } from './components/eleken-ui/ElekenLanding';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, increment, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { DEFAULT_PROFILE } from './data/mockProfiles';
import { CardOrder, OrderStatus, UserProfile } from './types';

type View = 'landing' | 'builder' | 'tap' | 'auth' | 'admin' | 'eleken';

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

  const [view, setView] = useState<View>(
    initialHandle
      ? 'tap'
      : isAdminPath
        ? 'admin'
        : typeof window !== 'undefined' &&
          new URLSearchParams(window.location.search).get('view') === 'eleken'
        ? 'eleken'
        : 'landing'
  );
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

  const handleAuth = (u: AppUser) => {
    setUser(u);
    setView('builder');
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setView('landing');
  };

  const openBuilder = () => {
    setView('builder');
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
    <div className="min-h-screen bg-[#F4F7FB] text-[#021849] flex flex-col">
      {/* Top Navbar */}
      {!isStandaloneTap && !isAdminShell && (
      <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <button
            type="button"
            onClick={() => setView('landing')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <img
              src="/logo-icon.jpg"
              alt="eazzzyconnect"
              className="h-8 w-8 rounded-lg object-cover"
            />
            <span className="font-display text-lg font-bold tracking-tight text-black">
              eazzzyconnect
            </span>
          </button>

          <nav className="hidden items-center gap-7 sm:flex">
            <button
              type="button"
              onClick={() => setView('landing')}
              className={`text-sm font-medium transition cursor-pointer ${
                view === 'landing'
                  ? 'text-black'
                  : 'text-neutral-500 hover:text-black'
              }`}
            >
              Overview
            </button>

            <button
              type="button"
              onClick={openBuilder}
              className={`text-sm font-medium transition cursor-pointer ${
                view === 'builder'
                  ? 'text-black'
                  : 'text-neutral-500 hover:text-black'
              }`}
            >
              Builder
            </button>

            <button
              type="button"
              onClick={() => setView('tap')}
              className="text-sm font-medium text-neutral-500 hover:text-black transition cursor-pointer"
            >
              Preview Tap
            </button>
          </nav>

          <div className="flex items-center gap-3">
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs font-medium text-neutral-500 hover:text-black transition cursor-pointer"
              >
                Sign out
              </button>
            )}
            <button
              type="button"
              onClick={openBuilder}
              className="rounded-md bg-black px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 cursor-pointer"
            >
              Get started
            </button>
          </div>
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
        {view === 'builder' && (
          <ProfileBuilder
            profile={profile}
            onChange={setProfile}
            onSave={() => handleSaveProfile(profile)}
            onSimulateTap={() => setView('tap')}
            onRequestCard={handleRequestCard}
            onRequireAuth={() => setView('auth')}
            user={user}
          />
        )}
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
            initialMode="login"
          />
        )}
      </main>

      {/* Footer */}
      {!isStandaloneTap && !isAdminShell && (
      <footer className="border-t border-[#D6E0EE] py-6 text-xs text-[#4A5D7A]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <span className="font-mono-tech">EAZZZYCONNECT · KEEP IT EAZZZY.</span>
          <button
            type="button"
            onClick={() => setView('admin')}
            className="text-xs text-[#4A5D7A] hover:text-[#021849] transition cursor-pointer"
          >
            Admin Orders{orders.length > 0 ? ` (${orders.length})` : ''}
          </button>
        </div>
      </footer>
      )}
    </div>
  );
}

export default App;
