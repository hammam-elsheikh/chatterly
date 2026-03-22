import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Tables } from "@/integrations/supabase/types";
import { Settings, Sun, Moon, LogOut } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { useProfile } from "@/hooks/useProfile";
import { useNavigate } from "react-router-dom";

interface ChatSidebarProps {
  onSelectConversation: (convId: string, otherUser: Tables<"profiles">) => void;
  activeConversationId: string | null;
}

interface ConversationWithProfile {
  id: string;
  otherUser: Tables<"profiles">;
  lastMessage?: string;
  lastMessageAt?: string;
}

export default function ChatSidebar({ onSelectConversation, activeConversationId }: ChatSidebarProps) {
  const { user, signOut } = useAuth();
  const { profile } = useProfile();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Tables<"profiles">[]>([]);
  const [conversations, setConversations] = useState<ConversationWithProfile[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  // Fetch conversations
  useEffect(() => {
    if (!user) return;

    const fetchConversations = async () => {
      const { data: convs } = await supabase
        .from("conversations")
        .select("*")
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .order("created_at", { ascending: false });

      if (!convs) return;

      const convWithProfiles: ConversationWithProfile[] = [];

      for (const conv of convs) {
        const otherUserId = conv.user1_id === user.id ? conv.user2_id : conv.user1_id;
        const { data: otherProfile } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", otherUserId)
          .single();

        if (otherProfile) {
          // Get last message
          const { data: lastMsg } = await supabase
            .from("messages")
            .select("content, created_at")
            .eq("conversation_id", conv.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          convWithProfiles.push({
            id: conv.id,
            otherUser: otherProfile,
            lastMessage: lastMsg?.content || undefined,
            lastMessageAt: lastMsg?.created_at || conv.created_at,
          });
        }
      }

      setConversations(convWithProfiles);
    };

    fetchConversations();
  }, [user]);

  // Search users
  useEffect(() => {
    if (!search.trim() || !user) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .ilike("username", `%${search.trim()}%`)
        .neq("user_id", user.id)
        .limit(5);

      setSearchResults(data || []);
    }, 300);

    return () => clearTimeout(timer);
  }, [search, user]);

  const handleSelectUser = async (selectedUser: Tables<"profiles">) => {
    const { data: convId } = await supabase.rpc("get_or_create_conversation", {
      other_user_id: selectedUser.user_id,
    });

    if (convId) {
      onSelectConversation(convId, selectedUser);
      setSearch("");
      setSearchResults([]);

      // Refresh conversations
      const exists = conversations.find((c) => c.id === convId);
      if (!exists) {
        setConversations((prev) => [
          { id: convId, otherUser: selectedUser },
          ...prev,
        ]);
      }
    }
  };

  return (
    <div className="w-72 border-r border-border bg-sidebar flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-border flex items-center justify-between">
        <span className="text-sm font-bold text-sidebar-foreground">
          {">"} chatterly
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-sm hover:bg-sidebar-accent transition-colors text-sidebar-foreground"
          >
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <button
            onClick={() => navigate("/setup")}
            className="p-1.5 rounded-sm hover:bg-sidebar-accent transition-colors text-sidebar-foreground"
          >
            <Settings size={14} />
          </button>
          <button
            onClick={signOut}
            className="p-1.5 rounded-sm hover:bg-sidebar-accent transition-colors text-sidebar-foreground"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-card border border-border rounded-sm px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          placeholder="> search username..."
        />
      </div>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <div className="border-b border-border">
          {searchResults.map((u) => (
            <button
              key={u.id}
              onClick={() => handleSelectUser(u)}
              className="w-full text-left px-3 py-2 hover:bg-sidebar-accent transition-colors flex items-center gap-2"
            >
              <div className="w-6 h-6 rounded-sm bg-accent flex items-center justify-center overflow-hidden shrink-0">
                {u.avatar_url ? (
                  <img src={u.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[10px] text-accent-foreground">
                    {(u.display_name || u.username)?.[0]?.toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-sidebar-foreground truncate">
                  @{u.username}
                </p>
                {u.display_name && u.display_name !== u.username && (
                  <p className="text-[10px] text-muted-foreground truncate">
                    {u.display_name}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        {conversations.map((conv) => (
          <button
            key={conv.id}
            onClick={() => onSelectConversation(conv.id, conv.otherUser)}
            className={`w-full text-left px-3 py-2.5 transition-colors flex items-center gap-2 border-b border-border ${
              activeConversationId === conv.id
                ? "bg-sidebar-accent"
                : "hover:bg-sidebar-accent/50"
            }`}
          >
            <div className="w-7 h-7 rounded-sm bg-accent flex items-center justify-center overflow-hidden shrink-0">
              {conv.otherUser.avatar_url ? (
                <img src={conv.otherUser.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs text-accent-foreground">
                  {(conv.otherUser.display_name || conv.otherUser.username)?.[0]?.toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-sidebar-foreground truncate">
                {conv.otherUser.display_name || conv.otherUser.username}
              </p>
              {conv.lastMessage && (
                <p className="text-[10px] text-muted-foreground truncate">
                  {conv.lastMessage}
                </p>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Profile footer */}
      {profile && (
        <div className="p-2 border-t border-border flex items-center gap-2">
          <div className="w-6 h-6 rounded-sm bg-accent flex items-center justify-center overflow-hidden shrink-0">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[10px] text-accent-foreground">
                {(profile.display_name || profile.username)?.[0]?.toUpperCase()}
              </span>
            )}
          </div>
          <span className="text-[10px] text-muted-foreground truncate">
            @{profile.username}
          </span>
        </div>
      )}
    </div>
  );
}
