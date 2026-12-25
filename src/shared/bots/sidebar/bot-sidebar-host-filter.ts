import { LOCAL_EXECUTION_HOST_ID, type ExecutionHostId } from '../../execution-host/execution-host'

export type HostedEntry =
  | { kind: 'bot'; bot: { hostId: ExecutionHostId } }
  | { kind: 'group'; group: { hostId: ExecutionHostId } }

function entryHostId(entry: HostedEntry): ExecutionHostId {
  return entry.kind === 'bot' ? entry.bot.hostId : entry.group.hostId
}

/** A host running an agent someone shared with this account: Hosts never lists, counts or filters it. */
type SharedHostCheck = (hostId: ExecutionHostId) => boolean
const NONE_SHARED: SharedHostCheck = () => false

/** Whether the Bots section's Hosts filter lists this computer's rows; null picks every computer. */
export function botSidebarHostShown(
  hostId: ExecutionHostId,
  visibleHostIds: readonly ExecutionHostId[] | null,
  isShared: SharedHostCheck = NONE_SHARED
): boolean {
  return visibleHostIds === null || visibleHostIds.includes(hostId) || isShared(hostId)
}

/** The Bots section's rows on the computers its Hosts filter picks. */
export function filterBotSidebarEntriesByHost<E extends HostedEntry>(
  entries: readonly E[],
  visibleHostIds: readonly ExecutionHostId[] | null,
  isShared: SharedHostCheck = NONE_SHARED
): readonly E[] {
  return visibleHostIds
    ? entries.filter((entry) => botSidebarHostShown(entryHostId(entry), visibleHostIds, isShared))
    : entries
}

/** Hosts with bot rows, plus this computer when remote bots can be filtered out. Merged rows count by either id. */
export function botSidebarHostOptions<
  H extends { id: ExecutionHostId; aliasHostIds?: readonly ExecutionHostId[] }
>(
  hosts: readonly H[],
  entries: readonly HostedEntry[],
  isShared: SharedHostCheck = NONE_SHARED,
  hasLocalRuntime = false
): H[] {
  const running = new Set(entries.map(entryHostId).filter((hostId) => !isShared(hostId)))
  const hasBotRows = (host: H): boolean =>
    running.has(host.id) || (host.aliasHostIds ?? []).some((id) => running.has(id))
  const includeEmptyLocal =
    hasLocalRuntime && hosts.some((host) => host.id !== LOCAL_EXECUTION_HOST_ID && hasBotRows(host))
  return hosts.filter(
    (host) => hasBotRows(host) || (includeEmptyLocal && host.id === LOCAL_EXECUTION_HOST_ID)
  )
}

/** Hosts shows once two computers can be picked, and stays while it filters so it can be undone. */
export function shouldShowBotHostFilter(
  botHostRowCount: number,
  visibleHostIds: readonly ExecutionHostId[] | null
): boolean {
  return visibleHostIds !== null || botHostRowCount >= 2
}
