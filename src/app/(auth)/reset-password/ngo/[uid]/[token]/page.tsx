import type { Metadata } from "next";

import { NgoResetPasswordClient } from "./components/NgoResetPasswordClient";

export const metadata: Metadata = {
  title: "Choose Your NGO Password",
  description: "Choose the password for your MomCare NGO account.",
  robots: { index: false, follow: false },
};

export default async function Page({
  params,
}: {
  params: Promise<{ uid: string; token: string }>;
}) {
  const { uid, token } = await params;
  return <NgoResetPasswordClient uid={uid} token={token} />;
}
