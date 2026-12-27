import type * as utils from "@iobroker/adapter-core";

/** A state whose role is refined, together with the default role written by earlier adapter versions. */
export interface StateRoleRefinement {
	/** State id relative to the adapter namespace */
	id: string;
	/** Default role written by earlier adapter versions */
	previousRole: string;
	/** New semantic role */
	role: string;
}

/**
 * States whose roles are refined to standard ioBroker roles.
 *
 * Numeric version states (e.g. `DeviceInfo.DSP1_SW_Version`, `BMSInfo.SoftwareVersion`) are intentionally not included,
 * because `info.firmware` describes a firmware version string.
 */
export const stateRoleRefinements: readonly StateRoleRefinement[] = [
	{ id: "ExtComData.Rssi", previousRole: "value", role: "value.rssi" },
	{ id: "DeviceInfo.SerialNumber", previousRole: "text", role: "info.serial" },
	{ id: "DeviceInfo.DSP_Int_FW_Version", previousRole: "text", role: "info.firmware" },
	{ id: "DeviceInfo.ARM_Int_FW_Version", previousRole: "text", role: "info.firmware" },
];

/**
 * Updates the roles of states created by earlier adapter versions.
 *
 * States are created with `setObjectNotExistsAsync`, so existing objects keep their old role.
 * Only existing state objects that still carry the previous default role are updated;
 * missing objects and user-customized roles are left untouched.
 *
 * @param adapter - ioBroker adapter instance
 */
export async function refineExistingStateRoles(adapter: utils.AdapterInstance): Promise<void> {
	for (const { id, previousRole, role } of stateRoleRefinements) {
		try {
			const obj = await adapter.getObjectAsync(id);
			if (obj?.type === "state" && obj.common.role === previousRole) {
				await adapter.extendObjectAsync(id, { type: "state", common: { role } });
				adapter.log.debug(`Updated role of ${id} from ${previousRole} to ${role}`);
			}
		} catch (error) {
			adapter.log.warn(`Could not update role of ${id}: ${error instanceof Error ? error.message : String(error)}`);
		}
	}
}
