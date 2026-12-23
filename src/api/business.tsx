import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, api, setScope, type S, type Scope } from "./client";

/* Who is signed in and which business the app stands on. Every screen speaks for that one business. */

type Card = S<"BusinessCardOut">;
export interface Profile {
  id: string;
  name: string;
  email: string;
  phone: string;
  language: string;
  /** A login its owner made for one of their people: only what the business granted is open to it. */
  member: boolean;
}

/** A CRM manager on an older backend may not even read /account (403): only the board is theirs. */
const readProfile = async (): Promise<Profile> => {
  try {
    const u = await api<S<"UserOut">>("/account");
    return { id: u.id, name: u.full_name, email: u.email, phone: u.phone, language: u.language, member: !!u.crm_owner_id };
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) return { id: "", name: "", email: "", phone: "", language: "uz", member: true };
    throw e;
  }
};

const readBusinesses = async (member: boolean) => {
  const [list, cabinet] = await Promise.all([
    api<S<"BusinessListOut">>("/v3/businesses").catch((e: unknown) => {
      // An older backend lists nothing for a manager: the board alone, as the cabinet does.
      if (member && e instanceof ApiError && e.status >= 400 && e.status < 500) return { businesses: [] as Card[] };
      throw e;
    }),
    // Which of them the cabinet stands on now; without it the first one will do.
    member ? null : api<S<"CabinetOut">>("/connections/cabinet").catch(() => null),
  ]);
  return { all: list.businesses, currentPair: cabinet?.pair?.key ?? null };
};

const metaPair = (b: Card | null) => b?.networks.find(n => n.provider === "meta")?.pair || null;

/** The business to stand on: the one chosen here, else the cabinet's current one, else the first. */
export function pickBusiness(all: Card[], chosen: string | null, currentPair: string | null): Card | null {
  return all.find(b => b.id === chosen) ?? (currentPair ? all.find(b => metaPair(b) === currentPair) : undefined) ?? all[0] ?? null;
}

/** What this login may open in the business. */
export function accessOf(member: boolean, b: Card | null) {
  if (!member) return { owner: true, dashboard: true, ads: true, crm: true, leads: true };
  const grants = b?.access.grants ?? [];
  const ads = grants.some(g => g.area === "ads");
  // Nothing granted by name: a CRM manager from before grants existed, whose board is all they have.
  return { owner: false, dashboard: false, ads, crm: !ads || grants.some(g => g.area === "crm"), leads: false };
}

interface Value {
  profile: Profile;
  business: Card | null;
  /** The same business as its calls name it. */
  scope: Scope;
  all: Card[];
  choose: (id: string) => void;
  may: ReturnType<typeof accessOf>;
  /** Whether this login may change the adverts of one network here; a read-only grant only looks. */
  mayEditAds: (provider: string) => boolean;
}
const Ctx = createContext<Value | null>(null);
export function useBusiness() {
  const v = useContext(Ctx);
  if (!v) throw new Error("BusinessProvider is missing");
  return v;
}

const KEY = "tg-business";
export const forgetBusiness = () => AsyncStorage.removeItem(KEY).catch(() => undefined);

export function BusinessProvider({ children, waiting, failed }: { children: ReactNode; waiting: ReactNode; failed: (error: unknown, retry: () => void) => ReactNode }) {
  const [chosen, setChosen] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then(setChosen, () => setChosen(null));
  }, []);
  const profile = useQuery({ queryKey: ["profile"], queryFn: readProfile });
  const member = profile.data?.member;
  const list = useQuery({ queryKey: ["businesses"], queryFn: () => readBusinesses(!!member), enabled: !!profile.data });
  const choose = useCallback((id: string) => {
    setChosen(id);
    AsyncStorage.setItem(KEY, id).catch(() => undefined);
  }, []);
  const value = useMemo<Value | null>(() => {
    if (!profile.data || !list.data || chosen === undefined) return null;
    const business = pickBusiness(list.data.all, chosen, list.data.currentPair);
    // Set before any screen below asks for anything, so no call can go out in another business's name.
    const scope = { business: business?.id ?? null, pair: metaPair(business), member: profile.data.member };
    setScope(scope);
    return { profile: profile.data, business, scope, all: list.data.all, choose, may: accessOf(profile.data.member, business), mayEditAds: p => !member || !!business?.access.grants.some(g => g.area === "ads" && g.level === "edit" && g.provider === p) };
  }, [profile.data, list.data, chosen, choose, member]);
  if (value) return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
  const error = profile.error ?? list.error;
  if (error) return failed(error, () => void (profile.error ? profile.refetch() : list.refetch()));
  return waiting;
}
