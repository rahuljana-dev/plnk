import type { Metadata } from "next";

import { ConfirmDelete } from "@/components/confirm-delete";
import { CopyButton } from "@/components/links/copy-button";
import { PageHeader } from "@/components/page-header";
import { InviteForm } from "@/components/team/invite-form";
import { MemberRole } from "@/components/team/member-role";
import { NameForm } from "@/components/team/name-form";
import { Badge } from "@/components/ui/badge";
import { APP_URL } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { ROLE_NAMES } from "@/lib/roles";
import {
  createWorkspace,
  deleteWorkspace,
  removeMember,
  renameWorkspace,
  revokeInvite,
} from "@/server/actions/team";
import { listTeam } from "@/server/queries";
import { requireWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Team" };

const card = "grid gap-4 rounded-xl border bg-card p-5 sm:p-6";

export default async function TeamPage() {
  const { workspace, role, canManage, userId } = await requireWorkspace();
  const { members, invites } = await listTeam();
  const isOwner = role === "owner";

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <PageHeader title="Team" />

      <section className={card}>
        <div>
          <h2 className="text-base font-medium break-words">{workspace.name}</h2>
          <p className="text-sm text-muted-foreground">Your role: {ROLE_NAMES[role]}</p>
        </div>
        {workspace.is_personal ? (
          <p>
            This is your personal workspace, only for you. Create a team workspace
            below to work with other people.
          </p>
        ) : (
          <>
            {isOwner && (
              <NameForm
                key={workspace.id}
                action={renameWorkspace}
                label="Workspace name"
                button="Rename"
                defaultValue={workspace.name}
              />
            )}
            <ul className="divide-y border-t">
              {members.map((member) => {
                const name = member.full_name || member.email;
                const isMe = member.user_id === userId;
                const manageable = canManage && member.role !== "owner" && !isMe;

                return (
                  <li key={member.user_id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="truncate font-medium">
                        {name} {isMe && <span className="text-muted-foreground">(you)</span>}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">{member.email}</p>
                    </div>
                    {manageable ? (
                      <MemberRole userId={member.user_id} role={member.role} name={name} />
                    ) : (
                      <Badge variant="secondary">{ROLE_NAMES[member.role]}</Badge>
                    )}
                    {manageable && (
                      <ConfirmDelete
                        label="Remove"
                        title={`Remove ${name}?`}
                        description="They lose access to this workspace. Links they created stay."
                        success="Member removed"
                        action={removeMember.bind(null, workspace.id, member.user_id)}
                      />
                    )}
                    {isMe && !isOwner && (
                      <ConfirmDelete
                        label="Leave"
                        title="Leave this workspace?"
                        description="You will need a new invitation to come back."
                        success="You left the workspace"
                        action={removeMember.bind(null, workspace.id, userId)}
                        redirectTo="/dashboard"
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {canManage && !workspace.is_personal && (
        <section className={card}>
          <div>
            <h2 className="text-base font-medium">Invite people</h2>
            <p className="text-sm text-muted-foreground">
              Inbit doesn&apos;t send the email. Copy the invitation link and share it
              yourself. It works for 7 days, only for the invited address.
            </p>
          </div>
          <InviteForm />
          <p className="text-sm text-muted-foreground">
            Admins manage members, API keys and webhooks. Editors create and change
            links. Viewers can only look.
          </p>
          {invites.length > 0 && (
            <ul className="divide-y border-t">
              {invites.map((invite) => (
                <li key={invite.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="truncate font-medium">{invite.email}</p>
                    <p className="text-sm text-muted-foreground">
                      {ROLE_NAMES[invite.role]} · expires {formatDate(invite.expires_at)}
                    </p>
                  </div>
                  <CopyButton value={`${APP_URL}/invite/${invite.token}`} />
                  <ConfirmDelete
                    label="Revoke"
                    title="Revoke this invitation?"
                    description="Its link stops working."
                    success="Invitation revoked"
                    action={revokeInvite.bind(null, invite.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className={card}>
        <h2 className="text-base font-medium">New team workspace</h2>
        <NameForm action={createWorkspace} label="Name" button="Create workspace" />
      </section>

      {isOwner && !workspace.is_personal && (
        <section className={card}>
          <h2 className="text-base font-medium">Delete workspace</h2>
          <p className="text-sm text-muted-foreground">
            Deletes its links, click data, campaigns, QR codes and pages for everyone.
          </p>
          <div>
            <ConfirmDelete
              title={`Delete ${workspace.name}?`}
              description="All of its short links stop working. This can't be undone."
              success="Workspace deleted"
              action={deleteWorkspace.bind(null, workspace.id)}
              redirectTo="/dashboard"
            />
          </div>
        </section>
      )}
    </div>
  );
}
