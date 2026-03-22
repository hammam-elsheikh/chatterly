import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { toast } from "sonner";

export default function SetupPage() {
  const { user } = useAuth();
  const { profile, loading, updateProfile } = useProfile();
  const [displayName, setDisplayName] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name || profile.username);
      if (profile.avatar_url) setAvatarPreview(profile.avatar_url);
    }
  }, [profile]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);

    let avatar_url = profile?.avatar_url || null;

    if (avatarFile) {
      const ext = avatarFile.name.split(".").pop();
      const path = `${user.id}/avatar.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, avatarFile, { upsert: true });

      if (uploadError) {
        toast.error("Failed to upload avatar");
        setSaving(false);
        return;
      }

      const { data: urlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(path);
      avatar_url = urlData.publicUrl;
    }

    const { error } = await updateProfile({
      display_name: displayName.trim() || profile?.username,
      avatar_url: avatar_url ?? undefined,
    });

    if (error) {
      toast.error("Failed to save profile");
    } else {
      toast.success("Profile saved");
      navigate("/");
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <span className="text-muted-foreground text-sm">loading...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">
        <h1 className="text-xl font-bold text-foreground mb-1">
          {">"} setup profile
        </h1>
        <p className="text-xs text-muted-foreground mb-6">
          // customize your identity
        </p>

        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => fileRef.current?.click()}
              className="w-16 h-16 rounded-sm bg-card border border-border flex items-center justify-center overflow-hidden hover:border-ring transition-colors shrink-0"
            >
              {avatarPreview ? (
                <img src={avatarPreview} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-muted-foreground text-xs">[img]</span>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <p className="text-xs text-muted-foreground">click to upload avatar</p>
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1">
              display_name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-card border border-border rounded-sm px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              placeholder={profile?.username || "your name"}
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1">
              username
            </label>
            <input
              type="text"
              value={profile?.username || ""}
              disabled
              className="w-full bg-muted border border-border rounded-sm px-3 py-2 text-sm text-muted-foreground cursor-not-allowed"
            />
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-primary text-primary-foreground py-2 rounded-sm text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {saving ? "saving..." : "$ save"}
          </button>
        </div>
      </div>
    </div>
  );
}
