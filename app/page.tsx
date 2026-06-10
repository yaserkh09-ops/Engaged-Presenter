import { cookies } from "next/headers";
import {
  PRESENTER_COOKIE,
  isPresenterPasswordConfigured,
  tokenMatches,
} from "@/lib/presenterAuth";
import PasswordGate from "@/components/PasswordGate";
import PasswordNotConfigured from "@/components/PasswordNotConfigured";
import Dashboard from "./Dashboard";

export const metadata = {
  title: "Dashboard — Engaged Presenter",
};

export default async function Home() {
  if (!isPresenterPasswordConfigured()) {
    return <PasswordNotConfigured />;
  }

  const cookieStore = await cookies();
  const authed = tokenMatches(cookieStore.get(PRESENTER_COOKIE)?.value);

  if (!authed) {
    return <PasswordGate />;
  }

  return <Dashboard />;
}
