import { cookies } from "next/headers";
import {
  PRESENTER_COOKIE,
  isPresenterPasswordConfigured,
  tokenMatches,
} from "@/lib/presenterAuth";
import Presenter from "./Presenter";
import PasswordGate from "@/components/PasswordGate";
import PasswordNotConfigured from "@/components/PasswordNotConfigured";

export default async function PresentPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  if (!isPresenterPasswordConfigured()) {
    return <PasswordNotConfigured />;
  }

  const cookieStore = await cookies();
  const authed = tokenMatches(cookieStore.get(PRESENTER_COOKIE)?.value);

  if (!authed) {
    return <PasswordGate />;
  }

  return <Presenter sessionId={sessionId} />;
}
