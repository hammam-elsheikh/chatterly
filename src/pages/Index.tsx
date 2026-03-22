import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import ChatSidebar from "@/components/ChatSidebar";
import ChatArea from "@/components/ChatArea";
import type { Tables } from "@/integrations/supabase/types";

export default function Index() {
  const { user, loading } = useAuth();
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [activeOtherUser, setActiveOtherUser] = useState<Tables<"profiles"> | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <span className="text-muted-foreground text-sm terminal-cursor">_</span>
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  const handleSelectConversation = (convId: string, otherUser: Tables<"profiles">) => {
    setActiveConversationId(convId);
    setActiveOtherUser(otherUser);
  };

  return (
    <div className="h-screen flex bg-background">
      <ChatSidebar
        onSelectConversation={handleSelectConversation}
        activeConversationId={activeConversationId}
      />
      {activeConversationId && activeOtherUser ? (
        <ChatArea
          conversationId={activeConversationId}
          otherUser={activeOtherUser}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              {">"} select a conversation or search for a user
            </p>
            <span className="text-muted-foreground terminal-cursor">_</span>
          </div>
        </div>
      )}
    </div>
  );
}
