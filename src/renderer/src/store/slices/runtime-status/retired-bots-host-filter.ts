// #68266 QA: a pruned Bots filter naming no listed computer hides bots of a machine paired again.
// Fall back to All hosts, but retain Local while another owned computer still runs bots.
import { readBots } from '@/lib/bot-catalog-snapshot'
import { readBotGroups } from '@/lib/bot-group-catalog-snapshot'
import { isSharedBotHost } from '@/runtime/hosts/shared-bot-hosts/shared-bot-host-catalog'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { isRemovedRuntimeHostId } from '../../host-catalog/removed-runtime-host-rows'
import {
  LOCAL_EXECUTION_HOST_ID,
  toRuntimeExecutionHostId,
  toSshExecutionHostId,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import {
  getManagedOrcadSshTargetId,
  type ManagedOrcadEnvironmentSummary
} from '../../../../../shared/execution-host/managed-orcad-execution-host'
import type { VisibleWorkspaceHostIds } from '../../../../../shared/ui-chrome/ui-chrome-types'

export type BotsMenuListsHost = (hostId: ExecutionHostId) => boolean

/**
 * Hosts with this account's bot or group rows, including managed-server aliases and the local
 * runtime when another computer runs bots.
 */
export function readBotsMenuListsHost(
  environments: readonly ManagedOrcadEnvironmentSummary[],
  removedEnvironmentIds: ReadonlySet<string>
): BotsMenuListsHost {
  const running = new Set<ExecutionHostId>(
    [...readBots(), ...readBotGroups()]
      .map((owner) => owner.hostId)
      .filter((hostId) => !isSharedBotHost(hostId))
  )
  if (
    !isWebClientLocation() &&
    [...running].some(
      (id) => id !== LOCAL_EXECUTION_HOST_ID && !isRemovedRuntimeHostId(id, removedEnvironmentIds)
    )
  ) {
    running.add(LOCAL_EXECUTION_HOST_ID)
  }
  const sameMachine = new Map<ExecutionHostId, ExecutionHostId>()
  for (const environment of environments) {
    const targetId = getManagedOrcadSshTargetId(environment)
    if (targetId) {
      const runtimeHostId = toRuntimeExecutionHostId(environment.id.trim())
      const sshHostId = toSshExecutionHostId(targetId)
      sameMachine.set(runtimeHostId, sshHostId)
      sameMachine.set(sshHostId, runtimeHostId)
    }
  }
  return (hostId) => {
    const other = sameMachine.get(hostId)
    return running.has(hostId) || (other !== undefined && running.has(other))
  }
}

/** A pruned Bots filter; All hosts (null) when it names no host the Bots menu lists. */
export function botsHostFilterAfterPrune(
  kept: VisibleWorkspaceHostIds,
  listed: BotsMenuListsHost
): VisibleWorkspaceHostIds {
  return kept && kept.some((hostId) => listed(hostId)) ? kept : null
}
