"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stateRoleRefinements = void 0;
exports.refineExistingStateRoles = refineExistingStateRoles;
exports.stateRoleRefinements = [
    { id: "ExtComData.Rssi", previousRole: "value", role: "value.rssi" },
    { id: "DeviceInfo.SerialNumber", previousRole: "text", role: "info.serial" },
    { id: "DeviceInfo.DSP_Int_FW_Version", previousRole: "text", role: "info.firmware" },
    { id: "DeviceInfo.ARM_Int_FW_Version", previousRole: "text", role: "info.firmware" },
];
async function refineExistingStateRoles(adapter) {
    for (const { id, previousRole, role } of exports.stateRoleRefinements) {
        try {
            const obj = await adapter.getObjectAsync(id);
            if (obj?.type === "state" && obj.common.role === previousRole) {
                await adapter.extendObjectAsync(id, { type: "state", common: { role } });
                adapter.log.debug(`Updated role of ${id} from ${previousRole} to ${role}`);
            }
        }
        catch (error) {
            adapter.log.warn(`Could not update role of ${id}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
}
//# sourceMappingURL=stateRoles.js.map