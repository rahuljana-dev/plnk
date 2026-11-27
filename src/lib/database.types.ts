// Hand-written to match the files in supabase/migrations.
import type { Role } from "@/lib/roles";
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type LinkRow = {
  id: string;
  user_id: string | null;
  workspace_id: string;
  slug: string;
  destination_url: string;
  title: string | null;
  is_active: boolean;
  expires_at: string | null;
  click_count: number;
  campaign_id: string | null;
  created_at: string;
  updated_at: string;
};

type CampaignRow = {
  id: string;
  user_id: string | null;
  workspace_id: string;
  name: string;
  created_at: string;
};

type WorkspaceRow = {
  id: string;
  owner_id: string;
  name: string;
  is_personal: boolean;
  created_at: string;
};

type MemberRow = {
  workspace_id: string;
  user_id: string;
  role: Role;
  created_at: string;
};

type InviteRow = {
  id: string;
  workspace_id: string;
  email: string;
  role: Role;
  token: string;
  created_by: string;
  expires_at: string;
  created_at: string;
};

export type PageButton = { label: string; url: string };

type PageRow = {
  id: string;
  workspace_id: string;
  user_id: string | null;
  slug: string;
  title: string;
  description: string | null;
  buttons: PageButton[];
  background: string;
  accent: string;
  is_published: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
};

type PageColumns = Pick<
  PageRow,
  "slug" | "title" | "description" | "buttons" | "background" | "accent" | "is_published"
>;

type ApiKeyRow = {
  id: string;
  workspace_id: string;
  created_by: string;
  name: string;
  prefix: string;
  key_hash: string;
  last_used_at: string | null;
  created_at: string;
};

type WebhookRow = {
  id: string;
  workspace_id: string;
  created_by: string;
  url: string;
  secret: string;
  events: string[];
  last_status: string | null;
  last_attempt_at: string | null;
  created_at: string;
};

/** The usual foreign key to the workspace. */
type InWorkspace<Name extends string> = {
  foreignKeyName: Name;
  columns: ["workspace_id"];
  isOneToOne: false;
  referencedRelation: "workspaces";
  referencedColumns: ["id"];
};

type QrStyleColumns = {
  foreground: string;
  background: string;
  dot_style: "square" | "rounded" | "dots";
  corner_style: "square" | "rounded";
  logo: string | null;
};

type QrCodeRow = QrStyleColumns & { link_id: string; created_at: string };

type ClickRow = {
  id: number;
  link_id: string;
  clicked_at: string;
  is_qr: boolean;
  referrer: string | null;
  country: string | null;
  city: string | null;
  device: string | null;
  browser: string | null;
  os: string | null;
};

type ProfileRow = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      links: {
        Row: LinkRow;
        Insert: {
          /** Left out, the database picks a random one. */
          slug?: string;
          workspace_id: string;
          /** Set by the database from the session, except for the REST API. */
          user_id?: string;
          campaign_id?: string | null;
          destination_url: string;
          title?: string | null;
          is_active?: boolean;
          expires_at?: string | null;
        };
        Update: {
          destination_url?: string;
          title?: string | null;
          is_active?: boolean;
          expires_at?: string | null;
          campaign_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "links_campaign_workspace";
            columns: ["campaign_id", "workspace_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id", "workspace_id"];
          },
          InWorkspace<"links_workspace_id_fkey">,
        ];
      };
      campaigns: {
        Row: CampaignRow;
        Insert: { name: string; workspace_id: string };
        Update: { name?: string };
        Relationships: [];
      };
      qr_codes: {
        Row: QrCodeRow;
        Insert: QrStyleColumns & { link_id: string };
        Update: Partial<QrStyleColumns>;
        Relationships: [
          {
            foreignKeyName: "qr_codes_link_id_fkey";
            columns: ["link_id"];
            isOneToOne: true;
            referencedRelation: "links";
            referencedColumns: ["id"];
          },
        ];
      };
      clicks: {
        Row: ClickRow;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      workspaces: {
        Row: WorkspaceRow;
        Insert: never;
        Update: { name?: string };
        Relationships: [];
      };
      workspace_members: {
        Row: MemberRow;
        Insert: never;
        Update: { role?: Role };
        Relationships: [InWorkspace<"workspace_members_workspace_id_fkey">];
      };
      workspace_invites: {
        Row: InviteRow;
        Insert: { workspace_id: string; email: string; role: Role };
        Update: never;
        Relationships: [InWorkspace<"workspace_invites_workspace_id_fkey">];
      };
      pages: {
        Row: PageRow;
        Insert: PageColumns & { workspace_id: string };
        Update: Partial<PageColumns>;
        Relationships: [InWorkspace<"pages_workspace_id_fkey">];
      };
      api_keys: {
        Row: ApiKeyRow;
        Insert: { workspace_id: string; name: string; prefix: string; key_hash: string };
        Update: never;
        Relationships: [InWorkspace<"api_keys_workspace_id_fkey">];
      };
      webhooks: {
        Row: WebhookRow;
        Insert: { workspace_id: string; url: string; events: string[] };
        /** Only the server writes delivery results. */
        Update: { last_status?: string; last_attempt_at?: string };
        Relationships: [InWorkspace<"webhooks_workspace_id_fkey">];
      };
      profiles: {
        Row: ProfileRow;
        Insert: never;
        Update: { full_name?: string | null };
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      get_analytics: {
        Args: {
          p_workspace_id: string;
          p_link_id?: string;
          p_days?: number;
          p_campaign_id?: string;
        };
        Returns: Json;
      };
      api_analytics: {
        Args: { p_workspace_id: string; p_link_id: string; p_days: number };
        Returns: Json;
      };
      use_api_key: {
        Args: { p_key_hash: string };
        Returns: { workspace_id: string; user_id: string; allowed: boolean }[];
      };
      record_page_view: { Args: { p_page_id: string }; Returns: undefined };
      create_workspace: { Args: { p_name: string }; Returns: string };
      list_members: {
        Args: { p_workspace_id: string };
        Returns: {
          user_id: string;
          role: Role;
          full_name: string | null;
          email: string;
          joined_at: string;
        }[];
      };
      get_invite: {
        Args: { p_token: string };
        Returns: { workspace_name: string; role: Role }[];
      };
      accept_invite: { Args: { p_token: string }; Returns: string };
      record_click: {
        Args: {
          p_link_id: string;
          p_is_qr: boolean;
          p_referrer: string | null;
          p_country: string | null;
          p_city: string | null;
          p_device: string | null;
          p_browser: string | null;
          p_os: string | null;
        };
        Returns: undefined;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

export type Link = LinkRow;
export type Campaign = CampaignRow;
export type QrCode = QrCodeRow;
export type Page = PageRow;
export type Webhook = WebhookRow;
