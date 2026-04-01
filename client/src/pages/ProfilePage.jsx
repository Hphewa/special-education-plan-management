import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth.jsx";
import { Badge, Button, Card, LoadingBlock, Notice, PageIntro } from "../components/ui.jsx";
import { normalizeUserRecord } from "../lib/accountValidation.js";
import { safeMessage } from "../lib/utils.js";

function ProfileField({ label, value }) {
  return (
    <div className="rounded-[22px] border border-[color:var(--line)] bg-white/86 px-4 py-4">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-medium text-slate-900">{value || "-"}</p>
    </div>
  );
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(() => normalizeUserRecord(user));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      try {
        const nextUser = await refreshUser();
        if (!active) return;
        setProfile(normalizeUserRecord(nextUser));
        setError("");
      } catch (err) {
        if (!active) return;
        setError(safeMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [refreshUser]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        <LoadingBlock text="Loading your profile..." />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
      <PageIntro
        eyebrow="Your account"
        title="Profile"
        subtitle="Review the account details currently available for your signed-in BrightPath user."
        actions={
          <Link to="/change-password">
            <Button>Change password</Button>
          </Link>
        }
      />

      {error ? <Notice tone="error">{error}</Notice> : null}

      <Card className="border border-[color:var(--line)] bg-white/82">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-2xl font-bold text-slate-900">{profile?.fullName || user?.fullName}</p>
            <p className="mt-1 text-sm text-slate-600">{profile?.email || user?.email}</p>
          </div>
          <Badge tone="blue">{profile?.role || user?.role}</Badge>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <ProfileField label="Username" value={profile?.username} />
          <ProfileField label="Role" value={profile?.role} />
          <ProfileField label="Email address" value={profile?.email} />
          <ProfileField label="Phone" value={profile?.phone} />
          <ProfileField label="Account status" value={profile?.isActive ? "Active" : "Inactive"} />
          <ProfileField label="User ID" value={profile?._id} />
        </div>
      </Card>
    </div>
  );
}
