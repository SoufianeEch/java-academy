"use client";

import { Ban, Users } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUrlState } from "@/core/url-state";
import { Accounts } from "./accounts";
import { BlockedTab } from "./blocked-tab";
import "./users.css";

export default function UsersScreen() {
  const [tab, setTab] = useUrlState("tab", "accounts");
  return (
    <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="users-screen">
      <TabsList>
        <TabsTrigger value="accounts"><Users aria-hidden /> Comptes</TabsTrigger>
        <TabsTrigger value="blocked"><Ban aria-hidden /> Blocages</TabsTrigger>
      </TabsList>
      <TabsContent value="accounts"><Accounts /></TabsContent>
      <TabsContent value="blocked"><BlockedTab /></TabsContent>
    </Tabs>
  );
}
