import type { Metadata } from "next";
import { DeleteAccount } from "@/components/account/delete-account";
import { NameForm } from "@/components/account/name-form";
import { PasswordForm } from "@/components/account/password-form";
import { PreferencesForm } from "@/components/account/preferences-form";
import { Section } from "@/components/account/section";
import { isAdmin } from "@/lib/auth/permissions";
import { requirePageUser } from "@/lib/auth/session";
import { getProfile, hasPassword } from "@/lib/user/queries";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { user } = await requirePageUser("/account");
  const [profile, canChangePassword] = await Promise.all([getProfile(user.id), hasPassword(user.id)]);

  return (
    <div>
      <Section title="Profile" description="How you appear in Kitab AI.">
        <NameForm name={user.name} email={user.email} />
      </Section>
      <Section title="Study preferences" description="Used as your defaults every time you ask a question.">
        <PreferencesForm profile={profile} />
      </Section>
      {canChangePassword && (
        <Section title="Password" description="Changing it signs you out on other devices.">
          <PasswordForm />
        </Section>
      )}
      <Section title="Delete account" description="Permanently remove your account and everything saved with it.">
        <DeleteAccount email={user.email} isAdmin={isAdmin(user.role)} />
      </Section>
    </div>
  );
}
